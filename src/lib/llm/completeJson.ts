import { createLlmClient } from "@/lib/llm/client";
import type { LlmMessage } from "@/lib/llm/prompts";

export type JsonSchemaFormat = {
  name: string;
  strict: boolean;
  schema: Record<string, unknown>;
};

type Options = {
  messages: LlmMessage[];
  jsonSchema: JsonSchemaFormat;
  signal?: AbortSignal;
  maxTokens?: number;
};

export async function completeJson({ messages, jsonSchema, signal, maxTokens = 400 }: Options): Promise<string> {
  const { client, model } = createLlmClient();

  const completion = await client.chat.completions.create(
    {
      model,
      messages,
      response_format: { type: "json_schema", json_schema: jsonSchema },
      max_completion_tokens: maxTokens,
    },
    { signal },
  );

  return completion.choices[0]?.message?.content ?? "";
}