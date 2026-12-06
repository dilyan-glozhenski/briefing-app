import { analyzeBriefing } from "@/lib/analysis/llmAnalysis";
import { mapLlmError } from "@/lib/llm/errors";
import type { SseRun } from "@/lib/sse/server";

type RunLike = Pick<SseRun, "send" | "complete" | "fail" | "isClosed">;

export async function runAnalysis(run: RunLike, briefing: string, signal: AbortSignal): Promise<void> {
  try {
    run.send("step.started", { stepId: "analyze", label: "Analyzing briefing" });

    const result = await analyzeBriefing(briefing, signal);
    if (run.isClosed) return; // client left

    run.send("step.completed", { stepId: "analyze", summary: result.summary });
    run.send("step.started", { stepId: "references", label: "Checking reference notes" });
    run.send("step.completed", { stepId: "references", summary: result.referencesSummary });
    run.send("priorities.proposed", { priorities: result.priorities });
    run.complete();
  } catch (err) {
    if (signal.aborted || run.isClosed) return; // stopped or disconnected: not an error
    const error = mapLlmError(err);
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error(`[analyze] ${error.code} (${detail})`); // server log only
    run.fail(error.code, error.message, error.retryable);
  }
}