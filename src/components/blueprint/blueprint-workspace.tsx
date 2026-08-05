"use client";

import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { PageHeader } from "@/components/layout/page-header";
import { DetailRow, ExpandableCard, TagList } from "@/components/shared/expandable-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { consumeAgent } from "@/lib/agents/runtime";
import type {
  AutonomyLevel,
  DigitalWorker,
  IntegrationSpec,
  ScreenSpec,
} from "@/lib/domain/blueprint";
import { LIVE_DEMO_URLS } from "@/lib/seed";
import { useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight,
  Bot,
  Database,
  ExternalLink,
  Layout,
  Monitor,
  Shield,
  Zap,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo } from "react";
import { toast } from "sonner";

const AUTONOMY_LABELS: Record<AutonomyLevel, { label: string; color: string }> = {
  auto: { label: "Fully Autonomous", color: "bg-success/10 text-success" },
  auto_with_approval: { label: "Auto + Approval", color: "bg-primary/10 text-primary" },
  draft: { label: "Draft for Review", color: "bg-warning/10 text-warning" },
  suggest: { label: "Suggest Only", color: "bg-secondary text-muted-foreground" },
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
    runCount: agent.runCount ?? 180,
    avgLatency: agent.avgLatency ?? "1.4s",
    sampleOutput:
      agent.sampleOutput ??
      `Processed successfully — ${agent.role.toLowerCase()} completed with full audit trail logged.`,
  };
}

function enrichScreen(screen: ScreenSpec): ScreenSpec {
  return {
    ...screen,
    layout: screen.layout ?? "Responsive grid — sidebar nav + main content",
    userActions: screen.userActions ?? [
      "Filter and search",
      "Open detail panel",
      "Export CSV",
      "Ask agent via chat",
    ],
    dataShown: screen.dataShown ?? screen.blocks.map((b) => `${b} from Vibrium backend`),
    connectedAgents: screen.connectedAgents ?? ["Active digital workers"],
    blockDetails:
      screen.blockDetails ??
      screen.blocks.map((b) => ({
        type: b,
        label: b.replace(/([A-Z])/g, " $1").trim(),
        description: `Live ${b} component with seeded demo data`,
        dataSource: "Vibrium API / seeded dataset",
      })),
  };
}

