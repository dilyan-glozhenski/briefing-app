import { createLlmClient } from "@/lib/llm/client";
import type { LlmMessage } from "@/lib/llm/prompts";

const MAX_OUTPUT_TOKENS = 3000;

export type StreamCompletionOptions = {
  messages: LlmMessage[];
  signal?: AbortSignal;
};

/** Throws provider errors; aborting `signal` stops the request. */
export async function* streamCompletion({ messages, signal }: StreamCompletionOptions): AsyncGenerator<string> {
  const { client, model } = createLlmClient();

  const stream = await client.chat.completions.create(
    { model, messages, stream: true, max_completion_tokens: MAX_OUTPUT_TOKENS },
    { signal },
  );

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}