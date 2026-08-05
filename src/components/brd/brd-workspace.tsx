"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { consumeAgent } from "@/lib/agents/runtime";
import type { BRDSection } from "@/lib/domain/brd";
import { useForgeStore } from "@/lib/store";
import {
  ArrowRight,
  Download,
  History,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ExpandableCard, DetailRow, TagList } from "@/components/shared/expandable-card";

function exportMarkdown(sections: BRDSection[], title: string) {
  const md = sections
    .map((s) => `## ${s.title}\n\n${s.content}${s.bullets ? "\n\n" + s.bullets.map((b) => `- ${b}`).join("\n") : ""}`)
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

  const [activeSection, setActiveSection] = useState<string>("");
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());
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
          if (event.type === "log") addLog({ agent: event.agent, message: event.message, level: event.level ?? "info" });
        },
      );

      if (result && typeof result === "object" && "sections" in result) {
        updateBRD(result as import("@/lib/domain/brd").BRDDocument);
        pushVersion({ stage: "brd", label: "BRD v1 generated", brd: result as import("@/lib/domain/brd").BRDDocument });
        toast.success("BRD generated");
      }
    } finally {
      setRunning(false);
    }
  }, [project, clearLogs, setRunning, addLog, updateBRD, pushVersion]);

  useEffect(() => {
    if (project?.processMap && !brd && !isRunning) {
      generateBRD();
    }
  }, [project?.processMap, brd, isRunning, generateBRD]);

  useEffect(() => {
    if (brd?.sections.length && !activeSection) {
      setActiveSection(brd.sections[0].id);
      setExpandedSections(new Set([brd.sections[0].id]));
    }
  }, [brd, activeSection]);

  if (!project?.processMap) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-muted-foreground">Upload a process map first.</p>
        <Button className="mt-4" onClick={() => router.push("/")}>Go to Intake</Button>
      </div>
    );
  }

  const currentSection = brd?.sections.find((s) => s.id === activeSection);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">{brd?.title || "Generating BRD…"}</h1>
          <p className="text-sm text-muted-foreground">
            {brd ? `Version ${brd.version} · ${brd.sections.length} sections · Edit via agent chat` : "AI agents are drafting your business requirements…"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowVersions(!showVersions)}>
            <History className="h-3.5 w-3.5" /> History
          </Button>
          {brd && (
            <Button variant="outline" size="sm" onClick={() => exportMarkdown(brd.sections, brd.title)}>
              <Download className="h-3.5 w-3.5" /> Export MD
            </Button>
          )}
          {brd && (
            <Button variant="gradient" size="sm" onClick={() => { setStage("blueprint"); router.push("/blueprint"); }}>
              Continue to Blueprint <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-3">
          <p className="text-xs text-muted-foreground">Click any section to expand — or ask the BRD Architect to change it</p>

          {brd?.sections.map((section) => (
            <ExpandableCard
              key={section.id}
              title={section.title}
              subtitle={`${Math.round(section.confidence * 100)}% confidence · Updated ${new Date(section.lastUpdated).toLocaleDateString()}`}
              badge={section.type.replace(/_/g, " ")}
              defaultOpen={expandedSections.has(section.id) || section.id === activeSection}
              onClick={() => setActiveSection(section.id)}
            >
              <p className="text-sm leading-relaxed whitespace-pre-wrap mb-3">{section.content}</p>
              {section.bullets && section.bullets.length > 0 && (
                <ul className="space-y-2 mb-3">
                  {section.bullets.map((b, i) => (
                    <li key={i} className="flex gap-2 text-sm">
                      <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                      {b}
                    </li>
                  ))}
                </ul>
              )}
              {section.citations.length > 0 && (
                <div className="rounded-lg bg-muted/40 p-3 mt-2">
                  <p className="text-[10px] font-medium text-muted-foreground mb-2">Process map citations</p>
                  {section.citations.map((c, i) => (
                    <DetailRow
                      key={i}
                      label={c.stepLabel}
                      value={c.relevance}
                    />
                  ))}
                </div>
              )}
              <DetailRow label="Section type" value={section.type.replace(/_/g, " ")} />
              <DetailRow label="Confidence" value={`${Math.round(section.confidence * 100)}%`} />
            </ExpandableCard>
          )) || (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          )}

          {showVersions && versions.length > 0 && (
            <Card className="mt-4">
              <CardHeader><CardTitle className="text-sm">Version History</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {versions.filter((v) => v.stage === "brd").map((v) => (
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
          className="sticky top-20 h-[calc(100vh-6rem)]"
          context={{ sectionTitle: currentSection?.title }}
        />
      </div>
    </div>
  );
}
