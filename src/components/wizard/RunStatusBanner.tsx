import type { RunError, RunStatus } from "@/lib/contract/types";

type Props = {
  status: RunStatus;
  error: RunError | null;
  onRetry?: () => void;
};

export function RunStatusBanner({ status, error, onRetry }: Props) {
  if (status !== "failed" && status !== "interrupted") return null;

  const message = error?.message ?? "Something went wrong while generating.";
  const retryable = error ? error.retryable : true; // interruptions are always worth retrying

  return (
    <div className="w banner-error" role="alert">
      <div className="row">
        <span>{message}</span>
        {retryable && onRetry && (
          <button type="button" className="btn-secondary" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    </div>
  );
}
