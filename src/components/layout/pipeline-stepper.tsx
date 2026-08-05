"use client";

import { cn } from "@/lib/utils";
import type { PipelineStage } from "@/lib/domain";
import {
  CheckCircle2,
  Circle,
  FileText,
  LayoutDashboard,
  Map,
  Monitor,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const STAGES: { id: PipelineStage; label: string; href: string; icon: React.ElementType }[] = [
  { id: "intake", label: "Process Map", href: "/", icon: Map },
  { id: "brd", label: "BRD", href: "/brd", icon: FileText },
  { id: "blueprint", label: "Blueprint", href: "/blueprint", icon: LayoutDashboard },
  { id: "preview", label: "Live App", href: "/preview", icon: Monitor },
];

interface StepperProps {
  currentStage: PipelineStage;
  completedStages: PipelineStage[];
}

export function PipelineStepper({ currentStage, completedStages }: StepperProps) {
  const pathname = usePathname();

  return (
    <nav className="flex items-center gap-1">
      {STAGES.map((stage, i) => {
        const Icon = stage.icon;
        const isCompleted = completedStages.includes(stage.id);
        const isCurrent = currentStage === stage.id || pathname === stage.href;
        const isAccessible = isCompleted || isCurrent || completedStages.length >= i;

        return (
          <div key={stage.id} className="flex items-center">
            {i > 0 && (
              <div
                className={cn(
                  "mx-2 h-px w-8",
                  isCompleted ? "bg-primary" : "bg-border",
                )}
              />
            )}
            <Link
              href={isAccessible ? stage.href : "#"}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                isCurrent && "bg-primary/10 text-primary",
                isCompleted && !isCurrent && "text-primary/70",
                !isAccessible && "pointer-events-none opacity-40 text-muted-foreground",
                isAccessible && !isCurrent && !isCompleted && "text-muted-foreground hover:text-foreground",
              )}
            >
              {isCompleted ? (
                <CheckCircle2 className="h-4 w-4 text-primary" />
              ) : (
                <Icon className="h-4 w-4" />
              )}
              {stage.label}
            </Link>
          </div>
        );
      })}
    </nav>
  );
}

export function StageIndicator({ stage }: { stage: PipelineStage }) {
  const idx = STAGES.findIndex((s) => s.id === stage);
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
      {STAGES.map((s, i) => (
        <Circle
          key={s.id}
          className={cn(
            "h-2 w-2 fill-current",
            i <= idx ? "text-primary" : "text-border",
          )}
        />
      ))}
      <span className="ml-1">Step {idx + 1} of 4</span>
    </div>
  );
}
