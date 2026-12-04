"use client";

import { memo, useDeferredValue } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  text: string;
  isStreaming?: boolean;
};

function StreamingMarkdownBase({ text, isStreaming = false }: Props) {
  // Lets React skip intermediate renders when deltas arrive faster than it can paint.
  const deferred = useDeferredValue(text);

  return (
    <div className="markdown" aria-live="polite" aria-busy={isStreaming}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml // raw HTML in the model output is never rendered
        components={{
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
        }}
      >
        {deferred}
      </ReactMarkdown>
      {isStreaming && <span className="stream-cursor" aria-hidden="true" />}
    </div>
  );
}

export const StreamingMarkdown = memo(StreamingMarkdownBase);