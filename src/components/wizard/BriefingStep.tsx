import { AnalysisProgress } from "@/components/wizard/AnalysisProgress";
import type { AnalysisStep, RunError, RunStatus } from "@/lib/contract/types";
import { wordCount } from "@/lib/functions";


type Props = {
  value: string;
  onChange: (value: string) => void;
  onLoadExample: () => void;
  onAnalyze: () => void;
  /** Status of the analysis run. */
  status: RunStatus;
  steps: AnalysisStep[];
  error: RunError | null;
  onRetry?: () => void;
  minWords?: number;
  maxChars?: number;
};



export function BriefingStep({
  value,
  onChange,
  onLoadExample,
  onAnalyze,
  status,
  steps,
  error,
  onRetry,
  minWords = 10,
  maxChars = 20000,
}: Props) {
  const locked = status === "running";
  const words = wordCount(value);
  const tooShort = words < minWords;
  const showShortHint = !locked && value.trim().length > 0 && tooShort;
  const failed = status === "failed" || status === "interrupted";

  return (
    <>
      <section className="w card stack">
        <div className="row">
          <label htmlFor="briefing" style={{ fontWeight: 600 }}>
            Country briefing
          </label>
          <button type="button" className="btn-secondary" onClick={onLoadExample} disabled={locked}>
            Load example
          </button>
        </div>

        <textarea
          id="briefing"
          className="textarea"
          style={{ height: 190 }}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          maxLength={maxChars}
          disabled={locked}
          placeholder="Paste or write a country briefing…"
          aria-describedby="briefing-meta"
        />

        <div className="row">
          <span id="briefing-meta" className="muted">
            {words} {words === 1 ? "word" : "words"}
            {showShortHint && ` \u00B7 add a little more detail (at least ${minWords} words)`}
          </span>
          <button type="button" className="btn" onClick={onAnalyze} disabled={locked || tooShort}>
            {locked ? "Analyzing\u2026" : "Analyze briefing"}
          </button>
        </div>
      </section>

      <AnalysisProgress steps={steps} status={status} />

      {failed && error && (
        <div className="w banner-error" role="alert">
          <div className="row">
            <span>{error.message}</span>
            {error.retryable && onRetry && (
              <button type="button" className="btn-secondary" onClick={onRetry}>
                Retry
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
