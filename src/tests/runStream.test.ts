import { describe, expect, it, vi } from "vitest";
import type { RunEvent } from "../lib/contract/types";
import { runStream } from "../lib/sse/runStream";
import { evt, hangingResponse, sse, sseResponse } from "../tests/helpers";

function run(fetchImpl: typeof fetch, extra: Partial<Parameters<typeof runStream>[0]> = {}) {
  const events: RunEvent[] = [];
  const controller = new AbortController();
  const promise = runStream({
    url: "/api/generate",
    body: { briefing: "b" },
    runId: "r1",
    signal: controller.signal,
    onEvent: (e) => events.push(e),
    fetchImpl,
    ...extra,
  });
  return { events, controller, promise };
}

const fetchReturning = (response: Response) => vi.fn(async () => response) as unknown as typeof fetch;

describe("runStream", () => {
  it("completes: forwards events in order and sends runId in the body", async () => {
    const fetchImpl = fetchReturning(
      sseResponse([
        sse(evt("r1", 1, "response.delta", { text: "Hi" })),
        sse(evt("r1", 2, "response.delta", { text: " there" })),
        sse(evt("r1", 3, "run.completed")),
      ]),
    );
    const { events, promise } = run(fetchImpl);

    expect(await promise).toEqual({ status: "completed" });
    expect(events.map((e) => e.type)).toEqual(["response.delta", "response.delta", "run.completed"]);

    const init = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1] as RequestInit;
    expect(JSON.parse(init.body as string)).toEqual({ briefing: "b", runId: "r1" });
  });

  it("ignores other runIds, duplicate or lower seq, and anything after the terminal event", async () => {
    const { events, promise } = run(
      fetchReturning(
        sseResponse([
          sse(evt("other", 1, "response.delta", { text: "foreign" })),
          sse(evt("r1", 1, "response.delta", { text: "A" })),
          sse(evt("r1", 1, "response.delta", { text: "duplicate" })),
          sse(evt("r1", 3, "response.delta", { text: "B" })),
          sse(evt("r1", 2, "response.delta", { text: "out of order" })),
          sse(evt("r1", 4, "run.completed")),
          sse(evt("r1", 5, "response.delta", { text: "after terminal" })),
        ]),
      ),
    );

    expect((await promise).status).toBe("completed");
    const texts = events.flatMap((e) => (e.type === "response.delta" ? [e.payload.text] : []));
    expect(texts).toEqual(["A", "B"]);
    expect(events[events.length - 1].type).toBe("run.completed");
  });

  it("maps run.failed to a failed outcome with the server's error", async () => {
    const { promise } = run(
      fetchReturning(
        sseResponse([
          sse(evt("r1", 1, "response.delta", { text: "partial" })),
          sse(evt("r1", 2, "run.failed", { code: "overloaded", message: "Busy", retryable: true })),
        ]),
      ),
    );
    expect(await promise).toEqual({
      status: "failed",
      error: { code: "overloaded", message: "Busy", retryable: true },
    });
  });

  it("treats a stream that ends without a terminal event as interrupted", async () => {
    const { promise } = run(fetchReturning(sseResponse([sse(evt("r1", 1, "response.delta", { text: "x" }))])));
    const outcome = await promise;
    expect(outcome.status).toBe("interrupted");
    if (outcome.status === "interrupted") expect(outcome.error.retryable).toBe(true);
  });

  it("treats a read error mid-stream (not user-initiated) as interrupted", async () => {
    const { promise } = run(
      fetchReturning(
        sseResponse([sse(evt("r1", 1, "response.delta", { text: "x" }))], { error: new Error("connection reset") }),
      ),
    );
    expect((await promise).status).toBe("interrupted");
  });

  it("ends as stopped (not interrupted) when the user aborts mid-stream", async () => {
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) =>
      hangingResponse([sse(evt("r1", 1, "response.delta", { text: "x" }))], init.signal as AbortSignal),
    ) as unknown as typeof fetch;
    const { events, controller, promise } = run(fetchImpl);

    await vi.waitFor(() => expect(events).toHaveLength(1));
    controller.abort();

    expect(await promise).toEqual({ status: "stopped" });
  });

  it("network error: failed + retryable; aborted request: stopped", async () => {
    const failing = vi.fn(async () => {
      throw new TypeError("fetch failed");
    }) as unknown as typeof fetch;

    const a = run(failing);
    expect(await a.promise).toMatchObject({ status: "failed", error: { code: "network_error", retryable: true } });

    const b = run(failing);
    b.controller.abort();
    expect(await b.promise).toEqual({ status: "stopped" });
  });

  it("maps HTTP errors, retryable only for 408 / 429 / 5xx", async () => {
    const r503 = await run(fetchReturning(new Response("x", { status: 503 }))).promise;
    expect(r503).toMatchObject({ status: "failed", error: { code: "http_503", retryable: true } });

    const r400 = await run(fetchReturning(new Response("x", { status: 400 }))).promise;
    expect(r400).toMatchObject({ status: "failed", error: { code: "http_400", retryable: false } });
  });

  it("rejects a response that is not an event stream", async () => {
    const res = new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
    expect(await run(fetchReturning(res)).promise).toMatchObject({
      status: "failed",
      error: { code: "bad_response" },
    });
  });

  it("validateCompleted can turn run.completed into a failure (empty generation)", async () => {
    const { promise } = run(fetchReturning(sseResponse([sse(evt("r1", 1, "run.completed"))])), {
      validateCompleted: () => ({ code: "empty_response", message: "No text", retryable: true }),
    });
    expect(await promise).toEqual({
      status: "failed",
      error: { code: "empty_response", message: "No text", retryable: true },
    });
  });
});