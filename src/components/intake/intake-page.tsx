"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentConsole } from "@/components/agents/agent-console";
import { consumeAgent } from "@/lib/agents/runtime";
import { EXAMPLE_CARDS } from "@/lib/seed";
import type { ExampleId } from "@/lib/domain/process-map";
import { createProject, useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Building2,
  Globe,
  Upload,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";

const ICONS: Record<string, React.ElementType> = {
  hiring: Users,
  "pinelabs-leadgen": Building2,
  "export-sourcing": Globe,
};

export function IntakePage() {
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [detected, setDetected] = useState<{ title: string; steps: number; lanes: number; decisions: number; systems: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pendingExample = useRef<ExampleId | undefined>(undefined);
  const pendingImage = useRef<{ base64?: string; name?: string }>({});

  const {
    project,
    agentLogs,
    isRunning,
    setProject,
    updateProcessMap,
    addLog,
    clearLogs,
    setRunning,
    setStage,
  } = useForgeStore();

  const runAnalysis = useCallback(async (exampleId?: ExampleId, imageName?: string, imageBase64?: string) => {
    clearLogs();
    setRunning(true);
    setDetected(null);

    if (!project) {
      const name = exampleId
        ? EXAMPLE_CARDS.find((e) => e.id === exampleId)?.label || "New Project"
        : imageName?.replace(/\.[^.]+$/, "") || "Custom Process";
      setProject(createProject(name));
    }

    try {
      const result = await consumeAgent(
        { stage: "analyze", exampleId, imageName, imageBase64 },
        (event) => {
          if (event.type === "log") {
            addLog({ agent: event.agent, message: event.message, level: event.level ?? "info" });
          }
        },
      );

      if (result && typeof result === "object" && "title" in result) {
        const pm = result as import("@/lib/domain/process-map").ProcessMap;
        updateProcessMap(pm);
        setDetected({
          title: pm.title,
          steps: pm.steps.length,
          lanes: pm.lanes.length,
          decisions: pm.decisionPoints,
          systems: pm.systems.length,
        });
        toast.success("Process map analyzed successfully");
      }
    } catch {
      toast.error("Analysis failed");
    } finally {
      setRunning(false);
    }
  }, [project, clearLogs, setRunning, setProject, addLog, updateProcessMap]);

  const handleFile = useCallback(async (file: File) => {
    pendingExample.current = undefined;
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      pendingImage.current = { base64, name: file.name };
      runAnalysis(undefined, file.name, base64);
    };
    reader.readAsDataURL(file);
  }, [runAnalysis]);

  const handleExample = (id: ExampleId) => {
    pendingExample.current = id;
    pendingImage.current = {};
    const card = EXAMPLE_CARDS.find((e) => e.id === id)!;
    setProject(createProject(card.label));
    runAnalysis(id, card.imageHint);
  };

  const proceedToBRD = async () => {
    setStage("brd");
    router.push("/brd");
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-10 text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          <span className="text-gradient">Process Map</span> to Running Application
        </h1>
        <p className="mt-2 text-muted-foreground max-w-2xl mx-auto">
          Upload a process diagram and watch Vibrium AI agents transform it into a detailed BRD,
          automation blueprint, and live application — in minutes.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <div
            className={cn(
              "glass-card flex flex-col items-center justify-center p-10 cursor-pointer transition-all",
              dragging && "border-primary bg-primary/5",
            )}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files[0];
              if (file) handleFile(file);
            }}
            onClick={() => fileRef.current?.click()}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
              <Upload className="h-8 w-8 text-primary" />
            </div>
            <p className="font-medium">Drop your process map here</p>
            <p className="text-sm text-muted-foreground mt-1">PNG, JPG, or PDF — swim lane diagrams work best</p>
          </div>

          <div className="mt-6">
            <p className="text-sm font-medium text-muted-foreground mb-3">Or start from an example</p>
            <div className="grid gap-3">
              {EXAMPLE_CARDS.map((card) => {
                const Icon = ICONS[card.id] || Building2;
                return (
                  <button
                    key={card.id}
                    onClick={() => handleExample(card.id)}
                    disabled={isRunning}
                    className="flex items-center gap-4 rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/30 hover:shadow-md disabled:opacity-50"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm">{card.label}</p>
                      <p className="text-xs text-muted-foreground truncate">{card.description}</p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <AgentConsole logs={agentLogs} isRunning={isRunning} title="Process Analyst Agent" />

          {detected && (
            <Card className="fade-in border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{detected.title}</CardTitle>
                <CardDescription>Process detected and structured</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  {[
                    { label: "Steps", value: detected.steps },
                    { label: "Swim Lanes", value: detected.lanes },
                    { label: "Decision Points", value: detected.decisions },
                    { label: "Systems", value: detected.systems },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-lg bg-muted/50 px-3 py-2">
                      <p className="text-lg font-semibold">{stat.value}</p>
                      <p className="text-xs text-muted-foreground">{stat.label}</p>
                    </div>
                  ))}
                </div>
                <Button variant="gradient" className="w-full" onClick={proceedToBRD}>
                  Generate BRD
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
