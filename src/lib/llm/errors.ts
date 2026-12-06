import OpenAI from "openai";
import type { RunError } from "@/lib/contract/types";
import { MissingApiKeyError } from "@/lib/llm/config";

/** The model answered, but not in the shape we asked for (even after a retry). */
export class InvalidModelOutputError extends Error {
  constructor() {
    super("Model output failed validation");
    this.name = "InvalidModelOutputError";
  }
}

export function mapLlmError(err: unknown): RunError {
  if (err instanceof InvalidModelOutputError) {
    return {
      code: "invalid_model_output",
      message: "The AI service returned an unexpected answer. Please try again.",
      retryable: true,
    };
  }

  if (err instanceof MissingApiKeyError) {
    return { code: "llm_not_configured", message: "The AI service is not configured on the server.", retryable: false };
  }

  if (err instanceof OpenAI.APIConnectionError) {
    // includes connection timeouts
    return { code: "llm_unavailable", message: "Could not reach the AI service. Please try again.", retryable: true };
  }

  if (err instanceof OpenAI.APIError) {
    const status = err.status;

    if (status === 401 || status === 403) {
      return { code: "llm_auth", message: "The AI service rejected the server's credentials.", retryable: false };
    }
    if (status === 429) {
      if (err.code === "insufficient_quota") {
        return { code: "llm_quota", message: "The AI service quota has been used up.", retryable: false };
      }
      return { code: "rate_limited", message: "The AI service is busy. Please try again in a moment.", retryable: true };
    }
    if (status === 404) {
      return { code: "llm_model_not_found", message: "The configured AI model was not found.", retryable: false };
    }
    if (status === 400 || status === 422) {
      return { code: "llm_bad_request", message: "The AI service could not process this request.", retryable: false };
    }
    if (status === undefined || status === 408 || status === 409 || status >= 500) {
      // status is undefined when the stream fails after it has started
      return { code: "llm_unavailable", message: "The AI service had a problem. Please try again.", retryable: true };
    }
  }

  return { code: "llm_error", message: "Something went wrong while generating. Please try again.", retryable: false };
}