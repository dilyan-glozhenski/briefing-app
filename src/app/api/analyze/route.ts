import { runAnalysis } from "@/lib/analysis/runAnalysis";
import { analyzeRequestSchema, firstIssueMessage } from "@/lib/contract/schemas";
import { createSseRun, sseFailureResponse } from "@/lib/sse/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Dev convenience: a briefing containing this token makes the analysis fail (never in production). */
const DEV_FAIL_TOKEN = "#fail";

function runIdFrom(body: unknown): string {
  if (body && typeof body === "object" && "runId" in body) {
    const id = (body as { runId: unknown }).runId;
    if (typeof id === "string" && id.length > 0 && id.length <= 128) return id;
  }
  return "unknown";
}

function delayFromEnv(): number {
  const value = Number(process.env.MOCK_ANALYSIS_DELAY_MS ?? 700);
  return Number.isFinite(value) && value >= 0 ? value : 700;
}

export async function POST(req: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return sseFailureResponse("unknown", "invalid_json", "The request body is not valid JSON.");
  }

  const parsed = analyzeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return sseFailureResponse(runIdFrom(body), "invalid_request", firstIssueMessage(parsed.error));
  }

  const { runId, briefing } = parsed.data;
  const run = createSseRun(runId, req.signal);

  // Not awaited: the response streams while the analysis runs. runAnalysis never throws.
  void runAnalysis(run, briefing, {
    delayMs: delayFromEnv(),
    forceFail: process.env.NODE_ENV !== "production" && briefing.includes(DEV_FAIL_TOKEN),
  });

  return run.response;
}