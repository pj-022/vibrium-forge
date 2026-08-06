"use client";

import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { Button } from "@/components/ui/button";
import { consumeAgent } from "@/lib/agents/runtime";
import type { ExampleId, ProcessMap } from "@/lib/domain/process-map";
import { EXAMPLE_CARDS } from "@/lib/seed";
import { createProject, useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Building2,
  ExternalLink,
  Globe,
  Loader2,
  Sparkles,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

const ICONS: Record<string, React.ElementType> = {
  hiring: Users,
  "pinelabs-leadgen": Building2,
  "export-sourcing": Globe,
};

export function PromptPage() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [selectedExample, setSelectedExample] = useState<ExampleId | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const {
    project,
    isRunning,
    setProject,
    updatePrompt,
    updateProcessMap,
    addLog,
    clearLogs,
    setRunning,
    setStage,
  } = useForgeStore();

  useEffect(() => {
    if (!hydrated && project?.prompt) {
      setText(project.prompt);
      setHydrated(true);
    } else if (!hydrated) {
      setHydrated(true);
    }
  }, [project?.prompt, hydrated]);

  const generateFromPrompt = useCallback(
    async (promptText: string, exampleId?: ExampleId) => {
      const trimmed = promptText.trim();
      if (!trimmed && !exampleId) {
        toast.error("Describe your process first");
        return;
      }

      clearLogs();
      setRunning(true);

      const card = exampleId
        ? EXAMPLE_CARDS.find((e) => e.id === exampleId)
        : undefined;
      const name = card?.label || "Custom Process";
      const brief = trimmed || card?.samplePrompt || "";

      if (!project) {
        setProject(createProject(name, brief));
      } else {
        updatePrompt(brief);
      }

      try {
        const result = await consumeAgent(
          {
            stage: "prompt",
            exampleId,
            promptText: brief,
          },
          (event) => {
            if (event.type === "log") {
              addLog({
                agent: event.agent,
                message: event.message,
                level: event.level ?? "info",
              });
            }
          },
        );

        if (result && typeof result === "object" && "title" in result) {
          const pm = result as ProcessMap;
          updateProcessMap(pm);
          setStage("process");
          toast.success("Process flow generated");
          router.push("/process");
        }
      } catch {
        toast.error("Failed to generate process flow");
      } finally {
        setRunning(false);
      }
    },
    [
      project,
      clearLogs,
      setRunning,
      setProject,
      updatePrompt,
      addLog,
      updateProcessMap,
      setStage,
      router,
    ],
  );

  const loadExample = (id: ExampleId) => {
    const card = EXAMPLE_CARDS.find((e) => e.id === id)!;
    setSelectedExample(id);
    setText(card.samplePrompt);
  };

  return (
    <div className="page-shell py-8 lg:py-10">
      <div className="mb-8 max-w-3xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-primary">
          Step 1 · Process brief
        </p>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          Describe the process you want to transform with{" "}
          <span className="text-gradient">Agentic AI</span>
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          Tell us who does what, which systems you use, where decisions happen, and what
          success looks like. We&apos;ll design AI agent workflows — process flow, BRD,
          blueprint, and a live app.
        </p>
      </div>

      <div className="workspace-grid">
        <div className="space-y-6">
          <div className="surface-card overflow-hidden">
            <div className="border-b border-border/70 bg-gradient-to-r from-primary/[0.04] to-accent-brand/[0.04] px-5 py-3">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-primary" />
                Client process brief
              </p>
            </div>
            <div className="p-5">
              <textarea
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setSelectedExample(null);
                }}
                rows={12}
                placeholder={`Example:\nWe sell B2B payments products. Sales ops imports leads from Lusha, qualifies against ICP, drafts emails for human review, sends outreach, follows up on WhatsApp and AI voice, then pushes interested accounts to CRM…`}
                className="w-full resize-y rounded-2xl border border-border/80 bg-muted/20 px-4 py-3 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/50 focus:border-primary/30 focus:bg-white focus:ring-2 focus:ring-primary/10"
              />
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {text.trim().length > 0
                    ? `${text.trim().split(/\s+/).length} words`
                    : "Paste or write your process in plain language"}
                </p>
                <Button
                  variant="gradient"
                  disabled={isRunning || (!text.trim() && !selectedExample)}
                  onClick={() =>
                    generateFromPrompt(text, selectedExample || undefined)
                  }
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Generating process flow…
                    </>
                  ) : (
                    <>
                      Generate process flow
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm font-medium text-muted-foreground">
              Or start from a flagship example
            </p>
            <div className="grid gap-4 sm:grid-cols-3">
              {EXAMPLE_CARDS.map((card) => {
                const Icon = ICONS[card.id] || Building2;
                const active = selectedExample === card.id;
                return (
                  <div
                    key={card.id}
                    className={cn(
                      "surface-card flex flex-col overflow-hidden transition-all",
                      active && "ring-2 ring-primary/30 border-primary/30",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => loadExample(card.id)}
                      disabled={isRunning}
                      className="flex flex-1 flex-col items-start gap-3 p-4 text-left disabled:opacity-50"
                    >
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/8">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold">{card.label}</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {card.description}
                        </p>
                        <p className="mt-2 text-[10px] font-medium uppercase tracking-wide text-primary/70">
                          {card.industry}
                        </p>
                      </div>
                      <span className="mt-auto text-xs font-semibold text-primary">
                        {active ? "Brief loaded ↓" : "Load sample brief"}
                      </span>
                    </button>
                    <div className="flex border-t border-border/70">
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => generateFromPrompt(card.samplePrompt, card.id)}
                        className="flex flex-1 items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-primary transition-colors hover:bg-primary/5 disabled:opacity-50"
                      >
                        Run example
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <a
                        href={card.liveUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex flex-1 items-center justify-center gap-1.5 border-l border-border/70 px-3 py-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/40 hover:text-primary"
                      >
                        <ExternalLink className="h-3 w-3" />
                        Live demo
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <AgentChatPanel stage="prompt" />
      </div>
    </div>
  );
}
