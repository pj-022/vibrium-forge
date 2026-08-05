"use client";

import type { AppBlock, AppPage, AppSpec } from "@/lib/domain/appspec";
import { cn } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Bot, CheckCircle2, Clock, TrendingDown, TrendingUp } from "lucide-react";

interface KpiItem {
  label: string;
  value: string | number;
  change?: string;
  trend?: "up" | "down" | "neutral";
}

function KpiRowBlock({ config }: { config: Record<string, unknown> }) {
  const items = (config.items as KpiItem[]) || [];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">{item.label}</p>
          <p className="text-2xl font-bold mt-1 tabular-nums">{item.value}</p>
          {item.change && (
            <p className={cn(
              "text-xs mt-1 flex items-center gap-1",
              item.trend === "up" && "text-success",
              item.trend === "down" && "text-success",
              item.trend === "neutral" && "text-muted-foreground",
            )}>
              {item.trend === "up" && <TrendingUp className="h-3 w-3" />}
              {item.trend === "down" && <TrendingDown className="h-3 w-3" />}
              {item.change}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

function DataTableBlock({ config }: { config: Record<string, unknown> }) {
  const columns = (config.columns as { key: string; label: string }[]) || [];
  const rows = (config.rows as Record<string, string | number>[]) || [];
  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            {columns.map((col) => (
              <th key={col.key} className="px-4 py-2.5 text-left text-xs font-medium text-muted-foreground">{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={String(row.id || i)} className="border-b border-border last:border-0 hover:bg-muted/30">
              {columns.map((col) => (
                <td key={col.key} className="px-4 py-2.5 text-xs">{row[col.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function KanbanBlock({ config }: { config: Record<string, unknown> }) {
  const columns = (config.columns as { id: string; title: string; items: { id: string; title: string; subtitle?: string; badge?: string }[] }[]) || [];
  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {columns.map((col) => (
        <div key={col.id} className="min-w-[220px] flex-1 rounded-xl bg-muted/30 p-3">
          <p className="text-xs font-medium mb-3">{col.title} <span className="text-muted-foreground">({col.items.length})</span></p>
          <div className="space-y-2">
            {col.items.map((item) => (
              <div key={item.id} className="rounded-lg border border-border bg-card p-3 shadow-sm">
                <p className="text-xs font-medium">{item.title}</p>
                {item.subtitle && <p className="text-[10px] text-muted-foreground mt-0.5">{item.subtitle}</p>}
                {item.badge && (
                  <span className="mt-2 inline-block rounded bg-primary/10 px-1.5 py-0.5 text-[10px] text-primary">{item.badge}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function AgentGridBlock({ config }: { config: Record<string, unknown> }) {
  const agents = (config.agents as { name: string; status: string; tasks: number }[]) || [];
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {agents.map((a) => (
        <div key={a.name} className="flex items-center gap-3 rounded-lg border border-border p-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
            <Bot className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium truncate">{a.name}</p>
            <p className="text-[10px] text-muted-foreground">{a.tasks} tasks · {a.status}</p>
          </div>
          <div className={cn("h-2 w-2 rounded-full", a.status === "active" ? "bg-success" : "bg-muted-foreground")} />
        </div>
      ))}
    </div>
  );
}

function ActivityFeedBlock({ config }: { config: Record<string, unknown> }) {
  const items = (config.items as { time: string; agent: string; message: string; channel: string }[]) || [];
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-3 text-xs border-b border-border pb-2 last:border-0">
          <span className="text-muted-foreground shrink-0 font-mono">{item.time}</span>
          <div>
            <span className="font-medium">{item.agent}</span>
            <span className="text-muted-foreground"> — {item.message}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ChartBlock({ config }: { config: Record<string, unknown> }) {
  const series = (config.series as { name: string; data: { label: string; value: number }[] }[]) || [];
  const data = series[0]?.data || [];
  return (
    <div className="h-[200px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="label" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip />
          <Bar dataKey="value" fill="#2B6DF6" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function ApprovalQueueBlock({ config }: { config: Record<string, unknown> }) {
  const items = (config.items as { id: string; title: string; subtitle?: string; status: string; sla?: string }[]) || [];
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-3 rounded-lg border border-border p-3">
          <Clock className="h-4 w-4 text-warning shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium">{item.title}</p>
            {item.subtitle && <p className="text-[10px] text-muted-foreground">{item.subtitle}</p>}
          </div>
          {item.sla && <span className="text-[10px] text-warning shrink-0">{item.sla}</span>}
        </div>
      ))}
    </div>
  );
}

function BlockRenderer({ block }: { block: AppBlock }) {
  switch (block.type) {
    case "kpiRow":
      return <KpiRowBlock config={block.config} />;
    case "dataTable":
      return <DataTableBlock config={block.config} />;
    case "kanban":
      return <KanbanBlock config={block.config} />;
    case "agentGrid":
      return <AgentGridBlock config={block.config} />;
    case "activityFeed":
      return <ActivityFeedBlock config={block.config} />;
    case "chart":
      return <ChartBlock config={block.config} />;
    case "approvalQueue":
      return <ApprovalQueueBlock config={block.config} />;
    default:
      return (
        <div className="rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground text-center">
          {block.type} block
        </div>
      );
  }
}

export function AppPageRenderer({ page }: { page: AppPage }) {
  return (
    <div className="space-y-6 fade-in">
      {page.blocks.map((block) => (
        <div key={block.id}>
          {block.title && <h3 className="text-sm font-medium mb-3">{block.title}</h3>}
          <BlockRenderer block={block} />
        </div>
      ))}
    </div>
  );
}

export function generateCodePreview(spec: AppSpec): string {
  const pages = spec.pages
    .map(
      (p) => `  {
    id: "${p.id}",
    name: "${p.name}",
    route: "${p.route}",
    blocks: ${JSON.stringify(p.blocks, null, 6).replace(/\n/g, "\n    ")},
  }`,
    )
    .join(",\n");

  return `// Generated by Vibrium Forge
// App: ${spec.name}

import { AppSpecRenderer } from "@/components/render/registry";

const appSpec = {
  name: "${spec.name}",
  tagline: "${spec.tagline}",
  primaryColor: "${spec.primaryColor}",
  accentColor: "${spec.accentColor}",
  pages: [
${pages}
  ],
};

export default function GeneratedApp() {
  return <AppSpecRenderer spec={appSpec} />;
}`;
}

export function BrowserChrome({
  spec,
  activePage,
  onPageChange,
  children,
}: {
  spec: AppSpec;
  activePage: AppPage;
  onPageChange: (page: AppPage) => void;
  children: React.ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)]">
      <div className="flex items-center gap-3 border-b border-border/70 bg-slate-50 px-4 py-2.5">
        <div className="flex gap-1.5">
          <div className="h-3 w-3 rounded-full bg-[#FF5F57]" />
          <div className="h-3 w-3 rounded-full bg-[#FEBC2E]" />
          <div className="h-3 w-3 rounded-full bg-[#28C840]" />
        </div>
        <div className="mx-2 flex-1">
          <div className="rounded-lg border border-border/70 bg-white px-3 py-1.5 text-center font-mono text-xs text-muted-foreground">
            {spec.name.toLowerCase().replace(/\s+/g, "-")}.vibrium.app{activePage.route}
          </div>
        </div>
        <CheckCircle2 className="h-3.5 w-3.5 text-success" />
      </div>
      <div className="flex min-h-[520px]">
        <nav className="w-52 shrink-0 border-r border-border/70 bg-slate-50/80 p-4">
          <div className="mb-5">
            <p className="font-display text-sm font-bold" style={{ color: spec.primaryColor }}>
              {spec.name}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{spec.tagline}</p>
          </div>
          <div className="space-y-0.5">
            {spec.pages.map((page) => (
              <button
                key={page.id}
                onClick={() => onPageChange(page)}
                className={cn(
                  "w-full rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors",
                  activePage.id === page.id
                    ? "bg-white text-primary shadow-sm ring-1 ring-border/60"
                    : "text-muted-foreground hover:bg-white/70 hover:text-foreground",
                )}
              >
                {page.name}
              </button>
            ))}
          </div>
        </nav>
        <div className="flex-1 overflow-auto bg-[#F7F8FA] p-6">{children}</div>
      </div>
    </div>
  );
}
