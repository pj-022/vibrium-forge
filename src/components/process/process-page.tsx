"use client";

import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { PageHeader } from "@/components/layout/page-header";
import { SwimlaneDiagram } from "@/components/process/swimlane-diagram";
import { ExpandableCard, TagList } from "@/components/shared/expandable-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LIVE_DEMO_URLS } from "@/lib/seed";
import { useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Building2,
  ExternalLink,
  GitBranch,
  Layers,
  MessageSquareText,
} from "lucide-react";
import { useRouter } from "next/navigation";

const STEP_TYPE_COLORS: Record<string, string> = {
  start: "bg-success/10 text-success",
  end: "bg-secondary text-muted-foreground",
  task: "bg-primary/10 text-primary",
  decision: "bg-warning/10 text-warning",
  system: "bg-accent-brand/10 text-accent-brand",
};

export function ProcessPage() {
  const router = useRouter();
  const { project, setStage } = useForgeStore();
  const pm = project?.processMap;
  const liveUrl = pm?.exampleId ? LIVE_DEMO_URLS[pm.exampleId] : undefined;

  if (!pm) {
    return (
      <div className="page-shell py-20 text-center">
        <p className="text-muted-foreground">
          Generate a process flow from your brief first.
        </p>
        <Button className="mt-4" onClick={() => router.push("/")}>
          <MessageSquareText className="h-4 w-4" />
          Go to prompt
        </Button>
      </div>
    );
  }

  const decisions = pm.steps.filter((s) => s.type === "decision");
  const workflowSteps = pm.steps.filter((s) => s.type !== "start" && s.type !== "end");

  return (
    <div className="page-shell py-8 lg:py-10">
      <PageHeader
        eyebrow="Step 2 · Process flow"
        title={pm.title}
        description={`${pm.subtitle || "Structured process model"} · Swim lanes, workflows, and decision gates generated from your brief. Refine with the Process Analyst before the BRD.`}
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
              variant="outline"
              className="rounded-full"
              onClick={() => {
                setStage("prompt");
                router.push("/");
              }}
            >
              Edit brief
            </Button>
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

      <div className="mb-5 fade-in space-y-5">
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

        <SwimlaneDiagram processMap={pm} />
      </div>

      <div className="workspace-grid">
        <div className="space-y-5 fade-in">
          {project.prompt && (
            <ExpandableCard
              title="Source brief"
              subtitle="Client process description that generated this flow"
            >
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {project.prompt}
              </p>
            </ExpandableCard>
          )}

          <div>
            <h2 className="mb-3 text-sm font-semibold">Lane details</h2>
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
            title="End-to-end workflow"
            subtitle={`${workflowSteps.length} tasks across ${pm.lanes.length} lanes`}
            defaultOpen
          >
            <ol className="space-y-3">
              {pm.steps.map((step, i) => {
                const lane = pm.lanes.find((l) => l.id === step.lane);
                return (
                  <li key={step.id} className="flex gap-3">
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-[11px] font-semibold text-muted-foreground">
                      {i + 1}
                    </span>
                    <div className="min-w-0 flex-1 border-b border-border/50 pb-3 last:border-0">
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
                        {lane && (
                          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: lane.color || "#2B6DF6" }}
                            />
                            {lane.label}
                          </span>
                        )}
                      </div>
                      {step.description && (
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {step.description}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </ExpandableCard>

          {decisions.length > 0 && (
            <ExpandableCard
              title="Decision gates"
              subtitle={`${decisions.length} human or system branches`}
              defaultOpen
            >
              <div className="space-y-3">
                {decisions.map((step) => {
                  const lane = pm.lanes.find((l) => l.id === step.lane);
                  return (
                    <div
                      key={step.id}
                      className="rounded-xl border border-warning/20 bg-warning/[0.04] px-4 py-3"
                    >
                      <p className="text-sm font-medium">{step.label}</p>
                      {step.description && (
                        <p className="mt-1 text-xs text-muted-foreground">{step.description}</p>
                      )}
                      {lane && (
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          Owned by {lane.label}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </ExpandableCard>
          )}

          <ExpandableCard
            title="Connected systems"
            subtitle={`${pm.systems.length} integrations detected`}
            defaultOpen
          >
            <TagList items={pm.systems} color="primary" />
          </ExpandableCard>
        </div>

        <AgentChatPanel stage="process" />
      </div>
    </div>
  );
}
