"use client";

import { useEffect, useRef, useState } from "react";
import { patchJSON } from "@/lib/api";
import { useSeasons } from "@/lib/useSeasons";
import type { LibraryEntry } from "@/types";

export type ProgressChange = { progressCurrent: number } | { seasonNumber: number; progressCurrent: number; progressTotal: number } | { status: "COMPLETED" };

const patchEntry = (entry: LibraryEntry, change: ProgressChange) => patchJSON<LibraryEntry>(`/api/library/${entry.id}`, change);

/**
 * One-tap updates for a title in progress. Shows count up one episode at a time, then move on to
 * the next season. Everything else
 * takes a typed number, since a book or game rarely moves by exactly one.
 */
export default function ProgressControls({ entry, onUpdated, onFinished, save: store = patchEntry, children }: {
  entry: LibraryEntry;
  onUpdated: (entry: LibraryEntry) => void;
  onFinished: (entry: LibraryEntry) => void;
  /** More buttons for the same row. */
  children?: React.ReactNode;
  /** Where changes go. The landing page keeps them on the page. */
  save?: (entry: LibraryEntry, change: ProgressChange) => Promise<LibraryEntry>;
}) {
  const [typing, setTyping] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const updateButton = useRef<HTMLButtonElement>(null);
  const { progressCurrent: current, progressTotal: total, seasonNumber: season } = entry;
  const atEnd = total != null && current != null && current >= total;
  const seasons = useSeasons(entry.externalId, atEnd && season != null);
  const nextSeason = atEnd && season != null ? seasons?.find((item) => item.number > season) : undefined;

  useEffect(() => {
    if (typing) input.current?.select();
  }, [typing]);

  async function save(change: ProgressChange) {
    setBusy(true);
    setError(null);
    try {
      const updated = await store(entry, change);
      setTyping(false);
      if ("status" in change) onFinished(updated);
      else onUpdated(updated);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not save your progress");
    } finally {
      setBusy(false);
    }
  }

  function stopTyping() {
    setTyping(false);
    setError(null);
    requestAnimationFrame(() => updateButton.current?.focus());
  }

  return (
    <div className="space-y-3">
      {typing ? (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => { event.preventDefault(); void save({ progressCurrent: Number(value) }); }}
          onKeyDown={(event) => { if (event.key === "Escape") stopTyping(); }}
        >
          <label className="flex items-center gap-2 text-lg font-semibold">
            <input ref={input} className="input !w-24 !border-white text-xl font-bold" type="number" inputMode="decimal" min="0" max={total ?? undefined} step="0.1" required value={value} onChange={(event) => setValue(event.target.value)} aria-label={`New progress for ${entry.title}`} />
            {total != null && <span>of {total}</span>}
          </label>
          <div className="flex gap-2">
            <button type="submit" className="btn-on-ink" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
            <button type="button" className="btn-on-ink-outline" onClick={stopTyping}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <p className="font-bold leading-none" aria-live="polite">
            {season != null && <span className="mb-1.5 block text-lg font-semibold">Season {season}</span>}
            {current != null ? (
              <><span className="text-4xl tabular-nums">{current}</span>{total != null && <span className="ml-2 text-lg font-medium">of {total}{season != null && " episodes"}</span>}</>
            ) : <span className="text-lg font-medium">{total != null ? `0 of ${total}` : "Started"}</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            {!atEnd && (entry.kind === "SHOW" ? (
              <button type="button" className="btn-on-ink" disabled={busy} onClick={() => void save({ progressCurrent: Math.min((current ?? 0) + 1, total ?? Infinity) })} aria-label={`Add 1 to ${entry.title}`}>Add 1</button>
            ) : (
              <button ref={updateButton} type="button" className="btn-on-ink" onClick={() => { setValue(current?.toString() ?? ""); setTyping(true); }} aria-label={`Update progress for ${entry.title}`}>Update</button>
            ))}
            {nextSeason && (
              <button type="button" className="btn-on-ink" disabled={busy} onClick={() => void save({ seasonNumber: nextSeason.number, progressCurrent: 0, progressTotal: nextSeason.episodeCount })} aria-label={`Start season ${nextSeason.number} of ${entry.title}`}>Start season {nextSeason.number}</button>
            )}
            <button type="button" className={atEnd && !nextSeason ? "btn-on-ink" : "btn-on-ink-outline"} disabled={busy} onClick={() => void save({ status: "COMPLETED" })} aria-label={`Mark ${entry.title} finished`}>Finished</button>
            {children}
          </div>
        </>
      )}
      {error && <p role="alert" className="error-note">{error}</p>}
    </div>
  );
}
