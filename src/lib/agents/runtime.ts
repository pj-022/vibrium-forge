import type { AgentStage } from "@/lib/domain";
import type { AppSpec } from "@/lib/domain/appspec";
import type { BlueprintDocument } from "@/lib/domain/blueprint";
import type { BRDDocument } from "@/lib/domain/brd";
import type { ExampleId, ProcessMap } from "@/lib/domain/process-map";
import { detectExample, getSeedPackage } from "@/lib/seed";
import { sleep } from "@/lib/utils";

export type AgentEvent =
  | { type: "log"; agent: string; message: string; level?: "info" | "success" | "warning" }
  | { type: "token"; text: string }
  | { type: "patch"; path: string; value: unknown }
  | { type: "done"; result: unknown };

export interface RunAgentInput {
  stage: AgentStage;
  processMap?: ProcessMap;
  brd?: BRDDocument;
  blueprint?: BlueprintDocument;
  exampleId?: ExampleId;
  imageBase64?: string;
  imageName?: string;
  promptText?: string;
  instruction?: string;
}

const PROMPT_LOGS = [
  { agent: "Process Architect", message: "Reading your process brief…", delay: 500 },
  { agent: "Process Architect", message: "Identifying actors, systems, and decision gates…", delay: 700 },
  { agent: "Process Architect", message: "Drafting swim lanes and workflow steps…", delay: 800 },
  { agent: "Process Architect", message: "Mapping handoffs and human-in-the-loop points…", delay: 600 },
  { agent: "Process Architect", message: "Finalizing structured process model…", delay: 500 },
];

const ANALYZE_LOGS = [
  { agent: "Process Analyst", message: "Loading process map…", delay: 400 },
  { agent: "Process Analyst", message: "Detecting swim lanes and role boundaries…", delay: 600 },
  { agent: "Process Analyst", message: "Extracting process steps and decision nodes…", delay: 800 },
  { agent: "Process Analyst", message: "Mapping systems and integration touchpoints…", delay: 500 },
  { agent: "Process Analyst", message: "Building structured process model…", delay: 700 },
];

const BRD_LOGS = [
  { agent: "BRD Architect", message: "Analyzing process model against enterprise BRD template…", delay: 500 },
  { agent: "BRD Architect", message: "Drafting executive summary and problem statement…", delay: 700 },
  { agent: "BRD Architect", message: "Generating functional requirements with step citations…", delay: 900 },
  { agent: "BRD Architect", message: "Adding integrations, data model, and success metrics…", delay: 600 },
  { agent: "BRD Architect", message: "Finalizing phasing, risks, and assumptions…", delay: 500 },
];

const BLUEPRINT_LOGS = [
  { agent: "Automation Designer", message: "Decomposing process into automatable stages…", delay: 600 },
  { agent: "Automation Designer", message: "Designing digital worker roster with autonomy levels…", delay: 800 },
  { agent: "Automation Designer", message: "Building Vibrium Flow workflow graph…", delay: 700 },
  { agent: "Automation Designer", message: "Mapping screens, integrations, and HITL gates…", delay: 600 },
  { agent: "Automation Designer", message: "Calculating ROI and delivery phasing…", delay: 500 },
];

const APPSPEC_LOGS = [
  { agent: "UI Generator", message: "Translating blueprint into application specification…", delay: 500 },
  { agent: "UI Generator", message: "Designing navigation and page layouts…", delay: 700 },
  { agent: "UI Generator", message: "Generating KPI dashboards and data tables…", delay: 600 },
  { agent: "UI Generator", message: "Seeding realistic demo data…", delay: 500 },
  { agent: "UI Generator", message: "Rendering live application preview…", delay: 400 },
];

function logsForStage(stage: AgentStage) {
  switch (stage) {
    case "prompt":
      return PROMPT_LOGS;
    case "analyze":
      return ANALYZE_LOGS;
    case "brd":
      return BRD_LOGS;
    case "blueprint":
      return BLUEPRINT_LOGS;
    case "appspec":
      return APPSPEC_LOGS;
  }
}

