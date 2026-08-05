"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { consumeAgent } from "@/lib/agents/runtime";
import { EXAMPLE_CARDS } from "@/lib/seed";
import type { ExampleId, ProcessMap } from "@/lib/domain/process-map";
import { createProject, useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Building2,
  Globe,
  GitBranch,
  Layers,
  Upload,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import { ExpandableCard, TagList } from "@/components/shared/expandable-card";

const ICONS: Record<string, React.ElementType> = {
  hiring: Users,
  "pinelabs-leadgen": Building2,
  "export-sourcing": Globe,
};

const STEP_TYPE_COLORS: Record<string, string> = {
  start: "bg-success/10 text-success",
  end: "bg-muted text-muted-foreground",
  task: "bg-primary/10 text-primary",
  decision: "bg-warning/10 text-warning",
  system: "bg-accent-brand/10 text-accent-brand",
};

export function IntakePage() {
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [processMap, setLocalProcessMap] = useState<ProcessMap | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const {
    project,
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
    setLocalProcessMap(null);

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
        const pm = result as ProcessMap;
        updateProcessMap(pm);
        setLocalProcessMap(pm);
        toast.success("Process map analyzed successfully");
      }
    } catch {
      toast.error("Analysis failed");
    } finally {
      setRunning(false);
    }
  }, [project, clearLogs, setRunning, setProject, addLog, updateProcessMap]);

  const handleFile = useCallback(async (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(",")[1];
      runAnalysis(undefined, file.name, base64);
    };
    reader.readAsDataURL(file);
  }, [runAnalysis]);

  const handleExample = (id: ExampleId) => {
    const card = EXAMPLE_CARDS.find((e) => e.id === id)!;
    setProject(createProject(card.label));
    runAnalysis(id, card.imageHint);
  };

  const pm = processMap || project?.processMap;

  const proceedToBRD = () => {
    setStage("brd");
    router.push("/brd");
  };

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight">
          <span className="text-gradient">Process Map</span> to Running Application
        </h1>
        <p className="mt-2 text-muted-foreground max-w-2xl mx-auto">
          Upload a process diagram and tell the Process Analyst what to change.
          Conversation is the primary way to refine every stage.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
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

          <div>
            <p className="text-sm font-medium text-muted-foreground mb-3">Or start from an example</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {EXAMPLE_CARDS.map((card) => {
                const Icon = ICONS[card.id] || Building2;
                return (
                  <button
                    key={card.id}
                    onClick={() => handleExample(card.id)}
                    disabled={isRunning}
                    className="flex flex-col items-start gap-3 rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/30 hover:shadow-md disabled:opacity-50"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{card.label}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{card.description}</p>
                      <p className="text-[10px] text-muted-foreground/60 mt-1">{card.industry}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {pm && (
            <div className="fade-in space-y-4">
              <Card className="border-primary/20">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{pm.title}</CardTitle>
                  <CardDescription>{pm.subtitle} · {pm.industry}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                    {[
                      { label: "Steps", value: pm.steps.length, icon: GitBranch },
                      { label: "Swim Lanes", value: pm.lanes.length, icon: Layers },
                      { label: "Decisions", value: pm.decisionPoints, icon: GitBranch },
                      { label: "Systems", value: pm.systems.length, icon: Building2 },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-lg bg-muted/50 px-3 py-2 text-center">
                        <p className="text-xl font-semibold">{stat.value}</p>
                        <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                  {pm.estimatedDuration && (
                    <p className="text-xs text-muted-foreground mb-3">
                      Estimated duration: <strong>{pm.estimatedDuration}</strong> · Confidence: <strong>{Math.round(pm.confidence * 100)}%</strong>
                    </p>
                  )}
                  <Button variant="gradient" className="w-full" onClick={proceedToBRD}>
                    Generate BRD
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>

              <div>
                <p className="text-xs text-muted-foreground mb-2">Swim lanes — click to expand steps</p>
                <div className="space-y-2">
                  {pm.lanes.map((lane) => {
                    const laneSteps = pm.steps.filter((s) => s.lane === lane.id);
                    return (
                      <ExpandableCard
                        key={lane.id}
                        title={lane.label}
                        subtitle={`${laneSteps.length} steps`}
                        badge={lane.color ? undefined : undefined}
                        icon={
                          <div
                            className="h-3 w-3 rounded-full shrink-0"
                            style={{ backgroundColor: lane.color || "#2B6DF6" }}
                          />
                        }
                      >
                        <div className="space-y-1.5">
                          {laneSteps.map((step, i) => (
                            <div key={step.id} className="flex items-start gap-2 text-xs">
                              <span className="text-muted-foreground font-mono w-4 shrink-0">{i + 1}.</span>
                              <div className="flex-1">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{step.label}</span>
                                  <span className={cn("rounded px-1.5 py-0.5 text-[9px] font-medium", STEP_TYPE_COLORS[step.type])}>
                                    {step.type}
                                  </span>
                                </div>
                                {step.description && (
                                  <p className="text-muted-foreground mt-0.5">{step.description}</p>
                                )}
                                {step.systems && step.systems.length > 0 && (
                                  <TagList items={step.systems} color="primary" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ExpandableCard>
                    );
                  })}
                </div>
              </div>

              <ExpandableCard title="Connected Systems" subtitle={`${pm.systems.length} integrations detected`}>
                <TagList items={pm.systems} color="primary" />
                <p className="text-xs text-muted-foreground mt-2">
                  Ask the Process Analyst to add or remove systems, or explain data flow between them.
                </p>
              </ExpandableCard>
            </div>
          )}
        </div>

        <AgentChatPanel
          stage="intake"
          className="sticky top-20 h-[calc(100vh-6rem)]"
        />
      </div>
    </div>
  );
}
