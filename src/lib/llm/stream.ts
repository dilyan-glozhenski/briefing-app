import OpenAI from "openai";
import { getLlmConfig } from "@/lib/llm/config";
import type { LlmMessage } from "@/lib/llm/prompts";

const MAX_OUTPUT_TOKENS = 3000;
const REQUEST_TIMEOUT_MS = 120_000;

export type StreamCompletionOptions = {
  messages: LlmMessage[];
  signal?: AbortSignal;
};

/** Yields the model's text deltas. Throws provider errors; aborting `signal` stops the request. */
export async function* streamCompletion({ messages, signal }: StreamCompletionOptions): AsyncGenerator<string> {
  const { apiKey, model } = getLlmConfig();
  const client = new OpenAI({ apiKey, timeout: REQUEST_TIMEOUT_MS });

  const stream = await client.chat.completions.create(
    {
      model,
      messages,
      stream: true,
      max_completion_tokens: MAX_OUTPUT_TOKENS,
    },
    { signal },
  );

  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta?.content;
    if (text) yield text;
  }
}