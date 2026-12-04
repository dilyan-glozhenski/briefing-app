"use client";

import { useCallback, useRef, useState } from "react";
import { useRun } from "@/hooks/useRun";
import type { AnalysisStep, Priority, RunEvent, RunError } from "@/lib/contract/types";

const noPriorities = (): RunError => ({
  code: "no_priorities",
  message: "The analysis finished without proposing any priorities. Please try again.",
  retryable: true,
});

export function useAnalysis() {
  const { status, error, runId, start, stop, reset: resetRun } = useRun();
  const [steps, setSteps] = useState<AnalysisStep[]>([]);
  const [priorities, setPriorities] = useState<Priority[]>([]);
  const proposedCount = useRef(0);

  const handleEvent = useCallback((event: RunEvent) => {
    switch (event.type) {
      case "step.started": {
        const { stepId, label } = event.payload;
        setSteps((prev) =>
          prev.some((s) => s.id === stepId)
            ? prev.map((s) => (s.id === stepId ? { ...s, label, status: "running" } : s))
            : [...prev, { id: stepId, label, status: "running" }],
        );
        break;
      }
      case "step.completed": {
        const { stepId, summary } = event.payload;
        setSteps((prev) =>
          prev.some((s) => s.id === stepId)
            ? prev.map((s) => (s.id === stepId ? { ...s, status: "done", summary } : s))
            : [...prev, { id: stepId, label: stepId, status: "done", summary }],
        );
        break;
      }
      case "priorities.proposed":
        proposedCount.current = event.payload.priorities.length;
        setPriorities(event.payload.priorities);
        break;
      default:
        break; // response.delta is not used here; terminal events are handled by useRun
    }
  }, []);

  /** Starts a new analysis. Clears earlier steps and priorities (including the user's edits). */
  const analyze = useCallback(
    (briefing: string) => {
      proposedCount.current = 0;
      setSteps([]);
      setPriorities([]);
      return start({
        url: "/api/analyze",
        body: { briefing },
        onEvent: handleEvent,
        // The contract says analysis ends with priorities; completing without them is a failure.
        validateCompleted: () => (proposedCount.current > 0 ? null : noPriorities()),
      });
    },
    [start, handleEvent],
  );

  const reset = useCallback(() => {
    resetRun();
    proposedCount.current = 0;
    setSteps([]);
    setPriorities([]);
  }, [resetRun]);

  return { status, error, runId, steps, priorities, setPriorities, analyze, stop, reset };
}