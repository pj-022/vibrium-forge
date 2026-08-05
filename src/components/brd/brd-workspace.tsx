"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AgentConsole } from "@/components/agents/agent-console";
import { consumeAgent } from "@/lib/agents/runtime";
import type { BRDSection } from "@/lib/domain/brd";
import { useForgeStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Download,
  History,
  MessageSquare,
  Pencil,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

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
    agentLogs,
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [chatInput, setChatInput] = useState("");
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

  const saveEdit = () => {
    if (!brd || !editingId) return;
    const updated = {
      ...brd,
      sections: brd.sections.map((s) =>
        s.id === editingId ? { ...s, content: editText, lastUpdated: new Date().toISOString() } : s,
      ),
      updatedAt: new Date().toISOString(),
      version: brd.version + 1,
    };
    updateBRD(updated);
    setEditingId(null);
    toast.success("Section updated");
  };

  const handleChat = () => {
    if (!chatInput.trim()) return;
    addLog({ agent: "BRD Architect", message: `Instruction received: "${chatInput}"`, level: "info" });
    toast.info("Regenerating section with your instruction…");
    setChatInput("");
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">{brd?.title || "Generating BRD…"}</h1>
          <p className="text-sm text-muted-foreground">
            {brd ? `Version ${brd.version} · ${brd.sections.length} sections` : "AI agents are drafting your business requirements…"}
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

      <div className="grid gap-6 lg:grid-cols-[220px_1fr_280px]">
        <nav className="space-y-1">
          {brd?.sections.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={cn(
                "w-full rounded-lg px-3 py-2 text-left text-sm transition-colors",
                activeSection === section.id
                  ? "bg-primary/10 text-primary font-medium"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              {section.title}
              <span className="block text-[10px] opacity-60">{Math.round(section.confidence * 100)}% confidence</span>
            </button>
          )) || (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-10 rounded-lg bg-muted animate-pulse" />
              ))}
            </div>
          )}
        </nav>

        <div className="min-w-0">
          {currentSection ? (
            <Card className="fade-in">
              <CardHeader className="flex-row items-start justify-between">
                <CardTitle>{currentSection.title}</CardTitle>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" onClick={() => { setEditingId(currentSection.id); setEditText(currentSection.content); }}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => toast.info("Regenerating section…")}>
                    <RefreshCw className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {editingId === currentSection.id ? (
                  <div className="space-y-3">
                    <textarea
                      className="w-full min-h-[200px] rounded-lg border border-border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveEdit}>Save</Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{currentSection.content}</p>
                    {currentSection.bullets && (
                      <ul className="mt-4 space-y-1.5">
                        {currentSection.bullets.map((b, i) => (
                          <li key={i} className="flex gap-2 text-sm">
                            <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
                {currentSection.citations.length > 0 && (
                  <div className="mt-6 rounded-lg bg-muted/50 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Source citations</p>
                    {currentSection.citations.map((c, i) => (
                      <p key={i} className="text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{c.stepLabel}</span> — {c.relevance}
                      </p>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
              {isRunning ? "Generating BRD sections…" : "Select a section"}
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

        <div className="space-y-4">
          <AgentConsole logs={agentLogs} isRunning={isRunning} title="BRD Architect Agent" />
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <MessageSquare className="h-4 w-4" /> Agent Chat
              </CardTitle>
            </CardHeader>
            <CardContent>
              <textarea
                className="w-full rounded-lg border border-border p-2 text-xs min-h-[80px] focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Ask to regenerate a section, add requirements, change tone…"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              <Button size="sm" className="mt-2 w-full" onClick={handleChat}>Send instruction</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
