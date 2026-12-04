import { describe, expect, it } from "vitest";
import { readRunEvents } from "../lib/sse/client";
import { createSseRun, sseFailureResponse } from "../lib/sse/server";
import { collect } from "../tests/helpers";

describe("createSseRun", () => {
  it("sends text/event-stream with increasing seq starting at 1", async () => {
    const run = createSseRun("r1");
    run.send("step.started", { stepId: "analyze", label: "Analyzing" });
    run.send("step.completed", { stepId: "analyze", summary: "done" });
    run.complete();

    expect(run.response.headers.get("content-type")).toContain("text/event-stream");

    const events = await collect(readRunEvents(run.response.body!));
    expect(events.map((e) => e.seq)).toEqual([1, 2, 3]);
    expect(events.map((e) => e.type)).toEqual(["step.started", "step.completed", "run.completed"]);
    expect(events.every((e) => e.runId === "r1")).toBe(true);
  });

  it("writes each event as one data: line followed by a blank line", async () => {
    const run = createSseRun("r1");
    run.send("response.delta", { text: "line1\nline2" }); // newline in text must stay escaped
    run.complete();

    const raw = await new Response(run.response.body).text();
    const messages = raw.split("\n\n").filter(Boolean);
    expect(messages).toHaveLength(2);
    for (const m of messages) {
      expect(m.split("\n")).toHaveLength(1);
      expect(m.startsWith("data: ")).toBe(true);
    }
  });

  it("sends exactly one terminal event and nothing after it", async () => {
    const run = createSseRun("r1");
    expect(run.complete()).toBe(true);
    expect(run.send("response.delta", { text: "late" })).toBe(false);
    expect(run.fail("x", "late failure", true)).toBe(false);
    expect(run.isClosed).toBe(true);

    const events = await collect(readRunEvents(run.response.body!));
    expect(events.map((e) => e.type)).toEqual(["run.completed"]);
  });

  it("fail() emits run.failed with code, message and retryable", async () => {
    const run = createSseRun("r1");
    run.send("response.delta", { text: "partial" });
    run.fail("overloaded", "Try again", true);

    const events = await collect(readRunEvents(run.response.body!));
    const last = events[events.length - 1];
    expect(last.type).toBe("run.failed");
    if (last.type === "run.failed") {
      expect(last.payload).toEqual({ code: "overloaded", message: "Try again", retryable: true });
    }
  });

  it("stops sending once the request is aborted", () => {
    const controller = new AbortController();
    const run = createSseRun("r1", controller.signal);
    expect(run.send("step.started", { stepId: "a", label: "A" })).toBe(true);

    controller.abort();

    expect(run.isClosed).toBe(true);
    expect(run.send("response.delta", { text: "x" })).toBe(false);
    expect(run.lastSeq).toBe(1);
  });
});

describe("sseFailureResponse", () => {
  it("returns a stream holding a single run.failed", async () => {
    const res = sseFailureResponse("r9", "invalid_request", "briefing: The briefing is empty");
    expect(res.headers.get("content-type")).toContain("text/event-stream");

    const events = await collect(readRunEvents(res.body!));
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      runId: "r9",
      seq: 1,
      type: "run.failed",
      payload: { code: "invalid_request", retryable: false },
    });
  });
});