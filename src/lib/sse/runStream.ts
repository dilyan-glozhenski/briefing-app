import type { RunError, RunEvent } from "../contract/types";
import { readRunEvents } from "../sse/client";

export type RunOutcome =
  | { status: "completed" }
  | { status: "failed"; error: RunError }
  | { status: "interrupted"; error: RunError }
  | { status: "stopped" };

export type RunStreamOptions = {
  url: string;
  /** Request body without runId; runId is added. */
  body: Record<string, unknown>;
  runId: string;
  signal: AbortSignal;
  /** Called for every accepted event, terminal ones included. */
  onEvent: (event: RunEvent) => void;
  /** Called when run.completed arrives. Return an error to turn the run into a failure
   *  (e.g. generation finished with empty text). */
  validateCompleted?: () => RunError | null;
  fetchImpl?: typeof fetch;
};

const failed = (code: string, message: string, retryable: boolean): RunOutcome => ({
  status: "failed",
  error: { code, message, retryable },
});

const interrupted = (): RunOutcome => ({
  status: "interrupted",
  error: { code: "interrupted", message: "The connection was interrupted.", retryable: true },
});

const isRetryableStatus = (status: number) => status === 408 || status === 429 || status >= 500;

export async function runStream(options: RunStreamOptions): Promise<RunOutcome> {
  const { url, body, runId, signal, onEvent, validateCompleted, fetchImpl } = options;
  const doFetch = fetchImpl ?? fetch;

  let response: Response;
  try {
    response = await doFetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify({ ...body, runId }),
      signal,
    });
  } catch {
    if (signal.aborted) return { status: "stopped" };
    return failed("network_error", "Could not reach the server. Check your connection and try again.", true);
  }

  if (!response.ok) {
    return failed(
      `http_${response.status}`,
      "The server returned an error. Please try again.",
      isRetryableStatus(response.status),
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("text/event-stream") || !response.body) {
    return failed("bad_response", "The server sent an unexpected response.", false);
  }

  const events = readRunEvents(response.body);
  let lastSeq = 0;

  try {
    while (true) {
      let step: IteratorResult<RunEvent>;
      try {
        step = await events.next();
      } catch {
        // read error: user abort, or the connection dropped
        return signal.aborted ? { status: "stopped" } : interrupted();
      }
      if (step.done) break;

      const event = step.value;
      if (event.runId !== runId) continue;
      if (event.seq <= lastSeq) continue;
      lastSeq = event.seq;

      onEvent(event);

      if (event.type === "run.completed") {
        const problem = validateCompleted?.() ?? null;
        return problem ? { status: "failed", error: problem } : { status: "completed" };
      }
      if (event.type === "run.failed") {
        return { status: "failed", error: event.payload };
      }
    }
  } finally {
    await events.return(undefined); // closes the connection if we stopped early
  }

  // Stream ended with no terminal event.
  return signal.aborted ? { status: "stopped" } : interrupted();
}