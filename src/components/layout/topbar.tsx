"use client";

import { Button } from "@/components/ui/button";
import { PipelineStepper } from "@/components/layout/pipeline-stepper";
import type { PipelineStage } from "@/lib/domain";
import { useForgeStore } from "@/lib/store";
import { RotateCcw, Sparkles } from "lucide-react";
import Link from "next/link";

export function Topbar() {
  const project = useForgeStore((s) => s.project);
  const syncTime = useForgeStore((s) => s.syncTime);
  const resetDemo = useForgeStore((s) => s.resetDemo);

  const completedStages: PipelineStage[] = [];
  if (project?.processMap) completedStages.push("intake");
  if (project?.brd) completedStages.push("brd");
  if (project?.blueprint) completedStages.push("blueprint");
  if (project?.appSpec) completedStages.push("preview");

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between px-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent-brand">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <span className="font-display text-sm font-bold tracking-tight">Vibrium Forge</span>
              {project && (
                <p className="text-[10px] text-muted-foreground leading-none mt-0.5 truncate max-w-[200px]">
                  {project.name}
                </p>
              )}
            </div>
          </Link>
          {project && (
            <PipelineStepper
              currentStage={project.stage}
              completedStages={completedStages}
            />
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground hidden sm:block">
            Synced {syncTime}
          </span>
          <Button variant="ghost" size="sm" onClick={resetDemo} title="Reset demo">
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
