"use client";

import { cn } from "@/lib/utils";
import type { AgentLogEntry } from "@/lib/store";
import { Bot, CheckCircle2, Info, Loader2, AlertTriangle } from "lucide-react";

interface AgentConsoleProps {
  logs: AgentLogEntry[];
  isRunning: boolean;
  title?: string;
  className?: string;
}

export function AgentConsole({ logs, isRunning, title = "Agent Activity", className }: AgentConsoleProps) {
  return (
    <div className={cn("flex flex-col rounded-xl border border-border bg-card", className)}>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Bot className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">{title}</span>
        {isRunning && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary ml-auto" />}
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-2 max-h-[320px] min-h-[160px]">
        {logs.length === 0 && !isRunning && (
          <p className="text-xs text-muted-foreground text-center py-8">
            Agents will appear here when processing…
          </p>
        )}
        {logs.map((log) => (
          <div key={log.id} className="flex gap-2 text-xs fade-in">
            <span className="text-muted-foreground shrink-0 font-mono">{log.timestamp}</span>
            {log.level === "success" ? (
              <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
            ) : log.level === "warning" ? (
              <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
            ) : (
              <Info className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-medium text-foreground">{log.agent}</span>
              <span className="text-muted-foreground"> — {log.message}</span>
            </div>
          </div>
        ))}
        {isRunning && logs.length > 0 && (
          <div className="flex gap-2 text-xs">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-primary shrink-0" />
            <span className="text-muted-foreground">Processing…</span>
          </div>
        )}
      </div>
    </div>
  );
}