async function* replaySeeded(
  stage: AgentStage,
  exampleId: ExampleId,
): AsyncGenerator<AgentEvent> {
  const pkg = getSeedPackage(exampleId);
  const logs = logsForStage(stage);

  for (const log of logs) {
    await sleep(log.delay);
    yield { type: "log", agent: log.agent, message: log.message };
  }

  switch (stage) {
    case "prompt":
    case "analyze":
      yield { type: "done", result: pkg.processMap };
      break;
    case "brd":
      yield { type: "done", result: pkg.brd };
      break;
    case "blueprint":
      yield { type: "done", result: pkg.blueprint };
      break;
    case "appspec":
      yield { type: "done", result: pkg.appSpec };
      break;
  }
}

async function* callLlmFallback(
  stage: AgentStage,
  input: RunAgentInput,
): AsyncGenerator<AgentEvent> {
  yield {
    type: "log",
    agent: "Vision Engine",
    message: "No seeded match — invoking vision LLM for analysis…",
    level: "warning",
  };

  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stage,
        imageBase64: input.imageBase64,
        imageName: input.imageName,
        processMap: input.processMap,
        brd: input.brd,
        blueprint: input.blueprint,
        instruction: input.instruction,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: "LLM unavailable" }));
      yield {
        type: "log",
        agent: "Vision Engine",
        message: `LLM fallback unavailable: ${err.error}. Using generic template.`,
        level: "warning",
      };
      yield { type: "done", result: buildGenericFallback(stage, input) };
      return;
    }

    const data = await response.json();
    yield { type: "log", agent: "Vision Engine", message: "LLM analysis complete.", level: "success" };
    yield { type: "done", result: data.result };
  } catch {
    yield {
      type: "log",
      agent: "Vision Engine",
      message: "LLM unavailable — using generic template.",
      level: "warning",
    };
    yield { type: "done", result: buildGenericFallback(stage, input) };
  }
}

