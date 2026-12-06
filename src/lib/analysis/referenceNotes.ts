import { readFile } from "node:fs/promises";
import path from "node:path";

const NOTES_PATH = path.join(process.cwd(), "data", "reference-notes.md");
const MAX_CHARS = 40_000; // keeps the prompt (and cost) bounded

export async function loadReferenceNotes(): Promise<string> {
  try {
    const text = await readFile(NOTES_PATH, "utf8");
    return text.length > MAX_CHARS ? text.slice(0, MAX_CHARS) : text;
  } catch {
    console.warn(`[analyze] could not read ${NOTES_PATH}; continuing without reference notes`);
    return "";
  }
}