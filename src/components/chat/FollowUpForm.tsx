"use client";

import { useState, type FormEvent } from "react";

type Props = {
  onSend: (text: string) => void;
  disabled?: boolean;
  suggestions?: string[];
};

const DEFAULT_SUGGESTIONS = ["Shorten", "Add risks", "Prioritise by timeline"];

export function FollowUpForm({ onSend, disabled = false, suggestions = DEFAULT_SUGGESTIONS }: Props) {
  const [value, setValue] = useState("");

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    send(value);
  }

  return (
    <section className="w card stack" style={{ opacity: disabled ? 0.75 : 1 }}>
      <label htmlFor="followup" style={{ fontWeight: 600 }}>
        Ask a follow-up
      </label>

      <form className="row" onSubmit={handleSubmit}>
        <input
          id="followup"
          className="input"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={disabled}
          placeholder={disabled ? "Available when the answer finishes" : "e.g. Make this shorter for a minister"}
        />
        <button type="submit" className="btn" disabled={disabled || value.trim().length === 0}>
          Send
        </button>
      </form>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {suggestions.map((s) => (
          <button key={s} type="button" className="btn-secondary" disabled={disabled} onClick={() => send(s)}>
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
