import type { ExampleId } from "@/lib/domain/process-map";
import type { AppSpec } from "@/lib/domain/appspec";
import type { BlueprintDocument } from "@/lib/domain/blueprint";
import type { BRDDocument } from "@/lib/domain/brd";
import type { ProcessMap } from "@/lib/domain/process-map";
import { hiringSeed } from "./hiring";
import { pinelabsSeed } from "./pinelabs-leadgen";
import { exportSeed } from "./export-sourcing";

export interface SeedPackage {
  id: ExampleId;
  label: string;
  description: string;
  industry: string;
  imageHint: string;
  processMap: ProcessMap;
  brd: BRDDocument;
  blueprint: BlueprintDocument;
  appSpec: AppSpec;
}

const PACKAGES: Record<ExampleId, SeedPackage> = {
  hiring: hiringSeed,
  "pinelabs-leadgen": pinelabsSeed,
  "export-sourcing": exportSeed,
};

export const EXAMPLE_CARDS = Object.values(PACKAGES).map((p) => ({
  id: p.id,
  label: p.label,
  description: p.description,
  industry: p.industry,
  imageHint: p.imageHint,
}));

export function getSeedPackage(id: ExampleId): SeedPackage {
  return PACKAGES[id];
}

export function detectExample(filename: string): ExampleId | undefined {
  const lower = filename.toLowerCase();
  if (
    lower.includes("hiring") ||
    lower.includes("hr") ||
    lower.includes("talent") ||
    lower.includes("recruit")
  ) {
    return "hiring";
  }
  if (
    lower.includes("pinelab") ||
    lower.includes("lead") ||
    lower.includes("sourcing") ||
    lower.includes("icp") ||
    lower.includes("lusha")
  ) {
    return "pinelabs-leadgen";
  }
  if (
    lower.includes("export") ||
    lower.includes("trade") ||
    lower.includes("import") ||
    lower.includes("rfq") ||
    lower.includes("shipping")
  ) {
    return "export-sourcing";
  }
  return undefined;
}

export function detectExampleFromTitle(title: string): ExampleId | undefined {
  return detectExample(title);
}
