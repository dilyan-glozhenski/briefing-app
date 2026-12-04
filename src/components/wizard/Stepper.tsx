import { Fragment } from "react";
import type { Phase } from "@/lib/contract/types";

const STEPS = ["Briefing", "Priorities", "Recommendations"];

function activeIndex(phase: Phase): number {
  if (phase === "reviewing") return 1;
  if (phase === "generating") return 2;
  return 0; // "briefing" and "analyzing"
}

export function Stepper({ phase }: { phase: Phase }) {
  const active = activeIndex(phase);

  return (
    <nav className="w stepper" aria-label="Progress">
      {STEPS.map((label, i) => {
        const isDone = i < active;
        const isActive = i === active;
        const dotClass = isDone ? "step-dot is-done" : isActive ? "step-dot is-active" : "step-dot";

        return (
          <Fragment key={label}>
            {i > 0 && <i className="step-line" aria-hidden="true" />}
            <div aria-current={isActive ? "step" : undefined} style={{ display: "flex", alignItems: "center" }}>
              <span className={dotClass} aria-hidden="true">
                {isDone ? "\u2713" : String(i + 1)}
              </span>
              <span>{label}</span>
            </div>
          </Fragment>
        );
      })}
    </nav>
  );
}
