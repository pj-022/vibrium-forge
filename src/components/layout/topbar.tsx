"use client";

import { Button } from "@/components/ui/button";
import type { PipelineStage } from "@/lib/domain";
import { useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  Check,
  FileText,
  LayoutDashboard,
  Map,
  MessageSquareText,
  Monitor,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const STAGES: {
  id: PipelineStage;
  label: string;
  short: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: "prompt", label: "Prompt", short: "1", href: "/", icon: MessageSquareText },
  { id: "process", label: "Process", short: "2", href: "/process", icon: Map },
  { id: "brd", label: "BRD", short: "3", href: "/brd", icon: FileText },
  { id: "blueprint", label: "Blueprint", short: "4", href: "/blueprint", icon: LayoutDashboard },
  { id: "preview", label: "App", short: "5", href: "/preview", icon: Monitor },
];

export function Topbar() {
  const pathname = usePathname();
  const router = useRouter();
  const project = useForgeStore((s) => s.project);
  const syncTime = useForgeStore((s) => s.syncTime);
  const resetDemo = useForgeStore((s) => s.resetDemo);

  const completed = new Set<PipelineStage>();
  if (project?.prompt || project?.processMap) completed.add("prompt");
  if (project?.processMap) completed.add("process");
  if (project?.brd) completed.add("brd");
  if (project?.blueprint) completed.add("blueprint");
  if (project?.appSpec) completed.add("preview");

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-white/80 backdrop-blur-xl">
      <div className="page-shell">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-8">
            <Link href="/" className="flex shrink-0 items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent-brand shadow-md shadow-primary/20">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div className="leading-tight">
                <p className="font-display text-[15px] font-bold tracking-tight">Vibrium Forge</p>
                <p className="text-[11px] text-muted-foreground">Brief → Process → App</p>
              </div>
            </Link>

            {project && (
              <nav className="hidden items-center gap-1 md:flex">
                {STAGES.map((stage, i) => {
                  const Icon = stage.icon;
                  const isDone = completed.has(stage.id);
                  const isCurrent =
                    pathname === stage.href ||
                    (stage.id === "prompt" && pathname === "/");
                  const unlocked =
                    stage.id === "prompt" ||
                    isDone ||
                    isCurrent ||
                    (i > 0 && completed.has(STAGES[i - 1].id));

                  return (
                    <div key={stage.id} className="flex items-center">
                      {i > 0 && (
                        <div
                          className={cn(
                            "mx-1 h-px w-4 lg:w-6",
                            isDone || isCurrent ? "bg-primary/40" : "bg-border",
                          )}
                        />
                      )}
                      <Link
                        href={unlocked ? stage.href : "#"}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-sm font-medium transition-all lg:gap-2 lg:px-3",
                          isCurrent && "bg-primary text-white shadow-sm shadow-primary/25",
                          !isCurrent && isDone && "bg-primary/8 text-primary hover:bg-primary/12",
                          !isCurrent && !isDone && unlocked && "text-muted-foreground hover:bg-muted hover:text-foreground",
                          !unlocked && "pointer-events-none opacity-35",
                        )}
                      >
                        {isDone && !isCurrent ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Icon className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden lg:inline">{stage.label}</span>
                        <span className="lg:hidden">{stage.short}</span>
                      </Link>
                    </div>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {project && (
              <div className="hidden rounded-full border border-border bg-muted/40 px-3 py-1 text-xs text-muted-foreground sm:block">
                <span className="font-medium text-foreground">{project.name}</span>
                <span className="mx-1.5 text-border">·</span>
                Synced {syncTime}
              </div>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetDemo();
                router.push("/");
              }}
              className="rounded-full border-border/80 bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
