"use client";

import { useEffect, useRef, useState } from "react";

type Props = { text: string; disabled?: boolean };

export function CopyButton({ text, disabled = false }: Props) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch {
      setState("error"); // clipboard can be blocked (permissions / insecure context)
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2000);
  }

  return (
    <>
      <button type="button" className="btn-secondary" onClick={copy} disabled={disabled || !text}>
        {state === "copied" ? "Copied" : state === "error" ? "Copy failed" : "Copy"}
      </button>
      <span className="sr-only" role="status">
        {state === "copied" ? "Copied to clipboard" : state === "error" ? "Copy failed" : ""}
      </span>
    </>
  );
}