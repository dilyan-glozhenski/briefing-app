"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RunError, RunEvent, RunStatus } from "../lib/contract/types";
import { newRunId } from "../lib/functions";
import { runStream, type RunOutcome } from "../lib/sse/runStream";

export type StartOptions = {
  url: string;
  body: Record<string, unknown>;
  onEvent: (event: RunEvent) => void;
  validateCompleted?: () => RunError | null;
};

export function useRun() {
  const [status, setStatus] = useState<RunStatus>("idle");
  const [error, setError] = useState<RunError | null>(null);
  const [runId, setRunId] = useState<string | null>(null);

  const controllerRef = useRef<AbortController | null>(null);
  const currentRunRef = useRef<string | null>(null);

  const start = useCallback(async (options: StartOptions): Promise<RunOutcome> => {
    // A new run replaces the previous one: abort it and make its late results irrelevant.
    controllerRef.current?.abort();

    const id = newRunId(); // new id for every request, retries included
    const controller = new AbortController();
    controllerRef.current = controller;
    currentRunRef.current = id;

    setRunId(id);
    setStatus("running");
    setError(null);

    const outcome = await runStream({
      url: options.url,
      body: options.body,
      runId: id,
      signal: controller.signal,
      validateCompleted: options.validateCompleted,
      onEvent: (event) => {
        if (currentRunRef.current === id) options.onEvent(event);
      },
    });

    if (currentRunRef.current === id) {
      setStatus(outcome.status);
      setError("error" in outcome ? outcome.error : null);
    }
    return outcome;
  }, []);

  /** User pressed Stop. Ends as "stopped", not as an error. */
  const stop = useCallback(() => {
    controllerRef.current?.abort();
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    currentRunRef.current = null;
    setStatus("idle");
    setError(null);
    setRunId(null);
  }, []);

  useEffect(
    () => () => {
      currentRunRef.current = null;
      controllerRef.current?.abort();
    },
    [],
  );

  return { status, error, runId, start, stop, reset };
}