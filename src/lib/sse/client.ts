import type { RunEvent } from "../contract/types";
import { parseRunEvent } from "../contract/schemas";

function normalizeNewlines(buffer: string): string {
  const trailingCR = buffer.endsWith("\r");
  const body = (trailingCR ? buffer.slice(0, -1) : buffer).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  return trailingCR ? body + "\r" : body;
}

function extractData(block: string): string | null {
  const dataLines: string[] = [];
  for (const line of block.split("\n")) {
    if (line === "data") dataLines.push("");
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
    // comments (":"), event:, id:, retry: are ignored
  }
  return dataLines.length > 0 ? dataLines.join("\n") : null;
}

/** Yields the `data` string of every complete SSE event. An incomplete trailing event is dropped. */
export async function* readSseData(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer = normalizeNewlines(buffer + decoder.decode(value, { stream: true }));

      let index: number;
      while ((index = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        const data = extractData(block);
        if (data !== null) yield data;
      }
    }
  } finally {
    // Runs on normal end, on error, and when the consumer stops early: closes the connection.
    try {
      await reader.cancel();
    } catch {
      /* ignore */
    }
  }
}

/** Parses and validates events. Malformed JSON or events that break the contract are skipped. */
export async function* readRunEvents(body: ReadableStream<Uint8Array>): AsyncGenerator<RunEvent> {
  for await (const data of readSseData(body)) {
    let json: unknown;
    try {
      json = JSON.parse(data);
    } catch {
      continue;
    }
    const event = parseRunEvent(json);
    if (event) yield event;
  }
}