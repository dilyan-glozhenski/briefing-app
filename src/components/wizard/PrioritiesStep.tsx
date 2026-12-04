"use client";

import { useState } from "react";
import { PriorityItem } from "@/components/wizard/PriorityItem";
import type { Priority } from "@/lib/contract/types";
import { newPriorityId } from "@/lib/functions";

type Props = {
  priorities: Priority[];
  onChange: (priorities: Priority[]) => void;
  onBack: () => void;
  /** Called with the cleaned list: trimmed text, empty rows dropped. */
  onGenerate: (approved: Priority[]) => void;
  maxItems?: number;
};

export function PrioritiesStep({ priorities, onChange, onBack, onGenerate, maxItems = 10 }: Props) {
  const [focusId, setFocusId] = useState<string | null>(null);

  const approved = priorities
    .map((p) => ({ ...p, text: p.text.trim() }))
    .filter((p) => p.text.length > 0);
  const count = approved.length;
  const atMax = priorities.length >= maxItems;

  const update = (id: string, text: string) =>
    onChange(priorities.map((p) => (p.id === id ? { ...p, text } : p)));

  const remove = (id: string) => onChange(priorities.filter((p) => p.id !== id));

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= priorities.length) return;
    const next = [...priorities];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = () => {
    const id = newPriorityId();
    setFocusId(id);
    onChange([...priorities, { id, text: "" }]);
  };

  return (
    <>
      <section className="w card stack" aria-labelledby="priorities-title">
        <div>
          <h2 id="priorities-title">Review priorities</h2>
          <div className="muted" style={{ marginTop: 4 }}>
            Edit, reorder or remove. Only what you keep is used to generate recommendations.
          </div>
        </div>

        {priorities.length === 0 ? (
          <div className="muted">No priorities yet. Add at least one to continue.</div>
        ) : (
          <ul className="priority-list">
            {priorities.map((p, i) => (
              <PriorityItem
                key={p.id}
                index={i}
                total={priorities.length}
                value={p.text}
                onChange={(text) => update(p.id, text)}
                onMoveUp={() => move(i, -1)}
                onMoveDown={() => move(i, 1)}
                onRemove={() => remove(p.id)}
                focusOnMount={p.id === focusId}
              />
            ))}
          </ul>
        )}

        <div className="row">
          <button type="button" className="btn-secondary" onClick={add} disabled={atMax}>
            Add priority
          </button>
          <span className="muted" aria-live="polite">
            {atMax
              ? `Maximum of ${maxItems} reached`
              : count === 0
                ? "Add at least one priority"
                : `${count} ${count === 1 ? "priority" : "priorities"} will be used`}
          </span>
        </div>
      </section>

      <div className="w row">
        <button type="button" className="btn-secondary" onClick={onBack}>
          Back
        </button>
        <button type="button" className="btn" onClick={() => onGenerate(approved)} disabled={count === 0}>
          Generate recommendations
        </button>
      </div>
    </>
  );
}