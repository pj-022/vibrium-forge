import { z } from "zod";

export type BRDSectionType =
  | "executive_summary"
  | "problem_statement"
  | "objectives"
  | "scope"
  | "stakeholders"
  | "process_overview"
  | "functional_requirements"
  | "non_functional_requirements"
  | "integrations"
  | "data_model"
  | "success_metrics"
  | "assumptions"
  | "phasing"
  | "risks";

export interface BRDCitation {
  stepId: string;
  stepLabel: string;
  relevance: string;
}

export interface BRDSection {
  id: string;
  type: BRDSectionType;
  title: string;
  content: string;
  bullets?: string[];
  confidence: number;
  citations: BRDCitation[];
  lastUpdated: string;
}

export interface BRDDocument {
  id: string;
  processMapId: string;
  title: string;
  version: number;
  status: "draft" | "review" | "approved";
  sections: BRDSection[];
  generatedAt: string;
  updatedAt: string;
}

export const BRDCitationSchema = z.object({
  stepId: z.string(),
  stepLabel: z.string(),
  relevance: z.string(),
});

export const BRDSectionSchema = z.object({
  id: z.string(),
  type: z.enum([
    "executive_summary",
    "problem_statement",
    "objectives",
    "scope",
    "stakeholders",
    "process_overview",
    "functional_requirements",
    "non_functional_requirements",
    "integrations",
    "data_model",
    "success_metrics",
    "assumptions",
    "phasing",
    "risks",
  ]),
  title: z.string(),
  content: z.string(),
  bullets: z.array(z.string()).optional(),
  confidence: z.number(),
  citations: z.array(BRDCitationSchema),
  lastUpdated: z.string(),
});

export const BRDDocumentSchema = z.object({
  id: z.string(),
  processMapId: z.string(),
  title: z.string(),
  version: z.number(),
  status: z.enum(["draft", "review", "approved"]),
  sections: z.array(BRDSectionSchema),
  generatedAt: z.string(),
  updatedAt: z.string(),
});
