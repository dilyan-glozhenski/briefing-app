import { z } from "zod";

export const MAX_BRIEFING_CHARS = 20_000;
export const MAX_PRIORITIES = 20;
export const MAX_MESSAGES = 50;

const runIdSchema = z.string().min(1).max(128);
const briefingSchema = z
  .string()
  .trim()
  .min(1, "The briefing is empty")
  .max(MAX_BRIEFING_CHARS, `The briefing is longer than ${MAX_BRIEFING_CHARS} characters`);

export const prioritySchema = z.object({
  id: z.string().min(1).max(128),
  text: z.string().trim().min(1, "A priority is empty").max(500),
});

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1, "A message is empty").max(MAX_BRIEFING_CHARS),
});

// ---- Requests --------------------------------------------------------------

export const analyzeRequestSchema = z.object({
  runId: runIdSchema,
  briefing: briefingSchema,
});

export const generateRequestSchema = z
  .object({
    runId: runIdSchema,
    briefing: briefingSchema,
    priorities: z.array(prioritySchema).min(1, "Add at least one priority").max(MAX_PRIORITIES),
    messages: z.array(chatMessageSchema).min(1, "messages must not be empty").max(MAX_MESSAGES),
  })
  .refine((v) => v.messages.length > 0 && v.messages[v.messages.length - 1].role === "user", {
    message: "The last message must be from the user",
    path: ["messages"],
  });


export function firstIssueMessage(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return "Invalid request";
  const path = issue.path.join(".");
  return path ? `${path}: ${issue.message}` : issue.message;
}

// ---- SSE events ------------------------------------------------------------

const base = {
  runId: z.string().min(1),
  seq: z.number().int().positive(),
};

const looseId = z.object({ id: z.string(), text: z.string() });

export const runEventSchema = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("step.started"),
    payload: z.object({ stepId: z.string(), label: z.string() }),
  }),
  z.object({
    ...base,
    type: z.literal("step.completed"),
    payload: z.object({ stepId: z.string(), summary: z.string() }),
  }),
  z.object({
    ...base,
    type: z.literal("priorities.proposed"),
    payload: z.object({ priorities: z.array(looseId) }),
  }),
  z.object({
    ...base,
    type: z.literal("response.delta"),
    payload: z.object({ text: z.string() }),
  }),
  z.object({
    ...base,
    type: z.literal("run.completed"),
    payload: z.object({}),
  }),
  z.object({
    ...base,
    type: z.literal("run.failed"),
    payload: z.object({ code: z.string(), message: z.string(), retryable: z.boolean() }),
  }),
]);


export function parseRunEvent(value: unknown) {
  const result = runEventSchema.safeParse(value);
  return result.success ? result.data : null;
}