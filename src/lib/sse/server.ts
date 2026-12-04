import type { EventPayload, RunEvent, RunEventType } from "@/lib/contract/types";

const encoder = new TextEncoder();

export const SSE_HEADERS = {
  "Content-Type": "text/event-stream; charset=utf-8",
  "Cache-Control": "no-cache, no-transform",
  "X-Accel-Buffering": "no", // stop nginx-style proxies from buffering the stream
} as const;

/** One SSE message: UTF-8 JSON on a single `data:` line, then a blank line. */
export function encodeEvent(event: RunEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export type SseRun = {
  response: Response;
  /** Returns false (and sends nothing) after a terminal event or when the client left. */
  send<T extends RunEventType>(type: T, payload: EventPayload<T>): boolean;
  complete(): boolean;
  fail(code: string, message: string, retryable: boolean): boolean;
  readonly isClosed: boolean;
  readonly lastSeq: number;
};

export function createSseRun(runId: string, signal?: AbortSignal): SseRun {
  let seq = 0;
  let finished = false;
  let cancelled = false;
  let controller!: ReadableStreamDefaultController<Uint8Array>;

  const stream = new ReadableStream<Uint8Array>({
    start(c) {
      controller = c;
    },
    cancel() {
      cancelled = true; // client disconnected
    },
  });

  if (signal) {
    const onAbort = () => {
      cancelled = true;
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    };
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  }

  function send<T extends RunEventType>(type: T, payload: EventPayload<T>): boolean {
    if (finished || cancelled) return false;
    seq += 1;
    const event = { runId, seq, type, payload } as RunEvent;
    try {
      controller.enqueue(encoder.encode(encodeEvent(event)));
    } catch {
      cancelled = true;
      return false;
    }
    if (type === "run.completed" || type === "run.failed") {
      finished = true;
      try {
        controller.close();
      } catch {
        /* already closed */
      }
    }
    return true;
  }

  return {
    response: new Response(stream, { headers: SSE_HEADERS }),
    send,
    complete: () => send("run.completed", {}),
    fail: (code, message, retryable) => send("run.failed", { code, message, retryable }),
    get isClosed() {
      return finished || cancelled;
    },
    get lastSeq() {
      return seq;
    },
  };
}


export function sseFailureResponse(runId: string, code: string, message: string, retryable = false): Response {
  const run = createSseRun(runId);
  run.fail(code, message, retryable);
  return run.response;
}