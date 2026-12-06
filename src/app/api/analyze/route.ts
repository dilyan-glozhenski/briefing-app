import { runAnalysis } from "@/lib/analysis/runAnalysis";
import { analyzeRequestSchema, firstIssueMessage } from "@/lib/contract/schemas";
import { createSseRun, sseFailureResponse } from "@/lib/sse/server";

// No route segment config: with cacheComponents, POST handlers are dynamic and run on Node.js by default.
function runIdFrom(body: unknown): string {
  if (body && typeof body === "object" && "runId" in body) {
    const id = (body as { runId: unknown }).runId;
    if (typeof id === "string" && id.length > 0 && id.length <= 128) return id;
  }
  return "unknown";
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
  void runAnalysis(run, briefing, req.signal);

  return run.response;
}