"use client";

import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { PageHeader } from "@/components/layout/page-header";
import { DetailRow, ExpandableCard } from "@/components/shared/expandable-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { consumeAgent } from "@/lib/agents/runtime";
import type { BRDSection } from "@/lib/domain/brd";
import { useForgeStore } from "@/lib/store";
import { ArrowRight, Download, History, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

function exportMarkdown(sections: BRDSection[], title: string) {
  const md = sections
    .map(
      (s) =>
        `## ${s.title}\n\n${s.content}${
          s.bullets ? "\n\n" + s.bullets.map((b) => `- ${b}`).join("\n") : ""
        }`,
    )
    .join("\n\n---\n\n");
  const blob = new Blob([`# ${title}\n\n${md}`], { type: "text/markdown" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title.replace(/\s+/g, "-").toLowerCase()}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

export function BRDWorkspace() {
  const router = useRouter();
  const {
    project,
    isRunning,
    versions,
    updateBRD,
    addLog,
    clearLogs,
    setRunning,
    setStage,
    pushVersion,
  } = useForgeStore();

  const [activeSection, setActiveSection] = useState("");
  const [showVersions, setShowVersions] = useState(false);

  const brd = project?.brd;

  const generateBRD = useCallback(async () => {
    if (!project?.processMap) return;
    clearLogs();
    setRunning(true);

    try {
      const result = await consumeAgent(
        {
          stage: "brd",
          processMap: project.processMap,
          exampleId: project.processMap.exampleId,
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

      if (result && typeof result === "object" && "sections" in result) {
        const doc = result as import("@/lib/domain/brd").BRDDocument;
        updateBRD(doc);
        pushVersion({ stage: "brd", label: "BRD v1 generated", brd: doc });
        toast.success("BRD generated");
      }
    } finally {
      setRunning(false);
    }
  }, [project, clearLogs, setRunning, addLog, updateBRD, pushVersion]);

  useEffect(() => {
    if (project?.processMap && !brd && !isRunning) generateBRD();
  }, [project?.processMap, brd, isRunning, generateBRD]);

  useEffect(() => {
    if (brd?.sections.length && !activeSection) {
      setActiveSection(brd.sections[0].id);
    }
  }, [brd, activeSection]);

  if (!project?.processMap) {
    return (
      <div className="page-shell py-20 text-center">
        <p className="text-muted-foreground">Generate a process flow first.</p>
        <Button className="mt-4" onClick={() => router.push("/process")}>
          Go to Process
        </Button>
      </div>
    );
  }

  const currentSection = brd?.sections.find((s) => s.id === activeSection);

  return (
    <div className="page-shell py-8">
      <PageHeader
        eyebrow="Step 3 · Business Requirements"
        title={brd?.title || "Generating BRD…"}
        description={
          brd
            ? `Version ${brd.version} · ${brd.sections.length} sections · Refine through conversation with the BRD Architect`
            : "AI agents are drafting your business requirements document…"
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowVersions(!showVersions)}
              className="rounded-full"
            >
              <History className="h-3.5 w-3.5" />
              History
            </Button>
            {brd && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => exportMarkdown(brd.sections, brd.title)}
                className="rounded-full"
              >
                <Download className="h-3.5 w-3.5" />
                Export
              </Button>
            )}
            {brd && (
              <Button
                variant="gradient"
                size="sm"
                onClick={() => {
                  setStage("blueprint");
                  router.push("/blueprint");
                }}
              >
                Continue to Blueprint
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </>
        }
      />

      <div className="workspace-grid">
        <div className="min-w-0 space-y-3">
          {brd?.sections.map((section, index) => (
            <ExpandableCard
              key={section.id}
              title={`${String(index + 1).padStart(2, "0")}. ${section.title}`}
              subtitle={`${Math.round(section.confidence * 100)}% confidence`}
              badge={section.type.replace(/_/g, " ")}
              defaultOpen={section.id === activeSection || index === 0}
              onClick={() => setActiveSection(section.id)}
            >
              <p className="mb-4 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                {section.content}
              </p>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="mb-4 space-y-2.5">
                  {section.bullets.map((b, i) => (
                    <li key={i} className="flex gap-2.5 text-sm leading-relaxed">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
              {section.citations.length > 0 && (
                <div className="mb-3 rounded-xl bg-white/80 p-3 ring-1 ring-border/60">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Process map citations
                  </p>
                  {section.citations.map((c, i) => (
                    <DetailRow key={i} label={c.stepLabel} value={c.relevance} />
                  ))}
                </div>
              )}
              <DetailRow label="Section type" value={section.type.replace(/_/g, " ")} />
              <DetailRow
                label="Confidence"
                value={`${Math.round(section.confidence * 100)}%`}
              />
            </ExpandableCard>
          )) || (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-2xl bg-muted" />
              ))}
            </div>
          )}

          {showVersions && versions.length > 0 && (
            <Card className="surface-card mt-4">
              <CardHeader>
                <CardTitle className="text-sm">Version history</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {versions
                  .filter((v) => v.stage === "brd")
                  .map((v) => (
                    <div key={v.id} className="text-xs text-muted-foreground">
                      {v.label} — {new Date(v.timestamp).toLocaleString()}
                    </div>
                  ))}
              </CardContent>
            </Card>
          )}
        </div>

        <AgentChatPanel
          stage="brd"
          context={{ sectionTitle: currentSection?.title }}
        />
      </div>
    </div>
  );
}
