// @vitest-environment jsdom

import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useRun } from "../hooks/useRun";
import { evt, hangingResponse, sse, sseResponse } from "../tests/helpers";

type Handler = (runId: string, signal: AbortSignal, call: number) => Response | Promise<Response>;

function mockFetch(handler: Handler) {
  let call = 0;
  const fn = vi.fn(async (_url: string, init: RequestInit) => {
    const { runId } = JSON.parse(init.body as string) as { runId: string };
    return handler(runId, init.signal as AbortSignal, call++);
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

const bodyRunId = (fn: ReturnType<typeof mockFetch>, call: number) =>
  JSON.parse((fn.mock.calls[call][1] as RequestInit).body as string).runId as string;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useRun", () => {
  it("runs to completion and exposes status, runId and events", async () => {
    const fetchMock = mockFetch((runId) =>
      sseResponse([sse(evt(runId, 1, "response.delta", { text: "Hi" })), sse(evt(runId, 2, "run.completed"))]),
    );
    const onEvent = vi.fn();
    const { result } = renderHook(() => useRun());

    expect(result.current.status).toBe("idle");

    await act(async () => {
      await result.current.start({ url: "/api/generate", body: {}, onEvent });
    });

    expect(result.current.status).toBe("completed");
    expect(result.current.error).toBeNull();
    expect(result.current.runId).toBe(bodyRunId(fetchMock, 0));
    expect(onEvent).toHaveBeenCalledTimes(2);
  });

  it("uses a new runId for every start, retries included", async () => {
    const fetchMock = mockFetch((runId) => sseResponse([sse(evt(runId, 1, "run.completed"))]));
    const { result } = renderHook(() => useRun());

    await act(async () => {
      await result.current.start({ url: "/api/analyze", body: {}, onEvent: () => {} });
    });
    await act(async () => {
      await result.current.start({ url: "/api/analyze", body: {}, onEvent: () => {} });
    });

    const first = bodyRunId(fetchMock, 0);
    const second = bodyRunId(fetchMock, 1);
    expect(first).not.toBe(second);
    expect(result.current.runId).toBe(second);
  });

  it("surfaces run.failed as status failed with the error", async () => {
    mockFetch((runId) =>
      sseResponse([sse(evt(runId, 1, "run.failed", { code: "overloaded", message: "Busy", retryable: true }))]),
    );
    const { result } = renderHook(() => useRun());

    await act(async () => {
      await result.current.start({ url: "/api/generate", body: {}, onEvent: () => {} });
    });

    expect(result.current.status).toBe("failed");
    expect(result.current.error).toEqual({ code: "overloaded", message: "Busy", retryable: true });
  });

  it("reports interrupted when the stream ends without a terminal event", async () => {
    mockFetch((runId) => sseResponse([sse(evt(runId, 1, "response.delta", { text: "x" }))]));
    const { result } = renderHook(() => useRun());

    await act(async () => {
      await result.current.start({ url: "/api/generate", body: {}, onEvent: () => {} });
    });

    expect(result.current.status).toBe("interrupted");
    expect(result.current.error?.retryable).toBe(true);
  });

  it("stop() ends the run as stopped with no error", async () => {
    mockFetch((runId, signal) =>
      hangingResponse([sse(evt(runId, 1, "response.delta", { text: "x" }))], signal),
    );
    const { result } = renderHook(() => useRun());

    let promise!: Promise<unknown>;
    act(() => {
      promise = result.current.start({ url: "/api/generate", body: {}, onEvent: () => {} });
    });
    await waitFor(() => expect(result.current.status).toBe("running"));

    await act(async () => {
      result.current.stop();
      await promise;
    });

    expect(result.current.status).toBe("stopped");
    expect(result.current.error).toBeNull();
  });

  it("a new start supersedes the previous run and its late result does not override the state", async () => {
    mockFetch((runId, signal, call) =>
      call === 0
        ? hangingResponse([sse(evt(runId, 1, "response.delta", { text: "old" }))], signal)
        : sseResponse([sse(evt(runId, 1, "response.delta", { text: "new" })), sse(evt(runId, 2, "run.completed"))]),
    );
    const firstEvents = vi.fn();
    const secondEvents = vi.fn();
    const { result } = renderHook(() => useRun());

    let first!: Promise<unknown>;
    act(() => {
      first = result.current.start({ url: "/api/generate", body: {}, onEvent: firstEvents });
    });

    await act(async () => {
      await result.current.start({ url: "/api/generate", body: {}, onEvent: secondEvents });
      await first; // first run was aborted by the second start
    });

    expect(result.current.status).toBe("completed"); // not "stopped"
    expect(secondEvents).toHaveBeenCalledTimes(2);
    expect(firstEvents.mock.calls.every(([e]) => e.payload.text !== "new")).toBe(true);
  });

  it("reset() returns to idle", async () => {
    mockFetch((runId) => sseResponse([sse(evt(runId, 1, "run.completed"))]));
    const { result } = renderHook(() => useRun());

    await act(async () => {
      await result.current.start({ url: "/api/analyze", body: {}, onEvent: () => {} });
    });
    act(() => result.current.reset());

    expect(result.current.status).toBe("idle");
    expect(result.current.runId).toBeNull();
  });
});