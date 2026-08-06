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
  liveUrl?: string;
  /** Sample client brief used when starting from this example. */
  samplePrompt: string;
  processMap: ProcessMap;
  brd: BRDDocument;
  blueprint: BlueprintDocument;
  appSpec: AppSpec;
}

/** Production demo URLs for the three flagship examples. */
export const LIVE_DEMO_URLS: Record<ExampleId, string> = {
  hiring: "https://staging.vibrium.ai/verified/hr-shared-services/",
  "pinelabs-leadgen": "https://d1bk8pwnqly321.cloudfront.net/",
  "export-sourcing": "https://exportautomation.vercel.app/",
};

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
  liveUrl: p.liveUrl ?? LIVE_DEMO_URLS[p.id],
  samplePrompt: p.samplePrompt,
}));

export function getSeedPackage(id: ExampleId): SeedPackage {
  return PACKAGES[id];
}

export function detectExample(filename: string): ExampleId | undefined {
  const lower = filename.toLowerCase();
  if (
    lower.includes("hiring") ||
    lower.includes("sales force") ||
    lower.includes("salesforce") ||
    lower.includes("field deployment") ||
    lower.includes("revenue capacity") ||
    lower.includes("talent") ||
    lower.includes("recruit") ||
    lower.includes("requisition") ||
    lower.includes("onboarding")
  ) {
    return "hiring";
  }
  if (
    lower.includes("export") ||
    lower.includes("trade") ||
    lower.includes("import") ||
    lower.includes("rfq") ||
    lower.includes("shipping") ||
    lower.includes("landed-cost") ||
    lower.includes("margin")
  ) {
    return "export-sourcing";
  }
  if (
    lower.includes("pinelab") ||
    lower.includes("lead-to-revenue") ||
    lower.includes("lusha") ||
    lower.includes("leadsquared") ||
    lower.includes("icp") ||
    lower.includes("pipeline") ||
    lower.includes("outreach")
  ) {
    return "pinelabs-leadgen";
  }
  if (lower.includes("lead") || lower.includes("prospect")) {
    return "pinelabs-leadgen";
  }
  return undefined;
}

export function detectExampleFromTitle(title: string): ExampleId | undefined {
  return detectExample(title);
}
