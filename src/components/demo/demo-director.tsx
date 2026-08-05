"use client";

import { Button } from "@/components/ui/button";
import { useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { useRouter } from "next/navigation";

const CHAPTERS = [
  {
    title: "Process brief",
    description: "Describe the process in detail or load a flagship example",
    route: "/",
  },
  {
    title: "Process flow",
    description: "Swim lanes, workflows, and decision gates from your brief",
    route: "/process",
  },
  {
    title: "BRD generation",
    description: "AI drafts a detailed business requirements document",
    route: "/brd",
  },
  {
    title: "Refine via chat",
    description: "Edit sections by talking to the BRD Architect",
    route: "/brd",
  },
  {
    title: "Automation blueprint",
    description: "Digital workers, workflow graph, and screen map",
    route: "/blueprint",
  },
  {
    title: "Explore details",
    description: "Expand any agent or screen for the full specification",
    route: "/blueprint",
  },
  {
    title: "Live application",
    description: "Generated app with working navigation and data",
    route: "/preview",
  },
  {
    title: "Generated code",
    description: "Exportable TSX you can take further",
    route: "/preview",
  },
];

export function DemoDirector() {
  const router = useRouter();
  const { demoActive, demoChapter, setDemoActive, setDemoChapter } = useForgeStore();

  if (!demoActive) {
    return (
      <div className="fixed bottom-5 right-5 z-50">
        <Button
          variant="gradient"
          size="sm"
          onClick={() => setDemoActive(true)}
          className="rounded-full shadow-lg shadow-primary/25"
        >
          <Play className="h-3.5 w-3.5" />
          Demo tour
        </Button>
      </div>
    );
  }

  const chapter = CHAPTERS[demoChapter];

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border/70 bg-white/90 backdrop-blur-xl">
      <div className="page-shell flex items-center gap-4 py-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
              {demoChapter + 1}/{CHAPTERS.length}
            </span>
            <span className="truncate text-sm font-semibold">{chapter.title}</span>
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {chapter.description}
          </p>
        </div>

        <div className="hidden items-center gap-1 sm:flex">
          {CHAPTERS.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 rounded-full transition-all",
                i === demoChapter
                  ? "w-5 bg-primary"
                  : i < demoChapter
                    ? "w-1.5 bg-primary/40"
                    : "w-1.5 bg-border",
              )}
            />
          ))}
        </div>

        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={() => {
              const prev = Math.max(demoChapter - 1, 0);
              setDemoChapter(prev);
              router.push(CHAPTERS[prev].route);
            }}
            disabled={demoChapter === 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={() => {
              const next = Math.min(demoChapter + 1, CHAPTERS.length - 1);
              setDemoChapter(next);
              router.push(CHAPTERS[next].route);
            }}
            disabled={demoChapter === CHAPTERS.length - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={() => setDemoActive(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
