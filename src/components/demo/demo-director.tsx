"use client";

import { Button } from "@/components/ui/button";
import { useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { useRouter } from "next/navigation";

const CHAPTERS = [
  { title: "Welcome", description: "Upload a process map or pick an example", route: "/", spotlight: "" },
  { title: "Process Analysis", description: "Watch the Process Analyst agent extract your workflow", route: "/", spotlight: ".glass-card" },
  { title: "BRD Generation", description: "AI generates a detailed Business Requirements Document", route: "/brd", spotlight: "" },
  { title: "Edit & Refine", description: "Edit sections, regenerate with instructions, export", route: "/brd", spotlight: "" },
  { title: "Automation Blueprint", description: "Digital workers, workflow graph, and screen map", route: "/blueprint", spotlight: "" },
  { title: "Workflow Canvas", description: "Interactive Vibrium Flow workflow visualization", route: "/blueprint", spotlight: "" },
  { title: "Live Application", description: "Generated app with working navigation and data", route: "/preview", spotlight: "" },
  { title: "Generated Code", description: "Exportable TSX you can deploy anywhere", route: "/preview", spotlight: "" },
];

export function DemoDirector() {
  const router = useRouter();
  const { demoActive, demoChapter, setDemoActive, setDemoChapter } = useForgeStore();

  if (!demoActive) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          variant="gradient"
          size="sm"
          onClick={() => setDemoActive(true)}
          className="shadow-lg"
        >
          <Play className="h-3.5 w-3.5" />
          Start Demo Tour
        </Button>
      </div>
    );
  }

  const chapter = CHAPTERS[demoChapter];

  const next = () => {
    const nextIdx = Math.min(demoChapter + 1, CHAPTERS.length - 1);
    setDemoChapter(nextIdx);
    router.push(CHAPTERS[nextIdx].route);
  };

  const prev = () => {
    const prevIdx = Math.max(demoChapter - 1, 0);
    setDemoChapter(prevIdx);
    router.push(CHAPTERS[prevIdx].route);
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-50 border-t border-border bg-card/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-primary">
              Chapter {demoChapter + 1}/{CHAPTERS.length}
            </span>
            <span className="text-sm font-medium truncate">{chapter.title}</span>
          </div>
          <p className="text-xs text-muted-foreground truncate">{chapter.description}</p>
        </div>
        <div className="flex items-center gap-1">
          {CHAPTERS.map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 w-1.5 rounded-full transition-colors",
                i === demoChapter ? "bg-primary w-4" : i < demoChapter ? "bg-primary/50" : "bg-border",
              )}
            />
          ))}
        </div>
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" onClick={prev} disabled={demoChapter === 0}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={next} disabled={demoChapter === CHAPTERS.length - 1}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setDemoActive(false)}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
