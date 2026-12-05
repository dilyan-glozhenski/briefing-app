import { mapLlmError } from "@/lib/llm/errors";
import { buildChatMessages, type GenerateInput, type LlmMessage } from "@/lib/llm/prompts";
import { streamCompletion } from "@/lib/llm/stream";
import type { SseRun } from "@/lib/sse/server";

type RunLike = Pick<SseRun, "send" | "complete" | "fail" | "isClosed">;

type Deps = {
  stream: (options: { messages: LlmMessage[]; signal?: AbortSignal }) => AsyncIterable<string>;
};

export async function runGeneration(
  run: RunLike,
  input: GenerateInput,
  signal: AbortSignal,
  deps: Deps = { stream: streamCompletion },
): Promise<void> {
  let hasText = false;

  try {
    const messages = buildChatMessages(input);

    for await (const delta of deps.stream({ messages, signal })) {
      if (run.isClosed) return; // client left: stops reading, which cancels the model request
      if (delta.trim().length > 0) hasText = true;
      run.send("response.delta", { text: delta });
    }

    if (run.isClosed) return;

    // A successful generation must have non-empty text.
    if (!hasText) {
      run.fail("empty_response", "The model returned no text. Please try again.", true);
      return;
    }
    run.complete();
  } catch (err) {
    if (signal.aborted || run.isClosed) return; // user stopped or disconnected: not an error
    const error = mapLlmError(err);
    const detail = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    console.error(`[generate] ${error.code} (${detail})`); // server log only, never sent to the client
    run.fail(error.code, error.message, error.retryable);
  }
}