import { z } from "zod";
import { buildAnalysisMessages, ANALYSIS_JSON_SCHEMA } from "@/lib/analysis/prompts";
import { loadReferenceNotes } from "@/lib/analysis/referenceNotes";
import type { Priority } from "@/lib/contract/types";
import { completeJson } from "@/lib/llm/completeJson";
import { InvalidModelOutputError } from "@/lib/llm/errors";

const outputSchema = z
  .object({
    summary: z.string().trim().min(1).max(300),
    priorities: z.array(z.string().trim().min(1).max(120)).length(3),
    notes_used: z.array(z.string().trim().min(1).max(100)).max(10),
  })
  .refine((o) => new Set(o.priorities.map((p) => p.toLowerCase())).size === o.priorities.length, {
    message: "Duplicate priorities",
  });

const MAX_ATTEMPTS = 2; // one retry if the model's JSON does not validate

export type AnalysisResult = {
  summary: string;
  priorities: Priority[];
  referencesSummary: string;
};

function parseOutput(raw: string) {
  try {
    const result = outputSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null; // not valid JSON
  }
}

function describeReferences(hasNotes: boolean, used: string[]): string {
  if (!hasNotes) return "No reference notes available.";
  if (used.length === 0) return "No reference notes were relevant.";
  return `Used reference notes: ${used.join("; ")}.`;
}

export async function analyzeBriefing(briefing: string, signal?: AbortSignal): Promise<AnalysisResult> {
  const notes = await loadReferenceNotes();
  const messages = buildAnalysisMessages(briefing, notes);

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const raw = await completeJson({ messages, jsonSchema: ANALYSIS_JSON_SCHEMA, signal });
    const output = parseOutput(raw);

    if (output) {
      return {
        summary: output.summary,
        priorities: output.priorities.map((text, i) => ({
          id: `p${i + 1}`,
          text: text.replace(/[.\s]+$/, ""), // the prompt asks for no trailing period; enforce it
        })),
        referencesSummary: describeReferences(notes.trim().length > 0, output.notes_used),
      };
    }
    console.warn(`[analyze] model output did not validate (attempt ${attempt}/${MAX_ATTEMPTS})`);
  }

  throw new InvalidModelOutputError();
}