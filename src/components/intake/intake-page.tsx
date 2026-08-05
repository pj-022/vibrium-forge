"use client";

import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { PageHeader } from "@/components/layout/page-header";
import { ExpandableCard, TagList } from "@/components/shared/expandable-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { consumeAgent } from "@/lib/agents/runtime";
import type { ExampleId, ProcessMap } from "@/lib/domain/process-map";
import { EXAMPLE_CARDS, LIVE_DEMO_URLS } from "@/lib/seed";
import { createProject, useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Building2,
  ExternalLink,
  GitBranch,
  Globe,
  Layers,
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

const STEP_TYPE_COLORS: Record<string, string> = {
  start: "bg-success/10 text-success",
  end: "bg-secondary text-muted-foreground",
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

  const runAnalysis = useCallback(
    async (exampleId?: ExampleId, imageName?: string, imageBase64?: string) => {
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
              addLog({
                agent: event.agent,
                message: event.message,
                level: event.level ?? "info",
              });
            }
          },
        );

        if (result && typeof result === "object" && "title" in result) {
          const pm = result as ProcessMap;
          updateProcessMap(pm);
          setLocalProcessMap(pm);
          toast.success("Process map analyzed");
        }
      } catch {
        toast.error("Analysis failed");
      } finally {
        setRunning(false);
      }
    },
    [project, clearLogs, setRunning, setProject, addLog, updateProcessMap],
  );

  const handleFile = useCallback(
    async (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(",")[1];
        runAnalysis(undefined, file.name, base64);
      };
      reader.readAsDataURL(file);
    },
    [runAnalysis],
  );

  const handleExample = (id: ExampleId) => {
    const card = EXAMPLE_CARDS.find((e) => e.id === id)!;
    setProject(createProject(card.label));
    runAnalysis(id, card.imageHint);
  };

  const pm = processMap || project?.processMap;
  const liveUrl = pm?.exampleId ? LIVE_DEMO_URLS[pm.exampleId] : undefined;

  return (
    <div className="page-shell py-8 lg:py-10">
      {!pm ? (
        <div className="mx-auto max-w-4xl">
          <div className="mb-10 text-center">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              Vibrium Forge
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
              <span className="text-gradient">Process map</span>
              <br />
              to running application
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
              Upload a process diagram. Vibrium AI agents turn it into a BRD, automation
              blueprint, and live application — editable through conversation at every step.
            </p>
          </div>

          <div
            className={cn(
              "glass-card mb-8 flex cursor-pointer flex-col items-center justify-center px-6 py-14 transition-all",
              dragging && "border-primary/40 bg-primary/[0.04] scale-[1.01]",
              isRunning && "pointer-events-none opacity-70",
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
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
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/15 to-accent-brand/15">
              <Upload className="h-7 w-7 text-primary" />
            </div>
            <p className="text-lg font-semibold">Drop your process map</p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              PNG, JPG, or PDF · swim-lane diagrams work best
            </p>
            {isRunning && (
              <p className="mt-4 animate-pulse-soft text-sm font-medium text-primary">
                Process Analyst is reading your map…
              </p>
            )}
          </div>

          <div>
            <p className="mb-4 text-center text-sm font-medium text-muted-foreground">
              Or start from a flagship example
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              {EXAMPLE_CARDS.map((card) => {
                const Icon = ICONS[card.id] || Building2;
                return (
                  <div
                    key={card.id}
                    className="surface-card group flex flex-col overflow-hidden transition-all hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_12px_32px_rgba(43,109,246,0.1)]"
                  >
                    <button
                      type="button"
                      onClick={() => handleExample(card.id)}
                      disabled={isRunning}
                      className="flex flex-1 flex-col items-start gap-4 p-5 text-left disabled:opacity-50"
                    >
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/8 transition-colors group-hover:bg-primary/12">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{card.label}</p>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {card.description}
                        </p>
                        <p className="mt-3 text-[11px] font-medium uppercase tracking-wide text-primary/70">
                          {card.industry}
                        </p>
                      </div>
                      <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                        Start in Forge
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                    <a
                      href={card.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-2 border-t border-border/70 bg-muted/30 px-4 py-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-primary"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open live demo
                    </a>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <>
          <PageHeader
            eyebrow="Step 1 · Process Map"
            title={pm.title}
            description={`${pm.subtitle || "Structured process model"} · Ask the Process Analyst to refine anything before generating the BRD.`}
            actions={
              <div className="flex flex-wrap gap-2">
                {liveUrl && (
                  <Button variant="outline" asChild className="rounded-full">
                    <a href={liveUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-4 w-4" />
                      Open live demo
                    </a>
                  </Button>
                )}
                <Button
                  variant="gradient"
                  onClick={() => {
                    setStage("brd");
                    router.push("/brd");
                  }}
                >
                  Generate BRD
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            }
          />

          <div className="workspace-grid">
            <div className="space-y-5 fade-in">
              <Card className="surface-card border-primary/15 overflow-hidden">
                <CardContent className="p-0">
                  <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-border/70">
                    {[
                      { label: "Steps", value: pm.steps.length, icon: GitBranch },
                      { label: "Swim lanes", value: pm.lanes.length, icon: Layers },
                      { label: "Decisions", value: pm.decisionPoints, icon: GitBranch },
                      { label: "Systems", value: pm.systems.length, icon: Building2 },
                    ].map((stat) => (
                      <div key={stat.label} className="px-5 py-5">
                        <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                  {(pm.estimatedDuration || pm.confidence) && (
                    <div className="flex flex-wrap gap-4 border-t border-border/70 bg-muted/20 px-5 py-3 text-xs text-muted-foreground">
                      {pm.estimatedDuration && (
                        <span>
                          Duration <strong className="text-foreground">{pm.estimatedDuration}</strong>
                        </span>
                      )}
                      <span>
                        Confidence{" "}
                        <strong className="text-foreground">
                          {Math.round(pm.confidence * 100)}%
                        </strong>
                      </span>
                      {pm.industry && (
                        <span>
                          Industry <strong className="text-foreground">{pm.industry}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>

              <div>
                <h2 className="mb-3 text-sm font-semibold">Swim lanes</h2>
                <div className="space-y-2.5">
                  {pm.lanes.map((lane) => {
                    const laneSteps = pm.steps.filter((s) => s.lane === lane.id);
                    return (
                      <ExpandableCard
                        key={lane.id}
                        title={lane.label}
                        subtitle={`${laneSteps.length} steps`}
                        icon={
                          <div
                            className="h-3.5 w-3.5 rounded-full ring-4 ring-black/[0.03]"
                            style={{ backgroundColor: lane.color || "#2B6DF6" }}
                          />
                        }
                      >
                        <div className="space-y-3">
                          {laneSteps.map((step, i) => (
                            <div key={step.id} className="flex gap-3">
                              <span className="mt-0.5 w-5 shrink-0 font-mono text-xs text-muted-foreground">
                                {i + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium">{step.label}</span>
                                  <span
                                    className={cn(
                                      "rounded-md px-1.5 py-0.5 text-[10px] font-medium capitalize",
                                      STEP_TYPE_COLORS[step.type],
                                    )}
                                  >
                                    {step.type}
                                  </span>
                                </div>
                                {step.description && (
                                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                    {step.description}
                                  </p>
                                )}
                                {step.systems && step.systems.length > 0 && (
                                  <div className="mt-2">
                                    <TagList items={step.systems} color="primary" />
                                  </div>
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

              <ExpandableCard
                title="Connected systems"
                subtitle={`${pm.systems.length} integrations detected`}
                defaultOpen
              >
                <TagList items={pm.systems} color="primary" />
              </ExpandableCard>
            </div>

            <AgentChatPanel stage="intake" />
          </div>
        </>
      )}
    </div>
  );
}
