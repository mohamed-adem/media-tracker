"use client";

import { createContext, useContext, useState, useCallback, useRef } from "react";
import Sheet from "./Sheet";
import Cover from "./Cover";
import KindTag from "./KindTag";
import SeasonFields from "./SeasonFields";
import MediaSearchBox from "./MediaSearchBox";
import { StarRating } from "./StarRating";
import { apiFetch } from "@/lib/api";
import type { LibraryEntry, LibraryStatus, MediaKind, SearchItem } from "@/types";
import { KINDS, KIND_PLURAL, STATUSES, STATUS_LABEL, tracksProgress as statusTracksProgress } from "@/lib/media";

type QuickAddContextType = {
  openQuickAdd: (kind?: MediaKind, preselected?: SearchItem) => void;
  onEntrySaved: (cb: (entry: LibraryEntry) => void) => (() => void);
};

const QuickAddContext = createContext<QuickAddContextType | null>(null);
export const useQuickAdd = () => useContext(QuickAddContext);

export function QuickAddProvider({ children }: { children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const [kind, setKind] = useState<MediaKind>("MOVIE");
  const [selection, setSelection] = useState<{
    kind: MediaKind;
    externalId: string | null;
    title: string;
    year: number | null;
    posterUrl: string | null;
  } | null>(null);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<LibraryStatus>("PLANNED");
  const [progressCurrent, setProgressCurrent] = useState("");
  const [progressTotal, setProgressTotal] = useState("");
  const [season, setSeason] = useState("");
  const [privateEntry, setPrivateEntry] = useState(false);
  const [addReview, setAddReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const listenersRef = useRef<Set<(entry: LibraryEntry) => void>>(new Set());

  const openQuickAdd = useCallback((k?: MediaKind, preselected?: SearchItem) => {
    const nextKind = preselected?.kind ?? k ?? "MOVIE";
    setKind(nextKind);
    if (preselected) {
      setSelection({
        kind: preselected.kind,
        externalId: preselected.externalId,
        title: preselected.title,
        year: preselected.year ?? null,
        posterUrl: preselected.posterUrl ?? null,
      });
    } else {
      setSelection(null);
    }
    setRating(5);
    setBody("");
    setStatus("PLANNED");
    setProgressCurrent("");
    setProgressTotal("");
    setSeason("");
    setPrivateEntry(false);
    setAddReview(false);
    setError(null);
    setShow(true);
  }, []);

  const onEntrySaved = useCallback((cb: (entry: LibraryEntry) => void) => {
    listenersRef.current.add(cb);
    return () => { listenersRef.current.delete(cb); };
  }, []);

  const tracksProgress = statusTracksProgress(status);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selection) return;
    setBusy(true);
    setError(null);
    try {
      const entry = await apiFetch<LibraryEntry>("/api/library", {
        method: "POST",
        body: JSON.stringify({
          kind: selection.kind,
          externalId: selection.externalId,
          title: selection.title,
          year: selection.year,
          posterUrl: selection.posterUrl,
          status,
          progressCurrent: !tracksProgress || progressCurrent === "" ? null : Number(progressCurrent),
          progressTotal: !tracksProgress || progressTotal === "" ? null : Number(progressTotal),
          seasonNumber: !tracksProgress || selection.kind !== "SHOW" || season === "" ? null : Number(season),
          privateEntry,
          rating: addReview ? Number(rating) : null,
          reviewBody: addReview ? body || null : null,
        }),
      });
      listenersRef.current.forEach((cb) => cb(entry));
      setShow(false);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save this media");
    } finally {
      setBusy(false);
    }
  }

  return (
    <QuickAddContext.Provider value={{ openQuickAdd, onEntrySaved }}>
      {children}

      {show && (
        <Sheet onClose={() => setShow(false)} title="Add to library">
          {!selection ? (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-2" role="group" aria-label="Media type">
                {KINDS.map((value) => (
                  <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)} className={`kind-${value} min-h-11 rounded-md font-semibold ${kind === value ? "bg-(--kind) text-(--on-kind)" : "bg-ground hover:bg-sunken"}`}>
                    {KIND_PLURAL[value]}
                  </button>
                ))}
              </div>
              <MediaSearchBox kind={kind} placeholder={`Search ${KIND_PLURAL[kind].toLowerCase()} by title`} onPick={(item) => setSelection({ ...item, kind: item.kind ?? kind })} />
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-5">
              <div className="flex items-start gap-4">
                <div className="relative h-28 w-[4.75rem] flex-none overflow-hidden rounded-md"><Cover src={selection.posterUrl} kind={selection.kind} sizes="76px" /></div>
                <div className="min-w-0 flex-1">
                  <p className="mb-2 text-lg font-bold leading-tight">{selection.title}</p>
                  <KindTag kind={selection.kind} year={selection.year} />
                </div>
                <button type="button" className="btn-quiet" onClick={() => { setSelection(null); setSeason(""); setProgressCurrent(""); setProgressTotal(""); }}>Change</button>
              </div>
              <label className="field">
                Library status
                <select
                  className="input mt-1.5 font-normal"
                  value={status}
                  onChange={(event) => {
                    const nextStatus = event.target.value as LibraryStatus;
                    setStatus(nextStatus);
                    if (nextStatus !== "COMPLETED") setAddReview(false);
                  }}
                >
                  {STATUSES.map((value) => <option key={value} value={value}>{STATUS_LABEL[value]}</option>)}
                </select>
              </label>
              {tracksProgress && (selection.kind === "SHOW" ? (
                <SeasonFields
                  externalId={selection.externalId}
                  value={{ season, current: progressCurrent, total: progressTotal }}
                  onChange={(next) => { setSeason(next.season); setProgressCurrent(next.current); setProgressTotal(next.total); }}
                />
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <label className="field">
                    Current progress
                    <input className="input mt-1.5 font-normal" type="number" inputMode="decimal" min="0" step="0.1" value={progressCurrent} onChange={(event) => setProgressCurrent(event.target.value)} />
                  </label>
                  <label className="field">
                    Total, if known
                    <input className="input mt-1.5 font-normal" type="number" inputMode="decimal" min="0.1" step="0.1" value={progressTotal} onChange={(event) => setProgressTotal(event.target.value)} />
                  </label>
                </div>
              ))}
              <div>
                <label className="check">
                  <input type="checkbox" checked={privateEntry} onChange={(event) => setPrivateEntry(event.target.checked)} />
                  Keep this entry private
                </label>
                {status === "COMPLETED" && (
                  <label className="check">
                    <input type="checkbox" checked={addReview} onChange={(event) => setAddReview(event.target.checked)} />
                    Add a rating and review now
                  </label>
                )}
              </div>
              {addReview && (
                <div className="space-y-4">
                  <StarRating value={rating} onChange={setRating} />
                  <label className="field">
                    Your review
                    <textarea className="input mt-1.5 min-h-28 font-normal" maxLength={4000} placeholder="What stayed with you? (optional)" value={body} onChange={(e) => setBody(e.target.value)} />
                  </label>
                </div>
              )}
              {error && <p role="alert" className="error-note">{error}</p>}
              <div className="flex gap-2">
                <button type="submit" className="btn flex-1" disabled={busy}>{busy ? "Saving…" : "Add to library"}</button>
                <button type="button" className="btn-outline" onClick={() => setShow(false)} disabled={busy}>Cancel</button>
              </div>
            </form>
          )}
        </Sheet>
      )}
    </QuickAddContext.Provider>
  );
}
