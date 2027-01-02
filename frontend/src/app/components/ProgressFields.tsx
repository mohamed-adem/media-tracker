"use client";

import { useEffect, useRef, useState } from "react";
import SeasonFields, { type SeasonProgress } from "./SeasonFields";
import { getJSON } from "@/lib/api";
import type { MediaKind } from "@/types";

type Props = {
  externalId: string | null | undefined;
  value: SeasonProgress;
  onChange: (value: SeasonProgress) => void;
  /** Fill an empty total with the typical page count. Off once someone has saved their own. */
  suggest?: boolean;
};

/** Progress inputs in the terms each type is measured in. */
export default function ProgressFields({ kind, ...props }: Props & { kind: MediaKind }) {
  const { value, onChange } = props;
  if (kind === "SHOW") return <SeasonFields externalId={props.externalId} value={value} onChange={onChange} />;
  if (kind === "BOOK") return <BookFields {...props} />;
  const [current, total] = kind === "GAME" ? ["Hours played", "Goal in hours (optional)"] : ["Current progress", "Total, if known"];
  return (
    <div className="grid grid-cols-2 items-end gap-3">
      <NumberField label={current} value={value.current} onChange={(next) => onChange({ ...value, current: next })} min="0" step="0.1" />
      <NumberField label={total} value={value.total} onChange={(next) => onChange({ ...value, total: next })} min="0.1" step="0.1" />
    </div>
  );
}

function BookFields({ externalId, value, onChange, suggest = false }: Props) {
  const [typical, setTypical] = useState<number | null>(null);
  const workId = externalId?.split("/").pop();
  // The lookup finishes later, so it needs the values as they are by then.
  const latest = useRef({ value, onChange, suggest });
  useEffect(() => { latest.current = { value, onChange, suggest }; });

  useEffect(() => {
    if (!workId) return;
    let active = true;
    getJSON<{ pages: number | null }>(`/api/media/books/${encodeURIComponent(workId)}/pages`).then(({ pages }) => {
      if (!active || !pages) return;
      setTypical(pages);
      const now = latest.current;
      if (now.suggest && now.value.total === "" && Number(now.value.current) <= pages) now.onChange({ ...now.value, total: String(pages) });
    }).catch(() => { /* The page count can always be typed. */ });
    return () => { active = false; };
  }, [workId]);

  return (
    <div>
      <div className="grid grid-cols-2 items-end gap-3">
        <NumberField label="Current page" value={value.current} onChange={(next) => onChange({ ...value, current: next })} min="0" max={value.total || undefined} step="1" />
        <NumberField label="Pages in your edition" value={value.total} onChange={(next) => onChange({ ...value, total: next })} min="1" step="1" />
      </div>
      {typical != null && <p className="mt-2 text-ink-2">Most editions have about {typical} pages. Change it to match yours.</p>}
    </div>
  );
}

function NumberField({ label, onChange, ...input }: { label: string; value: string; onChange: (value: string) => void; min: string; max?: string; step: string }) {
  return (
    <label className="field">
      {label}
      <input className="input mt-1.5 font-normal" type="number" inputMode={input.step === "1" ? "numeric" : "decimal"} {...input} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}
