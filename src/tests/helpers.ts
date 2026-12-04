export const enc = new TextEncoder();

export const evt = (runId: string, seq: number, type: string, payload: object = {}) => ({
  runId,
  seq,
  type,
  payload,
});


export const sse = (event: object) => `data: ${JSON.stringify(event)}\n\n`;

export function streamOf(chunks: (string | Uint8Array)[], error?: Error): ReadableStream<Uint8Array> {
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i < chunks.length) {
        const chunk = chunks[i++];
        controller.enqueue(typeof chunk === "string" ? enc.encode(chunk) : chunk);
      } else if (error) {
        controller.error(error);
      } else {
        controller.close();
      }
    },
  });
}

export function sseResponse(
  chunks: string[],
  init: { status?: number; contentType?: string; error?: Error } = {},
): Response {
  return new Response(streamOf(chunks, init.error), {
    status: init.status ?? 200,
    headers: { "Content-Type": init.contentType ?? "text/event-stream" },
  });
}

export function hangingResponse(chunks: string[], signal: AbortSignal): Response {
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(enc.encode(chunk));
      signal.addEventListener("abort", () => controller.error(new DOMException("Aborted", "AbortError")));
    },
  });
  return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
}

export async function collect<T>(iterable: AsyncIterable<T>): Promise<T[]> {
  const out: T[] = [];
  for await (const item of iterable) out.push(item);
  return out;
}
