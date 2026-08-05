"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AgentConsole } from "@/components/agents/agent-console";
import {
  AppPageRenderer,
  BrowserChrome,
  generateCodePreview,
} from "@/components/render/registry";
import { consumeAgent } from "@/lib/agents/runtime";
import type { AppPage } from "@/lib/domain/appspec";
import { useForgeStore } from "@/lib/store";
import { Code2, ExternalLink } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export function PreviewPage() {
  const router = useRouter();
  const {
    project,
    agentLogs,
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

  return (
    <div className="mx-auto max-w-[1400px] px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">
            {appSpec ? appSpec.name : "Generating Application…"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {appSpec
              ? `${appSpec.pages.length} pages · ${appSpec.pages.reduce((n, p) => n + p.blocks.length, 0)} components · Live preview`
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

      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Tabs defaultValue="preview">
          <TabsList>
            <TabsTrigger value="preview">Live Preview</TabsTrigger>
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

        <div className="space-y-4">
          <AgentConsole logs={agentLogs} isRunning={isRunning} title="UI Generator Agent" />
          {appSpec && (
            <Card className="border-success/20 bg-success/5">
              <CardContent className="pt-5">
                <p className="text-sm font-medium text-success flex items-center gap-2">
                  <ExternalLink className="h-4 w-4" />
                  Application Ready
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Your AI-enabled application is live with {appSpec.pages.length} pages,
                  digital workers, and seeded demo data.
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
