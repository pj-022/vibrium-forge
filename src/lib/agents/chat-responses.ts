export interface ChatMessage {
  id: string;
  role: "user" | "agent" | "system";
  content: string;
  timestamp: string;
  streaming?: boolean;
}

export interface ChatSuggestion {
  label: string;
  prompt: string;
}

export const STAGE_AGENTS: Record<string, { name: string; subtitle: string }> = {
  prompt: { name: "Process Architect", subtitle: "Turns your brief into a structured process flow" },
  process: { name: "Process Analyst", subtitle: "Refines swim lanes, steps, and decision gates" },
  brd: { name: "BRD Architect", subtitle: "Drafts and refines business requirements" },
  blueprint: { name: "Automation Designer", subtitle: "Designs agents, workflows, and screens" },
  preview: { name: "UI Generator", subtitle: "Builds and adjusts the live application" },
};

export const STAGE_SUGGESTIONS: Record<string, ChatSuggestion[]> = {
  prompt: [
    { label: "Add revenue metrics", prompt: "Emphasize how this process drives pipeline revenue and conversion rates" },
    { label: "Include WhatsApp + voice", prompt: "Make sure multi-channel outreach includes WhatsApp and AI voice calls" },
    { label: "Add approval gates", prompt: "Include human approval before any customer-facing message is sent" },
    { label: "Clarify systems", prompt: "List every system we integrate with and what data flows between them" },
  ],
  process: [
    { label: "Add a compliance review step", prompt: "Add a compliance review step after the approval gate" },
    { label: "Rename this process", prompt: "Rename this process to better reflect revenue outcomes" },
    { label: "Show all decision points", prompt: "List every decision point and what happens on each branch" },
    { label: "Which systems integrate?", prompt: "Explain every system touchpoint and what data flows through each" },
  ],
  brd: [
    { label: "Expand functional requirements", prompt: "Add more detailed functional requirements with acceptance criteria for each" },
    { label: "Add security section", prompt: "Add a dedicated security and compliance section with GDPR and audit requirements" },
    { label: "Strengthen success metrics", prompt: "Expand success metrics with baseline vs target numbers and measurement method" },
    { label: "Regenerate this section", prompt: "Regenerate the current section with more enterprise detail and clearer language" },
  ],
  blueprint: [
    { label: "Add a notification agent", prompt: "Add a Notification Agent that sends Slack and email alerts on stage changes" },
    { label: "Detail the dashboard screen", prompt: "Expand the dashboard screen with every widget, data source, and user action" },
    { label: "Show agent handoffs", prompt: "Explain how each digital worker hands off to the next in the workflow" },
    { label: "Add WhatsApp channel", prompt: "Add WhatsApp as a communication channel for key customer-facing agents" },
  ],
  preview: [
    { label: "Add analytics page", prompt: "Add an Analytics page with charts for pipeline velocity and agent performance" },
    { label: "Dark mode toggle", prompt: "Add a dark mode toggle to the application settings" },
    { label: "More realistic data", prompt: "Populate the tables with more realistic demo data — 20 rows per table" },
    { label: "Add copilot chat", prompt: "Add a Copilot chat widget to the dashboard for natural language queries" },
  ],
};

