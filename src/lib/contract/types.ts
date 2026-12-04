import type { z } from "zod";
import type { runEventSchema } from "@/lib/contract/schemas";

export type Priority = { id: string; text: string };
export type ChatMessage = { role: "user" | "assistant"; content: string };

export type AnalyzeRequest = { runId: string; briefing: string };
export type GenerateRequest = {
  runId: string;
  briefing: string;
  priorities: Priority[];
  messages: ChatMessage[];
};

// Derived from the schema so types and runtime validation can never drift apart.
export type RunEvent = z.infer<typeof runEventSchema>;
export type RunEventType = RunEvent["type"];
export type EventPayload<T extends RunEventType> = Extract<RunEvent, { type: T }>["payload"];

// UI-only ------------------------------------------------------------------

export type Phase = "briefing" | "analyzing" | "reviewing" | "generating";

export type RunStatus = "idle" | "running" | "completed" | "failed" | "interrupted" | "stopped";

export type RunError = { code: string; message: string; retryable: boolean };

export type AnalysisStep = {
  id: string;
  label: string;
  status: "pending" | "running" | "done";
  summary?: string;
};