import OpenAI from "openai";
import { getLlmConfig } from "@/lib/llm/config";

const REQUEST_TIMEOUT_MS = 120_000;

export function createLlmClient() {
  const { apiKey, model } = getLlmConfig();
  return { client: new OpenAI({ apiKey, timeout: REQUEST_TIMEOUT_MS }), model };
}