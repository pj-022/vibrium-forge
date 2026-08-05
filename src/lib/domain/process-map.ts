import { z } from "zod";

export type ExampleId = "hiring" | "pinelabs-leadgen" | "export-sourcing";

export interface ProcessStep {
  id: string;
  label: string;
  lane: string;
  type: "task" | "decision" | "start" | "end" | "system";
  description?: string;
  systems?: string[];
}

export interface ProcessLane {
  id: string;
  label: string;
  color?: string;
}

export interface ProcessMap {
  id: string;
  title: string;
  subtitle?: string;
  industry?: string;
  exampleId?: ExampleId;
  lanes: ProcessLane[];
  steps: ProcessStep[];
  decisionPoints: number;
  systems: string[];
  estimatedDuration?: string;
  confidence: number;
  extractedAt: string;
  imageUrl?: string;
}

export const ProcessStepSchema = z.object({
  id: z.string(),
  label: z.string(),
  lane: z.string(),
  type: z.enum(["task", "decision", "start", "end", "system"]),
  description: z.string().optional(),
  systems: z.array(z.string()).optional(),
});

export const ProcessLaneSchema = z.object({
  id: z.string(),
  label: z.string(),
  color: z.string().optional(),
});

export const ProcessMapSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  industry: z.string().optional(),
  exampleId: z.enum(["hiring", "pinelabs-leadgen", "export-sourcing"]).optional(),
  lanes: z.array(ProcessLaneSchema),
  steps: z.array(ProcessStepSchema),
  decisionPoints: z.number(),
  systems: z.array(z.string()),
  estimatedDuration: z.string().optional(),
  confidence: z.number(),
  extractedAt: z.string(),
  imageUrl: z.string().optional(),
});
