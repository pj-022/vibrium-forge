export * from "./process-map";
export * from "./brd";
export * from "./blueprint";
export * from "./appspec";

export type PipelineStage = "prompt" | "process" | "brd" | "blueprint" | "preview";

export type AgentStage = "prompt" | "analyze" | "brd" | "blueprint" | "appspec";

export interface ForgeProject {
  id: string;
  name: string;
  stage: PipelineStage;
  prompt?: string;
  processMap?: import("./process-map").ProcessMap;
  brd?: import("./brd").BRDDocument;
  blueprint?: import("./blueprint").BlueprintDocument;
  appSpec?: import("./appspec").AppSpec;
  createdAt: string;
  updatedAt: string;
}
