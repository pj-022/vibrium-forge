import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ProcessMapSchema } from "@/lib/domain/process-map";
import { BRDDocumentSchema } from "@/lib/domain/brd";
import { BlueprintDocumentSchema } from "@/lib/domain/blueprint";
import { AppSpecSchema } from "@/lib/domain/appspec";

export const maxDuration = 60;

const AnalyzeRequestSchema = z.object({
  stage: z.enum(["analyze", "brd", "blueprint", "appspec"]),
  imageBase64: z.string().optional(),
  imageName: z.string().optional(),
  processMap: z.unknown().optional(),
  brd: z.unknown().optional(),
  blueprint: z.unknown().optional(),
  instruction: z.string().optional(),
});

export async function POST(req: Request) {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_GENERATIVE_AI_API_KEY not configured" },
      { status: 503 },
    );
  }

  try {
    const body = AnalyzeRequestSchema.parse(await req.json());
    const ts = new Date().toISOString();

    if (body.stage === "analyze" && body.imageBase64) {
      const { object } = await generateObject({
        model: google("gemini-2.0-flash"),
        schema: ProcessMapSchema,
        messages: [
          {
            role: "user",
            content: [
              {
                type: "text",
                text: `Analyze this process map image and extract a structured process model. 
Identify swim lanes, steps, decision points, and systems involved.
Title should reflect the business process. Set confidence between 0.6-0.9.
Set extractedAt to "${ts}". Generate a unique id.`,
              },
              {
                type: "image",
                image: body.imageBase64,
              },
            ],
          },
        ],
      });

      return NextResponse.json({ result: object });
    }

    if (body.stage === "brd" && body.processMap) {
      const { object } = await generateObject({
        model: google("gemini-2.0-flash"),
        schema: BRDDocumentSchema,
        prompt: `Generate a comprehensive BRD for this process:
${JSON.stringify(body.processMap, null, 2)}

Include sections: executive_summary, problem_statement, objectives, scope, stakeholders, 
process_overview, functional_requirements, non_functional_requirements, integrations, 
data_model, success_metrics, phasing, risks.
Set generatedAt and updatedAt to "${ts}". Generate unique ids.`,
      });

      return NextResponse.json({ result: object });
    }

    if (body.stage === "blueprint" && body.brd) {
      const { object } = await generateObject({
        model: google("gemini-2.0-flash"),
        schema: BlueprintDocumentSchema,
        prompt: `Generate an automation blueprint for this BRD and process:
BRD: ${JSON.stringify(body.brd, null, 2)}
Process: ${JSON.stringify(body.processMap, null, 2)}

Include digital workers with autonomy levels, workflow nodes/edges with positions,
screens, integrations, data model, HITL points, phases, and ROI summary.
Set generatedAt and updatedAt to "${ts}".`,
      });

      return NextResponse.json({ result: object });
    }

    if (body.stage === "appspec" && body.blueprint) {
      const { object } = await generateObject({
        model: google("gemini-2.0-flash"),
        schema: AppSpecSchema,
        prompt: `Generate an AppSpec for this automation blueprint:
${JSON.stringify(body.blueprint, null, 2)}

Create pages with blocks (kpiRow, dataTable, kanban, agentGrid, activityFeed, chart, approvalQueue).
Include realistic seed data in config objects.
primaryColor: "#2B6DF6", accentColor: "#00C4CC".
Set generatedAt to "${ts}".`,
      });

      return NextResponse.json({ result: object });
    }

    return NextResponse.json({ error: "Invalid request for stage" }, { status: 400 });
  } catch (err) {
    console.error("Analyze API error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analysis failed" },
      { status: 500 },
    );
  }
}
