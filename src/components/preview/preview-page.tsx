"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import {
  AppPageRenderer,
  BrowserChrome,
  generateCodePreview,
} from "@/components/render/registry";
import { consumeAgent } from "@/lib/agents/runtime";
import type { AppPage } from "@/lib/domain/appspec";
import { useForgeStore } from "@/lib/store";
import { Code2, ExternalLink, Layout, Monitor } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { ExpandableCard, DetailRow, TagList } from "@/components/shared/expandable-card";

export function PreviewPage() {
  const router = useRouter();
  const {
    project,
    isRunning,
    updateAppSpec,
    addLog,
    clearLogs,
    setRunning,
    pushVersion,
  } = useForgeStore();

  const [activePage, setActivePage] = useState<AppPage | null>(null);
  const [showCode, setShowCode] = useState(false);

  const appSpec = project?.appSpec;

  const generateApp = useCallback(async () => {
    if (!project?.blueprint || !project.brd) return;
    clearLogs();
    setRunning(true);

    try {
      const result = await consumeAgent(
        {
          stage: "appspec",
          processMap: project.processMap,
          brd: project.brd,
          blueprint: project.blueprint,
          exampleId: project.processMap?.exampleId,
        },
        (event) => {
          if (event.type === "log") addLog({ agent: event.agent, message: event.message, level: event.level ?? "info" });
        },
      );

      if (result && typeof result === "object" && "pages" in result) {
        const spec = result as import("@/lib/domain/appspec").AppSpec;
        updateAppSpec(spec);
        setActivePage(spec.pages[0]);
        pushVersion({ stage: "preview", label: "App generated", appSpec: spec });
        toast.success("Live application generated");
      }
    } finally {
      setRunning(false);
    }
  }, [project, clearLogs, setRunning, addLog, updateAppSpec, pushVersion]);

  useEffect(() => {
    if (project?.blueprint && !appSpec && !isRunning) {
      generateApp();
    }
  }, [project?.blueprint, appSpec, isRunning, generateApp]);

  useEffect(() => {
    if (appSpec?.pages.length && !activePage) {
      setActivePage(appSpec.pages[0]);
    }
  }, [appSpec, activePage]);

  if (!project?.blueprint) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <p className="text-muted-foreground">Complete the blueprint first.</p>
        <Button className="mt-4" onClick={() => router.push("/blueprint")}>Go to Blueprint</Button>
      </div>
    );
  }

  const codePreview = appSpec ? generateCodePreview(appSpec) : "";
  const totalBlocks = appSpec?.pages.reduce((n, p) => n + p.blocks.length, 0) ?? 0;

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">
            {appSpec ? appSpec.name : "Generating Application…"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {appSpec
              ? `${appSpec.pages.length} pages · ${totalBlocks} components · Tell the UI Generator what to change`
              : "Building your application from the automation blueprint…"}
          </p>
        </div>
        <div className="flex gap-2">
          {appSpec && (
            <Button variant="outline" size="sm" onClick={() => setShowCode(!showCode)}>
              <Code2 className="h-3.5 w-3.5" />
              {showCode ? "Hide Code" : "View Code"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-4">
          <Tabs defaultValue="preview">
            <TabsList>
              <TabsTrigger value="preview">Live Preview</TabsTrigger>
              <TabsTrigger value="pages">Page Specs ({appSpec?.pages.length ?? 0})</TabsTrigger>
              {showCode && <TabsTrigger value="code">Generated Code</TabsTrigger>}
            </TabsList>

            <TabsContent value="preview">
              {appSpec && activePage ? (
                <BrowserChrome spec={appSpec} activePage={activePage} onPageChange={setActivePage}>
                  <AppPageRenderer page={activePage} />
                </BrowserChrome>
              ) : (
                <Card>
                  <CardContent className="flex items-center justify-center h-64 text-muted-foreground text-sm">
                    Generating application preview…
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="pages">
              <p className="text-xs text-muted-foreground mb-3">Click any page to see its components and data</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {appSpec?.pages.map((page) => (
                  <ExpandableCard
                    key={page.id}
                    title={page.name}
                    subtitle={page.route}
                    badge={`${page.blocks.length} blocks`}
                    icon={
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                        <Monitor className="h-4 w-4 text-primary" />
                      </div>
                    }
                    onClick={() => setActivePage(page)}
                  >
                    <div className="space-y-2">
                      {page.blocks.map((block) => (
                        <div key={block.id} className="rounded-lg border border-border p-2.5">
                          <div className="flex items-center gap-2 mb-1">
                            <Layout className="h-3 w-3 text-primary" />
                            <span className="text-xs font-medium">{block.title || block.type}</span>
                            <span className="text-[10px] font-mono text-muted-foreground">({block.type})</span>
                          </div>
                          <DetailRow
                            label="Config keys"
                            value={
                              <TagList
                                items={Object.keys(block.config).slice(0, 6)}
                                color="muted"
                              />
                            }
                          />
                        </div>
                      ))}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3 w-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePage(page);
                      }}
                    >
                      Preview this page
                    </Button>
                  </ExpandableCard>
                ))}
              </div>
            </TabsContent>

            {showCode && (
              <TabsContent value="code">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Code2 className="h-4 w-4" /> Exportable TSX
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="rounded-lg bg-muted/50 p-4 text-xs overflow-auto max-h-[500px] font-mono leading-relaxed">
                      {codePreview}
                    </pre>
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>

          {appSpec && (
            <Card className="border-success/20 bg-success/5">
              <CardContent className="pt-5 flex items-center gap-3">
                <ExternalLink className="h-5 w-5 text-success shrink-0" />
                <div>
                  <p className="text-sm font-medium text-success">Application Ready</p>
                  <p className="text-xs text-muted-foreground">
                    {appSpec.pages.length} pages with {totalBlocks} interactive components and seeded demo data.
                    Ask the UI Generator to add pages, widgets, or change anything.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <AgentChatPanel
          stage="preview"
          className="sticky top-20 h-[calc(100vh-6rem)]"
          context={{ screenName: activePage?.name }}
        />
      </div>
    </div>
  );
}
