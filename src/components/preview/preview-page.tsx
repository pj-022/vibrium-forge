"use client";

import { AgentChatPanel } from "@/components/agents/agent-chat-panel";
import { PageHeader } from "@/components/layout/page-header";
import {
  AppPageRenderer,
  BrowserChrome,
  generateCodePreview,
} from "@/components/render/registry";
import { DetailRow, ExpandableCard, TagList } from "@/components/shared/expandable-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { consumeAgent } from "@/lib/agents/runtime";
import type { AppPage } from "@/lib/domain/appspec";
import { LIVE_DEMO_URLS } from "@/lib/seed";
import { useForgeStore } from "@/lib/store";
import { CheckCircle2, Code2, ExternalLink, Layout, Monitor } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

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
  const exampleId = project?.processMap?.exampleId;
  const liveUrl = exampleId ? LIVE_DEMO_URLS[exampleId] : undefined;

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
          if (event.type === "log") {
            addLog({
              agent: event.agent,
              message: event.message,
              level: event.level ?? "info",
            });
          }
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
    if (project?.blueprint && !appSpec && !isRunning) generateApp();
  }, [project?.blueprint, appSpec, isRunning, generateApp]);

  useEffect(() => {
    if (appSpec?.pages.length && !activePage) setActivePage(appSpec.pages[0]);
  }, [appSpec, activePage]);

  if (!project?.blueprint) {
    return (
      <div className="page-shell py-20 text-center">
        <p className="text-muted-foreground">Complete the blueprint first.</p>
        <Button className="mt-4" onClick={() => router.push("/blueprint")}>
          Go to Blueprint
        </Button>
      </div>
    );
  }

  const codePreview = appSpec ? generateCodePreview(appSpec) : "";
  const totalBlocks = appSpec?.pages.reduce((n, p) => n + p.blocks.length, 0) ?? 0;

  return (
    <div className="page-shell py-8">
      <PageHeader
        eyebrow="Step 4 · Live Application"
        title={appSpec ? appSpec.name : "Generating Application…"}
        description={
          appSpec
            ? `${appSpec.pages.length} pages · ${totalBlocks} components · Ask the UI Generator to change anything`
            : "Building your application from the automation blueprint…"
        }
        actions={
          <>
            {liveUrl && (
              <Button variant="gradient" size="sm" asChild className="rounded-full">
                <a href={liveUrl} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open live app
                </a>
              </Button>
            )}
            {appSpec && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowCode(!showCode)}
                className="rounded-full"
              >
                <Code2 className="h-3.5 w-3.5" />
                {showCode ? "Hide code" : "View code"}
              </Button>
            )}
          </>
        }
      />

      <div className="workspace-grid">
        <div className="min-w-0 space-y-5">
          <Tabs defaultValue="preview">
            <TabsList className="mb-4 h-auto rounded-full bg-muted/60 p-1">
              <TabsTrigger value="preview" className="rounded-full">
                Live preview
              </TabsTrigger>
              <TabsTrigger value="pages" className="rounded-full">
                Pages ({appSpec?.pages.length ?? 0})
              </TabsTrigger>
              {showCode && (
                <TabsTrigger value="code" className="rounded-full">
                  Generated code
                </TabsTrigger>
              )}
            </TabsList>

            <TabsContent value="preview" className="mt-0">
              {appSpec && activePage ? (
                <BrowserChrome
                  spec={appSpec}
                  activePage={activePage}
                  onPageChange={setActivePage}
                >
                  <AppPageRenderer page={activePage} />
                </BrowserChrome>
              ) : (
                <Card className="surface-card">
                  <CardContent className="flex h-72 items-center justify-center text-sm text-muted-foreground">
                    Generating application preview…
                  </CardContent>
                </Card>
              )}
            </TabsContent>

            <TabsContent value="pages" className="mt-0">
              <p className="mb-3 text-xs text-muted-foreground">
                Expand a page to inspect components, then preview it
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {appSpec?.pages.map((page) => (
                  <ExpandableCard
                    key={page.id}
                    title={page.name}
                    subtitle={page.route}
                    badge={`${page.blocks.length} blocks`}
                    icon={
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/8">
                        <Monitor className="h-4 w-4 text-primary" />
                      </div>
                    }
                    onClick={() => setActivePage(page)}
                  >
                    <div className="space-y-2">
                      {page.blocks.map((block) => (
                        <div
                          key={block.id}
                          className="rounded-xl border border-border/70 bg-white/70 p-3"
                        >
                          <div className="mb-1 flex items-center gap-2">
                            <Layout className="h-3.5 w-3.5 text-primary" />
                            <span className="text-xs font-semibold">
                              {block.title || block.type}
                            </span>
                            <span className="font-mono text-[10px] text-muted-foreground">
                              ({block.type})
                            </span>
                          </div>
                          <DetailRow
                            label="Config"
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
                      className="mt-3 w-full rounded-full"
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
              <TabsContent value="code" className="mt-0">
                <Card className="surface-card">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-sm">
                      <Code2 className="h-4 w-4" />
                      Exportable TSX
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="max-h-[500px] overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                      {codePreview}
                    </pre>
                  </CardContent>
                </Card>
              </TabsContent>
            )}
          </Tabs>

          {appSpec && (
            <div className="flex flex-col gap-3 rounded-2xl border border-success/20 bg-success/[0.06] px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <div>
                  <p className="text-sm font-semibold text-success">Application ready</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {appSpec.pages.length} pages with {totalBlocks} interactive components
                    {liveUrl
                      ? " — open the full production demo in a new tab."
                      : " and seeded demo data."}
                  </p>
                </div>
              </div>
              {liveUrl && (
                <Button variant="gradient" size="sm" asChild className="shrink-0 rounded-full">
                  <a href={liveUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open live demo
                  </a>
                </Button>
              )}
            </div>
          )}
        </div>

        <AgentChatPanel
          stage="preview"
          context={{ screenName: activePage?.name }}
        />
      </div>
    </div>
  );
}
