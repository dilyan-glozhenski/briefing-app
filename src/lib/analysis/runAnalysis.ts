import { analyzeBriefing } from "@/lib/analysis/mockAnalysis";
import type { SseRun } from "@/lib/sse/server";

type RunLike = Pick<SseRun, "send" | "complete" | "fail" | "isClosed">;

export type AnalysisOptions = {
  /** Pause between steps so progress is visible in the UI. */
  delayMs?: number;
  /** Injectable for tests. */
  sleep?: (ms: number) => Promise<void>;
  /** Dev only: fail while checking reference notes. */
  forceFail?: boolean;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function runAnalysis(run: RunLike, briefing: string, options: AnalysisOptions = {}): Promise<void> {
  const delayMs = options.delayMs ?? 700;
  const sleep = options.sleep ?? defaultSleep;

  try {
    run.send("step.started", { stepId: "analyze", label: "Analyzing briefing" });
    await sleep(delayMs);
    if (run.isClosed) return; // client left

    const result = analyzeBriefing(briefing);
    run.send("step.completed", { stepId: "analyze", summary: result.analyzeSummary });

    run.send("step.started", { stepId: "references", label: "Checking reference notes" });
    await sleep(delayMs);
    if (run.isClosed) return;

    if (options.forceFail) {
      run.fail("analysis_failed", "The reference notes service did not respond. Please try again.", true);
      return;
    }

    run.send("step.completed", { stepId: "references", summary: result.referencesSummary });
    run.send("priorities.proposed", { priorities: result.priorities });
    run.complete();
  } catch {
    run.fail("analysis_failed", "The analysis failed unexpectedly. Please try again.", true);
  }
}