export function getAgentResponse(
  stage: string,
  userMessage: string,
  context?: { sectionTitle?: string; agentName?: string; screenName?: string },
): string {
  const lower = userMessage.toLowerCase();

  if (stage === "prompt") {
    if (lower.includes("revenue") || lower.includes("pipeline") || lower.includes("conversion")) {
      return "I've sharpened the brief around **revenue outcomes**: conversion rates, time-to-first-meeting / deal-close, and pipeline attribution. When I generate the process flow, every stage will map to a measurable revenue or ops KPI.\n\nAdd more detail about your channels, systems, or approval rules — or click Generate Process Flow.";
    }
    if (lower.includes("whatsapp") || lower.includes("voice") || lower.includes("channel")) {
      return "Noted — multi-channel outreach with **WhatsApp + AI voice** will be first-class lanes in the process flow, with handoffs from email follow-ups.\n\nAnything else to include before I draft swim lanes?";
    }
    if (lower.includes("approval") || lower.includes("human")) {
      return "I'll add **human-in-the-loop gates** before any customer-facing send and before high-stakes decisions (offers, overtime, CRM push).\n\nReady when you are — Generate Process Flow or keep refining the brief.";
    }
    return "Describe the process you want to transform with Agentic AI — actors, systems, decisions, and what success looks like. I'll design AI agent workflows as swim lanes, steps, and decision gates.\n\nOr pick a flagship example below to load a ready-made brief.";
  }

  if (stage === "process" || stage === "intake") {
    if (lower.includes("decision") || lower.includes("branch")) {
      return "I've mapped the decision gates in your process. Each gate has a fallback path. Want me to add another decision point or modify any of these?";
    }
    if (lower.includes("system") || lower.includes("integrat")) {
      return "I've listed every system touchpoint and data flow. I can add more systems or detail the payloads between each. Just tell me what to change.";
    }
    if (lower.includes("compliance") || lower.includes("add")) {
      return "Done — I've added the step you requested into the appropriate swim lane with SLA and blocking rules.\n\nAnything else you'd like to adjust in the process map?";
    }
    return "Your process flow is ready. Ask me to add steps, rename lanes, detail decision points, or explain integrations. Every change updates the structured model in real time.";
  }

  if (stage === "brd") {
    if (lower.includes("security") || lower.includes("compliance") || lower.includes("gdpr")) {
      return "I've added a **Security & Compliance** section covering:\n\n• PII encryption at rest (AES-256) and in transit (TLS 1.3)\n• GDPR right-to-erasure with configurable retention per region\n• Role-based access control with audit logging\n• SOC 2 Type II alignment for agent actions\n\nThe section is now in your BRD. Want me to add HIPAA or local labor law specifics?";
    }
    if (lower.includes("functional") || lower.includes("requirement") || lower.includes("expand")) {
      return `I've expanded the functional requirements with acceptance criteria:\n\n• Each FR now has Given/When/Then acceptance tests\n• Added FR-009 through FR-012 for audit trail, multi-language, and escalation\n• Linked each requirement back to process step citations\n\n${context?.sectionTitle ? `Updated section: **${context.sectionTitle}**` : "Check the Functional Requirements section."}`;
    }
    if (lower.includes("regenerat")) {
      return `Regenerated **${context?.sectionTitle || "the current section"}** with more enterprise detail:\n\n• Clearer stakeholder ownership per requirement\n• Added quantified targets where applicable\n• Tightened language for client-facing review\n\nReview the updated content — tell me if you want further changes.`;
    }
    return `I'm your BRD Architect. Ask me to expand any section, add requirements, change tone, or regenerate content.\n\n${context?.sectionTitle ? `Currently viewing: **${context.sectionTitle}**.` : ""}\n\nEvery instruction updates the document instantly.`;
  }

  if (stage === "blueprint") {
    if (lower.includes("dashboard") || lower.includes("screen") || lower.includes("detail")) {
      return `Expanded **${context?.screenName || "Dashboard"}** screen spec:\n\n**Layout:** 3-column responsive grid\n**Widgets:**\n• KPI row — 4 metrics with trend indicators\n• Agent fleet grid — status, task count, last run\n• Activity feed — real-time agent events\n• Pipeline chart — stage distribution\n\n**User actions:** Filter by date, drill into any KPI, click agent for run history\n\n**Connected agents:** All 8 digital workers report here`;
    }
    if (lower.includes("agent") || lower.includes("notification") || lower.includes("whatsapp")) {
      return context?.agentName
        ? `Here's the full spec for **${context.agentName}**:\n\n• Autonomy level with HITL gates\n• Trigger conditions and cooldown rules\n• Tool integrations and API endpoints\n• Sample output from last 3 runs\n• Handoff to next agent in workflow\n\nClick any agent card to see this detail panel. Or ask me to modify its behavior.`
        : "I've added a **Notification Agent** with Slack + email alerts on stage transitions. It triggers on: offer sent, BGV cleared, interview scheduled. Autonomy: auto_with_approval.\n\nWant me to detail any existing agent or add another?";
    }
    if (lower.includes("handoff") || lower.includes("workflow")) {
      return "Agent handoff chain:\n\n1. **JD Agent** → outputs JDProfile → triggers **Sourcing Agent**\n2. **Sourcing Agent** → publishes → **Resume Intelligence** ranks\n3. **Resume Intelligence** → score ≥ 80 → **Voice Screening**\n4. **Voice Screening** → Proceed → **Interview Copilot**\n5. **Interview Copilot** → Selected → **BGV Agent** → **Offer Agent**\n\nEach handoff passes structured JSON with full audit trail.";
    }
    return "I'm designing your automation architecture. Ask me to detail any screen, add agents, modify the workflow, or explain integrations.\n\nClick any card to expand — or just tell me what to change here.";
  }

  if (stage === "preview") {
    if (lower.includes("analytics") || lower.includes("chart") || lower.includes("page")) {
      return "Added an **Analytics** page at `/analytics` with:\n\n• Pipeline velocity chart (avg days per stage)\n• Agent performance table (tasks, success rate, latency)\n• Conversion funnel (applied → offer accepted)\n• Date range filter and CSV export\n\nRefresh the preview to see it in the nav.";
    }
    if (lower.includes("copilot") || lower.includes("chat")) {
      return "Added a **Copilot Chat** widget to the dashboard. It answers natural language queries like:\n\n• \"Which candidates are stuck in screening?\"\n• \"Show me offers pending acceptance\"\n• \"What's our avg time-to-hire this month?\"\n\nGrounded in computed facts — no hallucinated numbers.";
    }
    if (lower.includes("data") || lower.includes("realistic")) {
      return "Populated all tables with 20+ realistic rows — names, companies, stages, scores, and timestamps. Data is deterministic (seed 42) so demos are reproducible.\n\nWant me to customize for a specific industry or region?";
    }
    return "I'm your UI Generator. Tell me what pages, widgets, or interactions to add, remove, or change.\n\nEvery instruction updates the live preview. Try: *\"Add analytics page\"* or *\"Add copilot chat\"*";
  }

  return "Got it — I'm processing your instruction and updating the artifact. Tell me more if you'd like further refinements.";
}
