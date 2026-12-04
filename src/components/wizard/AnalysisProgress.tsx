import type { AnalysisStep, RunStatus } from "@/lib/contract/types";

type Props = {
  steps: AnalysisStep[];
  status: RunStatus;
};

type Shown = "pending" | "running" | "done" | "unfinished";

const LABEL: Record<Shown, string> = {
  pending: "Waiting",
  running: "In progress",
  done: "Done",
  unfinished: "Did not finish",
};

function shownStatus(step: AnalysisStep, runStatus: RunStatus): Shown {
  if (step.status === "running" && runStatus !== "running") return "unfinished";
  return step.status;
}

function Icon({ shown }: { shown: Shown }) {
  if (shown === "done") return <>{"\u2713"}</>;
  if (shown === "running") return <span className="spinner" />;
  if (shown === "unfinished") return <>!</>;
  return <>{"\u25CB"}</>;
}

export function AnalysisProgress({ steps, status }: Props) {
  if (steps.length === 0) return null;

  return (
    <section className="w card stack" aria-labelledby="analysis-progress-title">
      <h2 id="analysis-progress-title">Analysis progress</h2>

      <ol className="progress-list" aria-live="polite">
        {steps.map((step) => {
          const shown = shownStatus(step, status);
          return (
            <li key={step.id} className="progress-item">
              <span className="progress-icon" aria-hidden="true">
                <Icon shown={shown} />
              </span>
              <div>
                <strong className={shown === "running" ? "is-running" : undefined}>{step.label}</strong>
                <span className="sr-only">: {LABEL[shown]}</span>
                <div className="muted">{shown === "done" && step.summary ? step.summary : LABEL[shown]}</div>
              </div>
            </li>
          );
        })}
      </ol>

      {status === "running" && (
        <div className="muted">Drafting priorities will follow, then you review them.</div>
      )}
    </section>
  );
}
