import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AppSpec,
  BlueprintDocument,
  BRDDocument,
  ForgeProject,
  PipelineStage,
  ProcessMap,
} from "@/lib/domain";

export interface AgentLogEntry {
  id: string;
  timestamp: string;
  agent: string;
  message: string;
  level: "info" | "success" | "warning";
}

export interface VersionSnapshot {
  id: string;
  stage: PipelineStage;
  label: string;
  timestamp: string;
  brd?: BRDDocument;
  blueprint?: BlueprintDocument;
  appSpec?: AppSpec;
}

interface ForgeState {
  project: ForgeProject | null;
  agentLogs: AgentLogEntry[];
  isRunning: boolean;
  streamingText: string;
  versions: VersionSnapshot[];
  demoChapter: number;
  demoActive: boolean;
  syncTime: string;

  setProject: (project: ForgeProject | null) => void;
  updatePrompt: (prompt: string) => void;
  updateProcessMap: (map: ProcessMap) => void;
  updateBRD: (brd: BRDDocument) => void;
  updateBlueprint: (blueprint: BlueprintDocument) => void;
  updateAppSpec: (appSpec: AppSpec) => void;
  setStage: (stage: PipelineStage) => void;
  addLog: (entry: Omit<AgentLogEntry, "id" | "timestamp">) => void;
  clearLogs: () => void;
  setRunning: (running: boolean) => void;
  appendStream: (text: string) => void;
  clearStream: () => void;
  pushVersion: (snapshot: Omit<VersionSnapshot, "id" | "timestamp">) => void;
  setDemoChapter: (chapter: number) => void;
  setDemoActive: (active: boolean) => void;
  setSyncTime: (time: string) => void;
  resetDemo: () => void;
}

const now = () => new Date().toISOString();

export const useForgeStore = create<ForgeState>()(
  persist(
    (set, get) => ({
      project: null,
      agentLogs: [],
      isRunning: false,
      streamingText: "",
      versions: [],
      demoChapter: 0,
      demoActive: false,
      syncTime: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),

      setProject: (project) => set({ project }),
      updatePrompt: (prompt) =>
        set((s) =>
          s.project
            ? { project: { ...s.project, prompt, updatedAt: now() } }
            : {},
        ),
      updateProcessMap: (processMap) =>
        set((s) =>
          s.project
            ? { project: { ...s.project, processMap, updatedAt: now() } }
            : {},
        ),
      updateBRD: (brd) =>
        set((s) =>
          s.project
            ? { project: { ...s.project, brd, updatedAt: now() } }
            : {},
        ),
      updateBlueprint: (blueprint) =>
        set((s) =>
          s.project
            ? { project: { ...s.project, blueprint, updatedAt: now() } }
            : {},
        ),
      updateAppSpec: (appSpec) =>
        set((s) =>
          s.project
            ? { project: { ...s.project, appSpec, updatedAt: now() } }
            : {},
        ),
      setStage: (stage) =>
        set((s) =>
          s.project ? { project: { ...s.project, stage, updatedAt: now() } } : {},
        ),
      addLog: (entry) =>
        set((s) => ({
          agentLogs: [
            ...s.agentLogs,
            {
              ...entry,
              id: crypto.randomUUID(),
              timestamp: new Date().toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              }),
            },
          ],
        })),
      clearLogs: () => set({ agentLogs: [] }),
      setRunning: (isRunning) => set({ isRunning }),
      appendStream: (text) =>
        set((s) => ({ streamingText: s.streamingText + text })),
      clearStream: () => set({ streamingText: "" }),
      pushVersion: (snapshot) =>
        set((s) => ({
          versions: [
            {
              ...snapshot,
              id: crypto.randomUUID(),
              timestamp: now(),
            },
            ...s.versions,
          ].slice(0, 20),
        })),
      setDemoChapter: (demoChapter) => set({ demoChapter }),
      setDemoActive: (demoActive) => set({ demoActive }),
      setSyncTime: (syncTime) => set({ syncTime }),
      resetDemo: () =>
        set({
          project: null,
          agentLogs: [],
          isRunning: false,
          streamingText: "",
          versions: [],
          demoChapter: 0,
          demoActive: false,
        }),
    }),
    {
      name: "vibrium-forge-demo",
      partialize: (s) => ({
        project: s.project,
        versions: s.versions,
        demoChapter: s.demoChapter,
      }),
    },
  ),
);

export function createProject(name: string, prompt?: string): ForgeProject {
  const ts = now();
  return {
    id: crypto.randomUUID(),
    name,
    stage: "prompt",
    prompt,
    createdAt: ts,
    updatedAt: ts,
  };
}
