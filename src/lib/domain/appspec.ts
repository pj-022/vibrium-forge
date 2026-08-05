import { z } from "zod";

export type BlockType =
  | "kpiRow"
  | "dataTable"
  | "kanban"
  | "timeline"
  | "agentGrid"
  | "workflowCanvas"
  | "chart"
  | "approvalQueue"
  | "copilotChat"
  | "detailPanel"
  | "statCards"
  | "activityFeed";

export interface KpiItem {
  label: string;
  value: string | number;
  change?: string;
  trend?: "up" | "down" | "neutral";
}

export interface TableColumn {
  key: string;
  label: string;
}

export interface TableRow {
  id: string;
  [key: string]: string | number;
}

export interface KanbanColumn {
  id: string;
  title: string;
  items: { id: string; title: string; subtitle?: string; badge?: string }[];
}

export interface ChartSeries {
  name: string;
  data: { label: string; value: number }[];
}

export interface AppBlock {
  id: string;
  type: BlockType;
  title?: string;
  config: Record<string, unknown>;
}

export interface AppPage {
  id: string;
  name: string;
  route: string;
  icon?: string;
  blocks: AppBlock[];
}

export interface AppSpec {
  id: string;
  blueprintId: string;
  name: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  pages: AppPage[];
  seedData: Record<string, unknown>;
  generatedAt: string;
}

export const AppBlockSchema = z.object({
  id: z.string(),
  type: z.enum([
    "kpiRow",
    "dataTable",
    "kanban",
    "timeline",
    "agentGrid",
    "workflowCanvas",
    "chart",
    "approvalQueue",
    "copilotChat",
    "detailPanel",
    "statCards",
    "activityFeed",
  ]),
  title: z.string().optional(),
  config: z.record(z.string(), z.unknown()),
});

export const AppPageSchema = z.object({
  id: z.string(),
  name: z.string(),
  route: z.string(),
  icon: z.string().optional(),
  blocks: z.array(AppBlockSchema),
});

export const AppSpecSchema = z.object({
  id: z.string(),
  blueprintId: z.string(),
  name: z.string(),
  tagline: z.string(),
  primaryColor: z.string(),
  accentColor: z.string(),
  pages: z.array(AppPageSchema),
  seedData: z.record(z.string(), z.unknown()),
  generatedAt: z.string(),
});
