"use client";

/**
 * A poll's answers, one to a row: two to start with, up to six. Enter
 * moves on to the next row, adding it if need be, so a question can be
 * typed without reaching for anything.
 */

import { Plus, X } from "lucide-react";
import { useRef, useState } from "react";

const LEAST = 2;
const MOST = 6;

export function AnswerRows({ name, error }: { name: string; error?: string }) {
  // Keys, not positions, so removing the second answer does not hand its
  // words to the third.
  const next = useRef(LEAST);
  const [rows, setRows] = useState<number[]>(() => Array.from({ length: LEAST }, (_, i) => i));
  const inputs = useRef(new Map<number, HTMLInputElement>());
  const wanted = useRef<number | null>(null);

  function add() {
    const key = next.current++;
    wanted.current = key;
    setRows((r) => [...r, key]);
  }

  return (
    <fieldset className="space-y-2">
      <legend className="pick-label">Answers</legend>
      {rows.map((key, index) => (
        <div key={key} className="flex items-center gap-2">
          <input
            ref={(node) => {
              if (!node) {
                inputs.current.delete(key);
                return;
              }
              inputs.current.set(key, node);
              if (wanted.current === key) {
                wanted.current = null;
                node.focus();
              }
            }}
            name={name}
            required={index < LEAST}
            autoComplete="off"
            aria-label={`Answer ${index + 1}`}
            placeholder={`Answer ${index + 1}`}
            className="min-w-0 flex-1 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-[13px]
                       text-ink transition-colors placeholder:text-ink-3 hover:border-line-strong
                       focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              const after = rows[index + 1];
              if (after !== undefined) inputs.current.get(after)?.focus();
              else if (event.currentTarget.value.trim() && rows.length < MOST) add();
            }}
          />
          {rows.length > LEAST && (
            <button type="button" className="quick" aria-label={`Remove answer ${index + 1}`}
                    onClick={() => setRows((r) => r.filter((k) => k !== key))}>
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
        </div>
      ))}
      {rows.length < MOST && (
        <button type="button" className="quick inline-flex items-center gap-1" onClick={add}>
          <Plus className="h-3 w-3" aria-hidden />
          Add an answer
        </button>
      )}
      {error && <p className="text-[12px]" style={{ color: "var(--ruby)" }}>{error}</p>}
    </fieldset>
  );
}
