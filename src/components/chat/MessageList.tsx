import { StreamingMarkdown } from "@/components/chat/StreamingMarkdown";
import type { ChatMessage } from "@/lib/contract/types";

export function MessageList({ messages }: { messages: ChatMessage[] }) {
  if (messages.length === 0) return null;

  return (
    <section className="w conversation" aria-label="Conversation">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <div key={i} className="bubble bubble-user">
            {m.content}
          </div>
        ) : (
          <div key={i} className="card bubble-assistant">
            <StreamingMarkdown text={m.content} />
          </div>
        ),
      )}
    </section>
  );
}