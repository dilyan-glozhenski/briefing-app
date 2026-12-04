import { describe, expect, it } from "vitest";
import {
  analyzeRequestSchema,
  firstIssueMessage,
  generateRequestSchema,
  MAX_BRIEFING_CHARS,
  parseRunEvent,
} from "../lib/contract/schemas";

const validGenerate = {
  runId: "r1",
  briefing: "A briefing",
  priorities: [{ id: "p1", text: "First" }],
  messages: [{ role: "user", content: "Generate recommendations" }],
};

describe("analyzeRequestSchema", () => {
  it("accepts a valid body and trims the briefing", () => {
    const result = analyzeRequestSchema.safeParse({ runId: "r1", briefing: "  hello  " });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.briefing).toBe("hello");
  });

  it("rejects an empty briefing, a missing runId and an oversized briefing", () => {
    expect(analyzeRequestSchema.safeParse({ runId: "r1", briefing: "   " }).success).toBe(false);
    expect(analyzeRequestSchema.safeParse({ briefing: "x" }).success).toBe(false);
    expect(
      analyzeRequestSchema.safeParse({ runId: "r1", briefing: "x".repeat(MAX_BRIEFING_CHARS + 1) }).success,
    ).toBe(false);
  });
});

describe("generateRequestSchema", () => {
  it("accepts a valid body", () => {
    expect(generateRequestSchema.safeParse(validGenerate).success).toBe(true);
  });

  it("requires at least one priority and at least one message", () => {
    expect(generateRequestSchema.safeParse({ ...validGenerate, priorities: [] }).success).toBe(false);
    expect(generateRequestSchema.safeParse({ ...validGenerate, messages: [] }).success).toBe(false);
  });

  it("requires the last message to be from the user", () => {
    const result = generateRequestSchema.safeParse({
      ...validGenerate,
      messages: [
        { role: "user", content: "Q" },
        { role: "assistant", content: "A" },
      ],
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(firstIssueMessage(result.error)).toContain("last message");
  });

  it("rejects an invalid role and an empty priority text", () => {
    expect(
      generateRequestSchema.safeParse({ ...validGenerate, messages: [{ role: "system", content: "x" }] }).success,
    ).toBe(false);
    expect(
      generateRequestSchema.safeParse({ ...validGenerate, priorities: [{ id: "p1", text: "  " }] }).success,
    ).toBe(false);
  });
});

describe("parseRunEvent", () => {
  const samples = [
    { runId: "r1", seq: 1, type: "step.started", payload: { stepId: "analyze", label: "Analyzing" } },
    { runId: "r1", seq: 2, type: "step.completed", payload: { stepId: "analyze", summary: "ok" } },
    { runId: "r1", seq: 3, type: "priorities.proposed", payload: { priorities: [{ id: "p1", text: "A" }] } },
    { runId: "r1", seq: 4, type: "response.delta", payload: { text: "Hi" } },
    { runId: "r1", seq: 5, type: "run.completed", payload: {} },
    { runId: "r1", seq: 6, type: "run.failed", payload: { code: "x", message: "m", retryable: true } },
  ];

  it.each(samples)("accepts $type", (sample) => {
    expect(parseRunEvent(sample)).not.toBeNull();
  });

  it("rejects bad seq, unknown type, missing payload fields and non-objects", () => {
    expect(parseRunEvent({ ...samples[3], seq: 0 })).toBeNull();
    expect(parseRunEvent({ ...samples[3], seq: 1.5 })).toBeNull();
    expect(parseRunEvent({ runId: "r1", seq: 1, type: "nope", payload: {} })).toBeNull();
    expect(parseRunEvent({ runId: "r1", seq: 1, type: "response.delta", payload: {} })).toBeNull();
    expect(parseRunEvent("text")).toBeNull();
    expect(parseRunEvent(null)).toBeNull();
  });
});