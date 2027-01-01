"use client";

import { useState } from "react";

const STAR = "M12 2.5l2.95 6.25 6.8.85-5 4.7 1.3 6.8L12 17.75 5.95 21.1l1.3-6.8-5-4.7 6.8-.85z";

/* ---------- Read-only score ---------- */

export function Score({ value, className = "" }: { value: number; className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1 whitespace-nowrap font-bold tabular-nums ${className}`} role="img" aria-label={`${value} out of 5 stars`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="translate-y-[0.125em]"><path d={STAR} /></svg>
      <span aria-hidden="true">{value.toFixed(1)}</span>
    </span>
  );
}

/* ---------- Interactive rating ---------- */

export function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  // Holds what is being typed, so the field can be empty or incomplete mid-edit.
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <div className="-ml-1.5 inline-flex" role="group" aria-label={`Rating: ${value.toFixed(1)} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => {
          const fill = Math.max(0, Math.min(1, value - star + 1));
          return (
            <button
              key={star}
              type="button"
              className="group flex size-11 items-center justify-center rounded-md hover:bg-sunken"
              aria-label={`Set rating to ${star} stars`}
              onClick={() => { setDraft(null); onChange(star); }}
            >
              <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
                <path d={STAR} fill="var(--color-sunken)" stroke="var(--color-control)" strokeWidth="1.5" strokeLinejoin="round" />
                <path d={STAR} fill="var(--color-ink)" style={{ clipPath: `inset(0 ${(1 - fill) * 100}% 0 0)` }} />
              </svg>
            </button>
          );
        })}
      </div>
      <label className="flex items-center gap-2 font-semibold">
        Score
        <input
          className="input !w-20"
          type="number"
          min="0.5"
          max="5"
          step="0.5"
          required
          value={draft ?? value}
          onBlur={() => setDraft(null)}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            const next = event.currentTarget.valueAsNumber;
            if (Number.isFinite(next) && next >= 0.5 && next <= 5) {
              onChange(Math.round(next * 2) / 2);
            }
          }}
          aria-label="Numeric rating"
        />
        <span className="font-normal text-ink-2">of 5</span>
      </label>
    </div>
  );
}
