"use client";

import { useCallback, useRef, useState } from "react";
import { useRun } from "@/hooks/useRun";
import type { ChatMessage, Priority, RunError, RunEvent } from "@/lib/contract/types";

const emptyResponse = (): RunError => ({
  code: "empty_response",
  message: "The model returned no text. Please try again.",
  retryable: true,
});

const INITIAL_INSTRUCTION = "Generate recommendations based on the approved priorities.";

export function useGeneration() {
  const { status, error, runId, start, stop, reset: resetRun } = useRun();

  const [text, setText] = useState("");
  const [history, setHistory] = useState<ChatMessage[]>([]);

  const textRef = useRef("");
  const historyRef = useRef<ChatMessage[]>([]);
  const contextRef = useRef<{ briefing: string; priorities: Priority[] } | null>(null);

  const commitHistory = useCallback((next: ChatMessage[]) => {
    historyRef.current = next;
    setHistory(next);
  }, []);

  const handleEvent = useCallback((event: RunEvent) => {
    if (event.type === "response.delta") {
      textRef.current += event.payload.text;
      setText(textRef.current);
    }
    // terminal events are handled by useRun
  }, []);

  /** Sends the current history as a new run. Clears the active answer first (a retry replaces partial text). */
  const run = useCallback(() => {
    const context = contextRef.current;
    if (!context) throw new Error("useGeneration: call generate() before running.");

    textRef.current = "";
    setText("");

    return start({
      url: "/api/generate",
      body: { briefing: context.briefing, priorities: context.priorities, messages: historyRef.current },
      onEvent: handleEvent,
      validateCompleted: () => (textRef.current.trim().length > 0 ? null : emptyResponse()),
    });
  }, [start, handleEvent]);

  /** First generation from the approved priorities. Starts a fresh conversation. */
  const generate = useCallback(
    (briefing: string, priorities: Priority[]) => {
      contextRef.current = { briefing, priorities };
      commitHistory([{ role: "user", content: INITIAL_INSTRUCTION }]);
      return run();
    },
    [commitHistory, run],
  );

  /** Follow-up question. Only valid once the current answer is complete. */
  const sendFollowUp = useCallback(
    (question: string) => {
      const trimmed = question.trim();
      if (!trimmed || status !== "completed" || textRef.current.trim().length === 0) return;

      commitHistory([
        ...historyRef.current,
        { role: "assistant", content: textRef.current },
        { role: "user", content: trimmed },
      ]);
      return run();
    },
    [status, commitHistory, run],
  );

  /** Regenerate / Retry: run the same history again. */
  const regenerate = useCallback(() => {
    if (!contextRef.current) return;
    return run();
  }, [run]);

  /** Back to a blank state (e.g. the user changed priorities or started over). */
  const reset = useCallback(() => {
    resetRun();
    textRef.current = "";
    setText("");
    contextRef.current = null;
    commitHistory([]);
  }, [resetRun, commitHistory]);

  return {
    status,
    error,
    runId,
    text,
    /** History to show above the active answer (the hidden initial instruction is skipped). */
    messages: history.slice(1),
    generate,
    sendFollowUp,
    regenerate,
    stop,
    reset,
  };
}