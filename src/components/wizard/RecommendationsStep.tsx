import { FollowUpForm } from "@/components/chat/FollowUpForm";
import { MessageList } from "@/components/chat/MessageList";
import { StreamingMarkdown } from "@/components/chat/StreamingMarkdown";
import { OutputToolbar } from "@/components/wizard/OutputToolbar";
import { RunStatusBanner } from "@/components/wizard/RunStatusBanner";
import type { ChatMessage, RunError, RunStatus } from "@/lib/contract/types";

type Props = {
  text: string;
  status: RunStatus;
  error: RunError | null;
  messages: ChatMessage[];
  onStop: () => void;
  onRegenerate: () => void;
  onRetry: () => void;
  onSendFollowUp: (text: string) => void;
};

export function RecommendationsStep({
  text,
  status,
  error,
  messages,
  onStop,
  onRegenerate,
  onRetry,
  onSendFollowUp,
}: Props) {
  const running = status === "running";
  const showAnswer = status !== "idle" || text.length > 0;

  return (
    <>
      <RunStatusBanner status={status} error={error} onRetry={onRetry} />

      <MessageList messages={messages} />

      {showAnswer && (
        <section className="w card stack" aria-label="Recommendations">
          <OutputToolbar status={status} text={text} onStop={onStop} onRegenerate={onRegenerate} />
          {text ? (
            <StreamingMarkdown text={text} isStreaming={running} />
          ) : (
            running && <div className="muted">Waiting for the first words{"\u2026"}</div>
          )}
        </section>
      )}

      {/* Follow-ups only make sense once an answer is complete. */}
      <FollowUpForm onSend={onSendFollowUp} disabled={status !== "completed"} />
    </>
  );
}
