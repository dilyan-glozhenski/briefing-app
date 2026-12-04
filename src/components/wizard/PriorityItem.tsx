"use client";

import { useEffect, useRef } from "react";

type Props = {
  index: number; // zero-based position in the list
  total: number;
  value: string;
  onChange: (value: string) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  /** Focus the input when this becomes true (used for a newly added row). */
  focusOnMount?: boolean;
  maxLength?: number;
};

export function PriorityItem({
  index,
  total,
  value,
  onChange,
  onMoveUp,
  onMoveDown,
  onRemove,
  focusOnMount = false,
  maxLength = 200,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const n = index + 1;

  useEffect(() => {
    if (focusOnMount) inputRef.current?.focus();
  }, [focusOnMount]);

  return (
    <li className="priority-item">
      <span className="priority-num" aria-hidden="true">
        {n}
      </span>

      <input
        ref={inputRef}
        className="input"
        aria-label={`Priority ${n}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder="Describe a priority…"
      />

      <button
        type="button"
        className="btn-secondary btn-icon"
        onClick={onMoveUp}
        disabled={index === 0}
        aria-label={`Move priority ${n} up`}
      >
        {"\u2191"}
      </button>
      <button
        type="button"
        className="btn-secondary btn-icon"
        onClick={onMoveDown}
        disabled={index === total - 1}
        aria-label={`Move priority ${n} down`}
      >
        {"\u2193"}
      </button>
      <button type="button" className="btn-secondary" onClick={onRemove} aria-label={`Remove priority ${n}`}>
        Remove
      </button>
    </li>
  );
}