function buildGenericFallback(stage: AgentStage, input: RunAgentInput): unknown {
  const title = input.processMap?.title || input.imageName?.replace(/\.[^.]+$/, "") || "Custom Process";
  const ts = new Date().toISOString();

  if (stage === "analyze") {
    return {
      id: crypto.randomUUID(),
      title,
      subtitle: "AI-extracted process",
      industry: "General",
      lanes: [
        { id: "l1", label: "Requester" },
        { id: "l2", label: "Operations" },
        { id: "l3", label: "Systems" },
      ],
      steps: [
        { id: "s1", label: "Submit request", lane: "Requester", type: "start" },
        { id: "s2", label: "Review & validate", lane: "Operations", type: "task" },
        { id: "s3", label: "Approved?", lane: "Operations", type: "decision" },
        { id: "s4", label: "Execute workflow", lane: "Systems", type: "system" },
        { id: "s5", label: "Complete", lane: "Requester", type: "end" },
      ],
      decisionPoints: 1,
      systems: ["Email", "CRM"],
      confidence: 0.72,
      extractedAt: ts,
    } satisfies ProcessMap;
  }

  if (stage === "brd") {
    return {
      id: crypto.randomUUID(),
      processMapId: input.processMap?.id || "",
      title: `${title} — Business Requirements`,
      version: 1,
      status: "draft" as const,
      sections: [
        {
          id: "exec",
          type: "executive_summary" as const,
          title: "Executive Summary",
          content: `This BRD defines requirements to transform the ${title} process with Agentic AI — digital workers and workflow orchestration.`,
          confidence: 0.75,
          citations: [],
          lastUpdated: ts,
        },
        {
          id: "func",
          type: "functional_requirements" as const,
          title: "Functional Requirements",
          content: "The platform shall ingest process requests, route them through AI agents, and provide human-in-the-loop approval gates.",
          bullets: [
            "Automated intake and validation",
            "AI agent orchestration via Vibrium Flow",
            "Real-time status tracking and audit trail",
          ],
          confidence: 0.7,
          citations: [],
          lastUpdated: ts,
        },
      ],
      generatedAt: ts,
      updatedAt: ts,
    } satisfies BRDDocument;
  }

  if (stage === "blueprint") {
    return {
      id: crypto.randomUUID(),
      brdId: input.brd?.id || "",
      title: `${title} — Automation Blueprint`,
      version: 1,
      agents: [
        {
          id: "intake_agent",
          name: "Intake Agent",
          role: "Request processing",
          description: "Parses and validates incoming requests",
          autonomy: "auto" as const,
          triggers: ["New request submitted"],
          tools: ["Email parser", "Form validator"],
          model: "gpt-4.1-mini",
        },
        {
          id: "orchestrator",
          name: "Workflow Orchestrator",
          role: "Process routing",
          description: "Routes tasks through the automation pipeline",
          autonomy: "auto_with_approval" as const,
          triggers: ["Request validated"],
          tools: ["Vibrium Flow", "Decision engine"],
          model: "gpt-4.1-mini",
        },
      ],
      workflow: {
        nodes: [
          { id: "n1", type: "trigger", label: "New Request", position: { x: 0, y: 100 } },
          { id: "n2", type: "agent", label: "Intake Agent", agentId: "intake_agent", position: { x: 250, y: 100 } },
          { id: "n3", type: "human", label: "Review", position: { x: 500, y: 100 } },
          { id: "n4", type: "end", label: "Complete", position: { x: 750, y: 100 } },
        ],
        edges: [
          { id: "e1", source: "n1", target: "n2" },
          { id: "e2", source: "n2", target: "n3" },
          { id: "e3", source: "n3", target: "n4" },
        ],
      },
      screens: [
        { id: "dash", name: "Dashboard", route: "/", description: "Overview", blocks: ["kpiRow", "activityFeed"] },
      ],
      integrations: [],
      dataModel: [],
      hitlPoints: [{ id: "h1", stage: "Review", action: "Approve request", approver: "Manager", sla: "4 hours" }],
      phases: [{ id: "p1", name: "Phase 1", duration: "4 weeks", deliverables: ["Core workflow"], agents: ["intake_agent"] }],
      roiSummary: "Estimated 60% reduction in manual processing time.",
      generatedAt: ts,
      updatedAt: ts,
    } satisfies BlueprintDocument;
  }

  return {
    id: crypto.randomUUID(),
    blueprintId: input.blueprint?.id || "",
    name: title,
    tagline: "AI-powered process automation",
    primaryColor: "#2B6DF6",
    accentColor: "#00C4CC",
    pages: [
      {
        id: "home",
        name: "Dashboard",
        route: "/",
        blocks: [
          {
            id: "kpi1",
            type: "kpiRow",
            config: {
              items: [
                { label: "Active Requests", value: 24, change: "+12%", trend: "up" },
                { label: "Completed Today", value: 8, change: "+3", trend: "up" },
                { label: "Avg. Processing", value: "2.4h", change: "-18%", trend: "down" },
              ],
            },
          },
        ],
      },
    ],
    seedData: {},
    generatedAt: ts,
  } satisfies AppSpec;
}

export async function* runAgent(input: RunAgentInput): AsyncGenerator<AgentEvent> {
  const exampleId =
    input.exampleId ||
    input.processMap?.exampleId ||
    (input.imageName ? detectExample(input.imageName) : undefined) ||
    (input.promptText ? detectExample(input.promptText) : undefined);

  if (exampleId && !input.instruction) {
    yield* replaySeeded(input.stage, exampleId);
    return;
  }

  if ((input.stage === "analyze" || input.stage === "prompt") && (input.imageBase64 || input.promptText)) {
    yield* callLlmFallback(input.stage === "prompt" ? "analyze" : input.stage, {
      ...input,
      stage: "analyze",
    });
    return;
  }

  if (exampleId) {
    yield* replaySeeded(input.stage, exampleId);
    return;
  }

  yield* callLlmFallback(input.stage === "prompt" ? "analyze" : input.stage, {
    ...input,
    stage: input.stage === "prompt" ? "analyze" : input.stage,
  });
}

export async function consumeAgent(
  input: RunAgentInput,
  onEvent: (event: AgentEvent) => void,
): Promise<unknown> {
  let result: unknown;
  for await (const event of runAgent(input)) {
    onEvent(event);
    if (event.type === "done") result = event.result;
  }
  return result;
}
