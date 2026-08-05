"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { consumeAgent } from "@/lib/agents/runtime";
import type { AutonomyLevel, DigitalWorker, IntegrationSpec, ScreenSpec } from "@/lib/domain/blueprint";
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
import {
  ArrowRight,
  Bot,
  Database,
  Layout,
  Monitor,
  Shield,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { ExpandableCard, DetailRow, TagList } from "@/components/shared/expandable-card";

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

function enrichAgent(agent: DigitalWorker): DigitalWorker {
  return {
    ...agent,
    channels: agent.channels ?? ["Email", "System API"],
    runCount: agent.runCount ?? Math.floor(Math.random() * 500) + 50,
    avgLatency: agent.avgLatency ?? `${(Math.random() * 3 + 0.5).toFixed(1)}s`,
    connectedAgents: agent.connectedAgents ?? agent.handoffTo ? [agent.handoffTo!] : [],
    sampleOutput: agent.sampleOutput ?? `Processed successfully — ${agent.role.toLowerCase()} completed with full audit trail logged.`,
  };
}

function enrichScreen(screen: ScreenSpec): ScreenSpec {
  return {
    ...screen,
    layout: screen.layout ?? "Responsive grid — sidebar nav + main content area",
    userActions: screen.userActions ?? [
      "Filter and search records",
      "Click row for detail panel",
      "Export to CSV",
      "Trigger agent action via chat",
    ],
    dataShown: screen.dataShown ?? screen.blocks.map((b) => `${b} data from Vibrium backend`),
    connectedAgents: screen.connectedAgents ?? ["All active digital workers"],
    blockDetails: screen.blockDetails ?? screen.blocks.map((b) => ({
      type: b,
      label: b.replace(/([A-Z])/g, " $1").trim(),
      description: `Renders live ${b} component with seeded demo data and fake API latency`,
      dataSource: "Vibrium API / seeded dataset",
    })),
  };
}

function enrichIntegration(int: IntegrationSpec): IntegrationSpec {
  return {
    ...int,
    authMethod: int.authMethod ?? "Bearer JWT (service account)",
    endpoints: int.endpoints ?? [`POST /v1/${int.name.toLowerCase().replace(/\s+/g, "-")}`, `GET /v1/${int.name.toLowerCase().replace(/\s+/g, "-")}/status`],
    dataFlow: int.dataFlow ?? `${int.direction === "inbound" ? "Receives" : int.direction === "outbound" ? "Sends" : "Syncs"} data — ${int.purpose}`,
  };
}

function AgentDetailCard({ agent }: { agent: DigitalWorker }) {
  const a = enrichAgent(agent);
  const autonomy = AUTONOMY_LABELS[a.autonomy];

  return (
    <ExpandableCard
      title={a.name}
      subtitle={a.role}
      badge={autonomy.label}
      icon={
        <div
          className="flex h-10 w-10 items-center justify-center rounded-lg"
          style={{ backgroundColor: `${a.color || "#2B6DF6"}15` }}
        >
          <Bot className="h-5 w-5" style={{ color: a.color || "#2B6DF6" }} />
        </div>
      }
    >
      <p className="text-xs leading-relaxed text-muted-foreground mb-3">{a.description}</p>
      <DetailRow label="Autonomy" value={<span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", autonomy.color)}>{autonomy.label}</span>} />
      <DetailRow label="Model" value={a.model} />
      <DetailRow label="Avg latency" value={a.avgLatency} />
      <DetailRow label="Total runs" value={a.runCount?.toLocaleString()} />
      <DetailRow label="Triggers" value={<TagList items={a.triggers} color="primary" />} />
      <DetailRow label="Tools" value={<TagList items={a.tools} />} />
      <DetailRow label="Channels" value={<TagList items={a.channels || []} color="success" />} />
      {a.handoffTo && <DetailRow label="Hands off to" value={a.handoffTo} />}
      {a.connectedAgents && a.connectedAgents.length > 0 && (
        <DetailRow label="Connected" value={<TagList items={a.connectedAgents} color="primary" />} />
      )}
      <div className="mt-3 rounded-lg bg-muted/40 p-3">
        <p className="text-[10px] font-medium text-muted-foreground mb-1">Sample output</p>
        <p className="text-xs italic">{a.sampleOutput}</p>
      </div>
    </ExpandableCard>
  );
}

function ScreenDetailCard({ screen }: { screen: ScreenSpec }) {
  const s = enrichScreen(screen);

  return (
    <ExpandableCard
      title={s.name}
      subtitle={s.route}
      badge={s.persona || "All users"}
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
          <Monitor className="h-5 w-5 text-primary" />
        </div>
      }
    >
      <p className="text-xs leading-relaxed text-muted-foreground mb-3">{s.description}</p>
      <DetailRow label="Layout" value={s.layout} />
      <DetailRow label="Persona" value={s.persona || "All authenticated users"} />
      <DetailRow label="User actions" value={<TagList items={s.userActions || []} color="primary" />} />
      <DetailRow label="Data shown" value={<TagList items={s.dataShown || []} />} />
      <DetailRow label="Agents" value={<TagList items={s.connectedAgents || []} color="success" />} />
      <div className="mt-3 space-y-2">
        <p className="text-[10px] font-medium text-muted-foreground">UI blocks</p>
        {s.blockDetails?.map((block) => (
          <div key={block.type} className="rounded-lg border border-border p-2.5">
            <div className="flex items-center gap-2 mb-1">
              <Layout className="h-3 w-3 text-primary" />
              <span className="text-xs font-medium">{block.label}</span>
              <span className="text-[10px] text-muted-foreground font-mono">({block.type})</span>
            </div>
            <p className="text-[11px] text-muted-foreground">{block.description}</p>
            {block.dataSource && (
              <p className="text-[10px] text-primary/70 mt-1">Source: {block.dataSource}</p>
            )}
          </div>
        ))}
      </div>
    </ExpandableCard>
  );
}

function IntegrationDetailCard({ integration }: { integration: IntegrationSpec }) {
  const int = enrichIntegration(integration);

  return (
    <ExpandableCard
      title={int.name}
      subtitle={`${int.type} · ${int.direction}`}
      icon={<Zap className="h-5 w-5 text-accent-brand" />}
    >
      <p className="text-xs text-muted-foreground mb-3">{int.purpose}</p>
      <DetailRow label="Auth" value={int.authMethod} />
      <DetailRow label="Data flow" value={int.dataFlow} />
      <DetailRow label="Endpoints" value={
        <div className="space-y-1">
          {int.endpoints?.map((ep) => (
            <code key={ep} className="block text-[10px] font-mono bg-muted px-1.5 py-0.5 rounded">{ep}</code>
          ))}
        </div>
      } />
    </ExpandableCard>
  );
}

export function BlueprintWorkspace() {
  const router = useRouter();

  const {
    project,
    updateBlueprint,
    addLog,
    clearLogs,
    setRunning,
    isRunning,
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
    <div className="mx-auto max-w-[1500px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">{blueprint?.title || "Generating Blueprint…"}</h1>
          <p className="text-sm text-muted-foreground">
            {blueprint
              ? `${blueprint.agents.length} digital workers · ${blueprint.screens.length} screens · ${blueprint.integrations.length} integrations · ${blueprint.hitlPoints.length} approval gates`
              : "Designing your automation architecture…"}
          </p>
        </div>
        {blueprint && (
          <Button variant="gradient" size="sm" onClick={() => { setStage("preview"); router.push("/preview"); }}>
            Generate Live App <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Tabs defaultValue="agents">
          <TabsList className="flex-wrap h-auto gap-1">
            <TabsTrigger value="agents">Digital Workers ({blueprint?.agents.length ?? "…"})</TabsTrigger>
            <TabsTrigger value="workflow">Workflow</TabsTrigger>
            <TabsTrigger value="screens">Screens ({blueprint?.screens.length ?? "…"})</TabsTrigger>
            <TabsTrigger value="integrations">Integrations</TabsTrigger>
            <TabsTrigger value="data">Data Model</TabsTrigger>
          </TabsList>

          <TabsContent value="agents">
            <p className="text-xs text-muted-foreground mb-3">Click any agent to expand full specification</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.agents.map((a) => (
                <AgentDetailCard key={a.id} agent={a} />
              )) || Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="workflow">
            <Card>
              <CardContent className="p-0">
                <div className="h-[520px]">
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
            {blueprint && blueprint.hitlPoints.length > 0 && (
              <div className="mt-4">
                <h3 className="text-sm font-medium mb-3 flex items-center gap-2">
                  <Shield className="h-4 w-4" /> Human-in-the-Loop Gates
                </h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {blueprint.hitlPoints.map((h) => (
                    <ExpandableCard key={h.id} title={h.stage} subtitle={`SLA: ${h.sla}`} badge={h.approver}>
                      <DetailRow label="Action" value={h.action} />
                      <DetailRow label="Approver" value={h.approver} />
                      <DetailRow label="SLA" value={h.sla} />
                    </ExpandableCard>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="screens">
            <p className="text-xs text-muted-foreground mb-3">Click any screen to see layout, blocks, and user actions</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.screens.map((s) => (
                <ScreenDetailCard key={s.id} screen={s} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="integrations">
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.integrations.map((int) => (
                <IntegrationDetailCard key={int.id} integration={int} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="data">
            <p className="text-xs text-muted-foreground mb-3">Core entities powering the application</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.dataModel.map((entity) => (
                <ExpandableCard
                  key={entity.id}
                  title={entity.name}
                  subtitle={entity.description}
                  icon={<Database className="h-5 w-5 text-primary" />}
                >
                  <DetailRow label="Fields" value={
                    <TagList items={entity.fields} color="primary" />
                  } />
                  <DetailRow label="Description" value={entity.description} />
                </ExpandableCard>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <AgentChatPanel
          stage="blueprint"
          className="sticky top-20 h-[calc(100vh-6rem)]"
          context={{}}
        />
      </div>
    </div>
  );
}
