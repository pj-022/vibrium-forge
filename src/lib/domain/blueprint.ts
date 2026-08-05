import { z } from "zod";

export type AutonomyLevel =
  | "auto"
  | "auto_with_approval"
  | "draft"
  | "suggest";

export interface DigitalWorker {
  id: string;
  name: string;
  role: string;
  description: string;
  autonomy: AutonomyLevel;
  triggers: string[];
  tools: string[];
  model: string;
  color?: string;
  channels?: string[];
  sampleOutput?: string;
  connectedAgents?: string[];
  runCount?: number;
  avgLatency?: string;
  handoffTo?: string;
}

export interface WorkflowNode {
  id: string;
  type: "trigger" | "agent" | "condition" | "human" | "integration" | "end";
  label: string;
  agentId?: string;
  position: { x: number; y: number };
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
}

export interface ScreenBlockDetail {
  type: string;
  label: string;
  description: string;
  dataSource?: string;
}

export interface ScreenSpec {
  id: string;
  name: string;
  route: string;
  description: string;
  blocks: string[];
  persona?: string;
  layout?: string;
  userActions?: string[];
  dataShown?: string[];
  connectedAgents?: string[];
  blockDetails?: ScreenBlockDetail[];
}

export interface IntegrationSpec {
  id: string;
  name: string;
  type: string;
  direction: "inbound" | "outbound" | "bidirectional";
  purpose: string;
  authMethod?: string;
  endpoints?: string[];
  dataFlow?: string;
}

export interface DataEntity {
  id: string;
  name: string;
  fields: string[];
  description: string;
}

export interface HitlPoint {
  id: string;
  stage: string;
  action: string;
  approver: string;
  sla: string;
}

export interface PhaseSpec {
  id: string;
  name: string;
  duration: string;
  deliverables: string[];
  agents: string[];
}

export interface BlueprintDocument {
  id: string;
  brdId: string;
  title: string;
  version: number;
  agents: DigitalWorker[];
  workflow: { nodes: WorkflowNode[]; edges: WorkflowEdge[] };
  screens: ScreenSpec[];
  integrations: IntegrationSpec[];
  dataModel: DataEntity[];
  hitlPoints: HitlPoint[];
  phases: PhaseSpec[];
  roiSummary: string;
  generatedAt: string;
  updatedAt: string;
}

export const DigitalWorkerSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  description: z.string(),
  autonomy: z.enum(["auto", "auto_with_approval", "draft", "suggest"]),
  triggers: z.array(z.string()),
  tools: z.array(z.string()),
  model: z.string(),
  color: z.string().optional(),
});

export const WorkflowNodeSchema = z.object({
  id: z.string(),
  type: z.enum(["trigger", "agent", "condition", "human", "integration", "end"]),
  label: z.string(),
  agentId: z.string().optional(),
  position: z.object({ x: z.number(), y: z.number() }),
});

export const WorkflowEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  label: z.string().optional(),
});

export const ScreenSpecSchema = z.object({
  id: z.string(),
  name: z.string(),
  route: z.string(),
  description: z.string(),
  blocks: z.array(z.string()),
  persona: z.string().optional(),
});

export const BlueprintDocumentSchema = z.object({
  id: z.string(),
  brdId: z.string(),
  title: z.string(),
  version: z.number(),
  agents: z.array(DigitalWorkerSchema),
  workflow: z.object({
    nodes: z.array(WorkflowNodeSchema),
    edges: z.array(WorkflowEdgeSchema),
  }),
  screens: z.array(ScreenSpecSchema),
  integrations: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      type: z.string(),
      direction: z.enum(["inbound", "outbound", "bidirectional"]),
      purpose: z.string(),
    }),
  ),
  dataModel: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      fields: z.array(z.string()),
      description: z.string(),
    }),
  ),
  hitlPoints: z.array(
    z.object({
      id: z.string(),
      stage: z.string(),
      action: z.string(),
      approver: z.string(),
      sla: z.string(),
    }),
  ),
  phases: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      duration: z.string(),
      deliverables: z.array(z.string()),
      agents: z.array(z.string()),
    }),
  ),
  roiSummary: z.string(),
  generatedAt: z.string(),
  updatedAt: z.string(),
});