function enrichIntegration(int: IntegrationSpec): IntegrationSpec {
  const slug = int.name.toLowerCase().replace(/\s+/g, "-");
  return {
    ...int,
    authMethod: int.authMethod ?? "Bearer JWT (service account)",
    endpoints: int.endpoints ?? [`POST /v1/${slug}`, `GET /v1/${slug}/status`],
    dataFlow:
      int.dataFlow ??
      `${int.direction === "inbound" ? "Receives" : int.direction === "outbound" ? "Sends" : "Syncs"} data — ${int.purpose}`,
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
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${a.color || "#2B6DF6"}18` }}
        >
          <Bot className="h-5 w-5" style={{ color: a.color || "#2B6DF6" }} />
        </div>
      }
    >
      <p className="mb-3 text-sm leading-relaxed text-muted-foreground">{a.description}</p>
      <DetailRow
        label="Autonomy"
        value={
          <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", autonomy.color)}>
            {autonomy.label}
          </span>
        }
      />
      <DetailRow label="Model" value={a.model} />
      <DetailRow label="Avg latency" value={a.avgLatency} />
      <DetailRow label="Total runs" value={a.runCount?.toLocaleString()} />
      <DetailRow label="Triggers" value={<TagList items={a.triggers} color="primary" />} />
      <DetailRow label="Tools" value={<TagList items={a.tools} />} />
      <DetailRow label="Channels" value={<TagList items={a.channels || []} color="success" />} />
      <div className="mt-3 rounded-xl bg-white/80 p-3 ring-1 ring-border/60">
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Sample output
        </p>
        <p className="text-xs italic leading-relaxed">{a.sampleOutput}</p>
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
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/8">
          <Monitor className="h-5 w-5 text-primary" />
        </div>
      }
    >
      <p className="mb-3 text-sm leading-relaxed text-muted-foreground">{s.description}</p>
      <DetailRow label="Layout" value={s.layout} />
      <DetailRow label="Persona" value={s.persona || "All authenticated users"} />
      <DetailRow label="Actions" value={<TagList items={s.userActions || []} color="primary" />} />
      <DetailRow label="Data" value={<TagList items={s.dataShown || []} />} />
      <div className="mt-3 space-y-2">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          UI blocks
        </p>
        {s.blockDetails?.map((block) => (
          <div key={block.type} className="rounded-xl border border-border/70 bg-white/70 p-3">
            <div className="mb-1 flex items-center gap-2">
              <Layout className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold">{block.label}</span>
              <span className="font-mono text-[10px] text-muted-foreground">({block.type})</span>
            </div>
            <p className="text-xs text-muted-foreground">{block.description}</p>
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
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-brand/10">
          <Zap className="h-5 w-5 text-accent-brand" />
        </div>
      }
    >
      <p className="mb-3 text-sm text-muted-foreground">{int.purpose}</p>
      <DetailRow label="Auth" value={int.authMethod} />
      <DetailRow label="Data flow" value={int.dataFlow} />
      <DetailRow
        label="Endpoints"
        value={
          <div className="space-y-1">
            {int.endpoints?.map((ep) => (
              <code key={ep} className="block rounded-md bg-secondary px-2 py-1 font-mono text-[10px]">
                {ep}
              </code>
            ))}
          </div>
        }
      />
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
  const liveUrl = project?.processMap?.exampleId
    ? LIVE_DEMO_URLS[project.processMap.exampleId]
    : undefined;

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
          if (event.type === "log") {
            addLog({
              agent: event.agent,
              message: event.message,
              level: event.level ?? "info",
            });
          }
        },
      );

      if (result && typeof result === "object" && "agents" in result) {
        const doc = result as import("@/lib/domain/blueprint").BlueprintDocument;
        updateBlueprint(doc);
        pushVersion({ stage: "blueprint", label: "Blueprint v1 generated", blueprint: doc });
        toast.success("Automation blueprint generated");
      }
    } finally {
      setRunning(false);
    }
  }, [project, clearLogs, setRunning, addLog, updateBlueprint, pushVersion]);

  useEffect(() => {
    if (project?.brd && !blueprint && !isRunning) generateBlueprint();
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
        borderRadius: 10,
        padding: "10px 14px",
        fontSize: 12,
        fontWeight: 600,
        minWidth: 110,
        textAlign: "center" as const,
        boxShadow: "0 4px 14px rgba(15,23,42,0.12)",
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
      labelStyle: { fontSize: 10, fill: "#64748B" },
    }));
  }, [blueprint]);

  if (!project?.brd) {
    return (
      <div className="page-shell py-20 text-center">
        <p className="text-muted-foreground">Complete the BRD first.</p>
        <Button className="mt-4" onClick={() => router.push("/brd")}>
          Go to BRD
        </Button>
      </div>
    );
  }

  return (
    <div className="page-shell py-8">
      <PageHeader
        eyebrow="Step 4 · Automation Blueprint"
        title={blueprint?.title || "Generating Blueprint…"}
        description={
          blueprint
            ? `${blueprint.agents.length} digital workers · ${blueprint.screens.length} screens · ${blueprint.integrations.length} integrations`
            : "Designing agents, workflow graph, and screen architecture…"
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {liveUrl && (
              <Button variant="outline" size="sm" asChild className="rounded-full">
                <a href={liveUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open live demo
                </a>
              </Button>
            )}
            {blueprint && (
              <Button
                variant="gradient"
                size="sm"
                onClick={() => {
                  setStage("preview");
                  router.push("/preview");
                }}
              >
                Generate Live App
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        }
      />

      <div className="workspace-grid">
        <Tabs defaultValue="agents" className="min-w-0">
          <TabsList className="mb-4 h-auto flex-wrap gap-1 rounded-full bg-muted/60 p-1">
            <TabsTrigger value="agents" className="rounded-full">
              Workers ({blueprint?.agents.length ?? "…"})
            </TabsTrigger>
            <TabsTrigger value="workflow" className="rounded-full">
              Workflow
            </TabsTrigger>
            <TabsTrigger value="screens" className="rounded-full">
              Screens ({blueprint?.screens.length ?? "…"})
            </TabsTrigger>
            <TabsTrigger value="integrations" className="rounded-full">
              Integrations
            </TabsTrigger>
            <TabsTrigger value="data" className="rounded-full">
              Data
            </TabsTrigger>
          </TabsList>

          <TabsContent value="agents" className="mt-0">
            <p className="mb-3 text-xs text-muted-foreground">
              Click any agent for full specification
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.agents.map((a) => (
                <AgentDetailCard key={a.id} agent={a} />
              )) ||
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-24 animate-pulse rounded-2xl bg-muted" />
                ))}
            </div>
          </TabsContent>

          <TabsContent value="workflow" className="mt-0 space-y-4">
            <Card className="surface-card overflow-hidden">
              <CardContent className="p-0">
                <div className="h-[480px] bg-[#f8fafc]">
                  {blueprint ? (
                    <ReactFlow
                      nodes={flowNodes}
                      edges={flowEdges}
                      fitView
                      proOptions={{ hideAttribution: true }}
                    >
                      <Background gap={20} color="#e2e8f0" />
                      <Controls />
                      <MiniMap />
                    </ReactFlow>
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                      Building workflow graph…
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {blueprint && blueprint.hitlPoints.length > 0 && (
              <div>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <Shield className="h-4 w-4 text-primary" />
                  Human-in-the-loop gates
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {blueprint.hitlPoints.map((h) => (
                    <ExpandableCard
                      key={h.id}
                      title={h.stage}
                      subtitle={`SLA: ${h.sla}`}
                      badge={h.approver}
                    >
                      <DetailRow label="Action" value={h.action} />
                      <DetailRow label="Approver" value={h.approver} />
                      <DetailRow label="SLA" value={h.sla} />
                    </ExpandableCard>
                  ))}
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="screens" className="mt-0">
            <p className="mb-3 text-xs text-muted-foreground">
              Click any screen for layout, blocks, and actions
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.screens.map((s) => (
                <ScreenDetailCard key={s.id} screen={s} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="integrations" className="mt-0">
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.integrations.map((int) => (
                <IntegrationDetailCard key={int.id} integration={int} />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="data" className="mt-0">
            <div className="grid gap-3 sm:grid-cols-2">
              {blueprint?.dataModel.map((entity) => (
                <ExpandableCard
                  key={entity.id}
                  title={entity.name}
                  subtitle={entity.description}
                  icon={
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/8">
                      <Database className="h-5 w-5 text-primary" />
                    </div>
                  }
                >
                  <DetailRow
                    label="Fields"
                    value={<TagList items={entity.fields} color="primary" />}
                  />
                  <DetailRow label="Description" value={entity.description} />
                </ExpandableCard>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <AgentChatPanel stage="blueprint" />
      </div>
    </div>
  );
}
