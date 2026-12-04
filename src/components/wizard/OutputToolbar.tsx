// components/wizard/OutputToolbar.tsx
import { CopyButton } from "@/components/ui/CopyButton";
import type { RunStatus } from "@/lib/contract/types";

type Props = {
  status: RunStatus;
  text: string;
  onStop: () => void;
  onRegenerate: () => void;
};

const STATUS_LABEL: Record<RunStatus, string> = {
  idle: "",
  running: "Generating\u2026",
  completed: "Done",
  failed: "Response incomplete",
  interrupted: "Response incomplete",
  stopped: "Stopped",
};

export function OutputToolbar({ status, text, onStop, onRegenerate }: Props) {
  const running = status === "running";
  // After failed / interrupted the banner offers Retry, so Regenerate is only for finished or stopped runs.
  const canRegenerate = status === "completed" || status === "stopped";

  return (
    <div className="row">
      <span className="muted" aria-live="polite">
        {STATUS_LABEL[status]}
      </span>
      <span style={{ display: "flex", gap: 8 }}>
        {running && (
          <button type="button" className="btn-secondary" onClick={onStop}>
            Stop
          </button>
        )}
        <CopyButton text={text} />
        {canRegenerate && (
          <button type="button" className="btn-secondary" onClick={onRegenerate}>
            Regenerate
          </button>
        )}
      </span>
    </div>
  );
}
