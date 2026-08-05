"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AgentConsole } from "@/components/agents/agent-console";
import { consumeAgent } from "@/lib/agents/runtime";
import type { AutonomyLevel, DigitalWorker } from "@/lib/domain/blueprint";
import { useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { ArrowRight, Bot, Shield, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { toast } from "sonner";

const AUTONOMY_LABELS: Record<AutonomyLevel, { label: string; color: string }> = {
  auto: { label: "Fully Autonomous", color: "bg-success/10 text-success" },
  auto_with_approval: { label: "Auto + Approval", color: "bg-primary/10 text-primary" },
  draft: { label: "Draft for Review", color: "bg-warning/10 text-warning" },
  suggest: { label: "Suggest Only", color: "bg-muted text-muted-foreground" },
};

const NODE_COLORS: Record<string, string> = {
  trigger: "#2B6DF6",
  agent: "#10B981",
  condition: "#F59E0B",
  human: "#7C3AED",
  integration: "#00C4CC",
  end: "#64748B",
};

function AgentCard({ agent }: { agent: DigitalWorker }) {
  const autonomy = AUTONOMY_LABELS[agent.autonomy];
  return (
    <div className="rounded-xl border border-border bg-card p-4 fade-in">
      <div className="flex items-start gap-3">
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${agent.color || "#2B6DF6"}15` }}
        >
          <Bot className="h-5 w-5" style={{ color: agent.color || "#2B6DF6" }} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="font-medium text-sm">{agent.name}</p>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", autonomy.color)}>
              {autonomy.label}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">{agent.role}</p>
          <p className="text-xs mt-2 leading-relaxed">{agent.description}</p>
          <div className="mt-2 flex flex-wrap gap-1">
            {agent.tools.map((t) => (
              <span key={t} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{t}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function BlueprintWorkspace() {
  const router = useRouter();
  const {
    project,
    agentLogs,
    isRunning,
    updateBlueprint,
    addLog,
    clearLogs,
    setRunning,
    setStage,
    pushVersion,
  } = useForgeStore();

  const blueprint = project?.blueprint;

  const generateBlueprint = useCallback(async () => {
    if (!project?.brd || !project.processMap) return;
    clearLogs();
    setRunning(true);

    try {
      const result = await consumeAgent(
        {
          stage: "blueprint",
          processMap: project.processMap,
          brd: project.brd,
          exampleId: project.processMap.exampleId,
        },
        (event) => {
          if (event.type === "log") addLog({ agent: event.agent, message: event.message, level: event.level ?? "info" });
        },
      );

      if (result && typeof result === "object" && "agents" in result) {
        updateBlueprint(result as import("@/lib/domain/blueprint").BlueprintDocument);
        pushVersion({
          stage: "blueprint",
          label: "Blueprint v1 generated",
          blueprint: result as import("@/lib/domain/blueprint").BlueprintDocument,
        });
        toast.success("Automation blueprint generated");
      }
    } finally {
      setRunning(false);
    }
  }, [project, clearLogs, setRunning, addLog, updateBlueprint, pushVersion]);

  useEffect(() => {
    if (project?.brd && !blueprint && !isRunning) {
      generateBlueprint();
    }
  }, [project?.brd, blueprint, isRunning, generateBlueprint]);

  const flowNodes: Node[] = useMemo(() => {
    if (!blueprint) return [];
    return blueprint.workflow.nodes.map((n) => ({
      id: n.id,
      type: "default",
      position: n.position,
      data: { label: n.label },
      style: {
        background: NODE_COLORS[n.type] || "#2B6DF6",
        color: "white",
        border: "none",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 11,
        fontWeight: 500,
        minWidth: 100,
        textAlign: "center" as const,
      },
    }));
  }, [blueprint]);

  const flowEdges: Edge[] = useMemo(() => {
    if (!blueprint) return [];
    return blueprint.workflow.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: e.label,
      animated: true,
      style: { stroke: "#2B6DF6", strokeWidth: 2 },
    }));
  }, [blueprint]);

  if (!project?.brd) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-muted-foreground">Complete the BRD first.</p>
        <Button className="mt-4" onClick={() => router.push("/brd")}>Go to BRD</Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">{blueprint?.title || "Generating Blueprint…"}</h1>
          <p className="text-sm text-muted-foreground">
            {blueprint
              ? `${blueprint.agents.length} digital workers · ${blueprint.screens.length} screens · ${blueprint.hitlPoints.length} approval gates`
              : "Designing your automation architecture…"}
          </p>
        </div>
        {blueprint && (
          <Button variant="gradient" size="sm" onClick={() => { setStage("preview"); router.push("/preview"); }}>
            Generate Live App <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Tabs defaultValue="agents">
          <TabsList>
            <TabsTrigger value="agents">Digital Workers</TabsTrigger>
            <TabsTrigger value="workflow">Workflow</TabsTrigger>
            <TabsTrigger value="screens">Screens</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="phasing">Phasing & ROI</TabsTrigger>
          </TabsList>

          <TabsContent value="agents">
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.agents.map((a) => <AgentCard key={a.id} agent={a} />) || (
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="workflow">
            <Card>
              <CardContent className="p-0">
                <div className="h-[500px]">
                  {blueprint ? (
                    <ReactFlow nodes={flowNodes} edges={flowEdges} fitView proOptions={{ hideAttribution: true }}>
                      <Background />
                      <Controls />
                      <MiniMap />
                    </ReactFlow>
                  ) : (
                    <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                      Building workflow graph…
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="screens">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {blueprint?.screens.map((screen) => (
                <Card key={screen.id}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{screen.name}</CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">{screen.route}</p>
                  </CardHeader>
                  <CardContent>
                    <p className="text-xs text-muted-foreground mb-2">{screen.description}</p>
                    <div className="flex flex-wrap gap-1">
                      {screen.blocks.map((b) => (
                        <span key={b} className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">{b}</span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="integrations">
            <div className="space-y-2">
              {blueprint?.integrations.map((int) => (
                <div key={int.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
                  <Zap className="h-4 w-4 text-accent-brand shrink-0" />
                  <div>
                    <p className="text-sm font-medium">{int.name}</p>
                    <p className="text-xs text-muted-foreground">{int.type} · {int.direction} — {int.purpose}</p>
                  </div>
                </div>
              ))}
            </div>
            {blueprint && blueprint.hitlPoints.length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Shield className="h-4 w-4" /> Human-in-the-Loop Gates
                </h3>
                {blueprint.hitlPoints.map((h) => (
                  <div key={h.id} className="rounded-lg bg-muted/50 p-3 mb-2 text-xs">
                    <p className="font-medium">{h.stage}</p>
                    <p className="text-muted-foreground">{h.action} — {h.approver} · SLA: {h.sla}</p>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="phasing">
            <div className="space-y-4">
              {blueprint?.phases.map((phase, i) => (
                <Card key={phase.id}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Phase {i + 1}: {phase.name}</CardTitle>
                    <p className="text-xs text-muted-foreground">{phase.duration}</p>
                  </CardHeader>
                  <CardContent>
                    <ul className="text-xs space-y-1 mb-2">
                      {phase.deliverables.map((d) => (
                        <li key={d} className="flex gap-2"><span className="text-primary">•</span>{d}</li>
                      ))}
                    </ul>
                    <div className="flex flex-wrap gap-1">
                      {phase.agents.map((a) => (
                        <span key={a} className="rounded bg-muted px-1.5 py-0.5 text-[10px]">{a}</span>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {blueprint?.roiSummary && (
                <Card className="border-primary/20 bg-primary/5">
                  <CardContent className="pt-5">
                    <p className="text-sm font-medium mb-1">ROI Summary</p>
                    <p className="text-sm text-muted-foreground">{blueprint.roiSummary}</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <AgentConsole logs={agentLogs} isRunning={isRunning} title="Automation Designer Agent" className="sticky top-20" />
      </div>
    </div>
  );
}
