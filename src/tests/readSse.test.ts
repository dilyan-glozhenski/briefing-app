import { describe, expect, it, vi } from "vitest";
import { readRunEvents, readSseData } from "../lib/sse/client";
import { collect, enc, evt, sse, streamOf } from "../tests/helpers";

describe("readSseData", () => {
  it("parses several events from one chunk", async () => {
    const data = await collect(readSseData(streamOf(["data: one\n\ndata: two\n\n"])));
    expect(data).toEqual(["one", "two"]);
  });

  it("handles an event split across chunks, even mid-JSON", async () => {
    const full = sse(evt("r1", 1, "response.delta", { text: "Hello" }));
    const cut = Math.floor(full.length / 2);
    const events = await collect(readRunEvents(streamOf([full.slice(0, cut), full.slice(cut)])));
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe("response.delta");
  });

  it("does not corrupt multi-byte characters split across chunks", async () => {
    const text = "Привет, мир 🌍";
    const bytes = enc.encode(sse(evt("r1", 1, "response.delta", { text })));
    const prefix = enc.encode(sse(evt("r1", 1, "response.delta", { text: "" })).split('"text":"')[0]).length;
    const cut = prefix + 1; // one byte into the first 2-byte Cyrillic letter
    const events = await collect(readRunEvents(streamOf([bytes.slice(0, cut), bytes.slice(cut)])));
    expect(events).toHaveLength(1);
    const first = events[0];
    expect(first.type === "response.delta" && first.payload.text).toBe(text);
  });

  it("handles CRLF line endings, including \\r and \\n arriving in different chunks", async () => {
    const data = await collect(readSseData(streamOf(["data: a\r\n\r\ndata: b\r", "\n\r\n"])));
    expect(data).toEqual(["a", "b"]);
  });

  it("joins multiple data lines, ignores comments and other fields", async () => {
    const data = await collect(
      readSseData(streamOf([": keep-alive\n\nevent: ping\nid: 7\ndata: first\ndata: second\n\n"])),
    );
    expect(data).toEqual(["first\nsecond"]);
  });

  it("drops an incomplete trailing event", async () => {
    const data = await collect(readSseData(streamOf(["data: complete\n\ndata: cut off"])));
    expect(data).toEqual(["complete"]);
  });
});

describe("readRunEvents", () => {
  it("skips malformed JSON and events that break the contract", async () => {
    const events = await collect(
      readRunEvents(
        streamOf([
          "data: {not json}\n\n",
          sse({ runId: "r1", seq: 0, type: "response.delta", payload: { text: "bad seq" } }),
          sse({ runId: "r1", seq: 1, type: "mystery", payload: {} }),
          sse(evt("r1", 2, "response.delta", { text: "ok" })),
        ]),
      ),
    );
    expect(events).toHaveLength(1);
    expect(events[0].seq).toBe(2);
  });

  it("cancels the underlying stream when the consumer stops early", async () => {
    const cancel = vi.fn();
    let sent = false;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (!sent) {
          sent = true;
          controller.enqueue(enc.encode(sse(evt("r1", 1, "run.completed"))));
        }
      },
      cancel,
    });

    for await (const _event of readRunEvents(body)) {
      break;
    }
    expect(cancel).toHaveBeenCalled();
  });
});
