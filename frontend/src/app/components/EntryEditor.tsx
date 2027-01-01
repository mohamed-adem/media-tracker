"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Cover from "./Cover";
import KindTag from "./KindTag";
import SeasonFields from "./SeasonFields";
import Sheet from "./Sheet";
import { StarRating } from "./StarRating";
import { apiFetch, patchJSON } from "@/lib/api";
import { STATUSES, STATUS_LABEL, tracksProgress } from "@/lib/media";
import type { LibraryEntry, LibraryStatus } from "@/types";

type Props = {
  entry: LibraryEntry;
  onClose: () => void;
  onUpdated: (entry: LibraryEntry) => void;
  onDeleted: (entryId: string) => void;
};

export default function EntryEditor({ entry, onClose, onUpdated, onDeleted }: Props) {
  const [status, setStatus] = useState(entry.status);
  const [progressCurrent, setProgressCurrent] = useState(entry.progressCurrent?.toString() ?? "");
  const [progressTotal, setProgressTotal] = useState(entry.progressTotal?.toString() ?? "");
  const [season, setSeason] = useState(entry.seasonNumber?.toString() ?? "");
  const [privateEntry, setPrivateEntry] = useState(entry.privateEntry);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<"entry" | "review" | null>(null);
  const [rating, setRating] = useState(entry.rating ?? 5);
  const [reviewBody, setReviewBody] = useState(entry.reviewBody ?? "");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  // The two forms save separately, so each resets only when its own saved values change.
  // Saving one must not discard an unsaved draft in the other.
  useEffect(() => {
    setStatus(entry.status);
    setProgressCurrent(entry.progressCurrent?.toString() ?? "");
    setProgressTotal(entry.progressTotal?.toString() ?? "");
    setSeason(entry.seasonNumber?.toString() ?? "");
    setPrivateEntry(entry.privateEntry);
  }, [entry.status, entry.progressCurrent, entry.progressTotal, entry.seasonNumber, entry.privateEntry]);

  useEffect(() => {
    setRating(entry.rating ?? 5);
    setReviewBody(entry.reviewBody ?? "");
  }, [entry.rating, entry.reviewBody]);

  async function updateEntry(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const updated = await patchJSON<LibraryEntry>(`/api/library/${entry.id}`, {
        status,
        progressCurrent: progressCurrent === "" ? null : Number(progressCurrent),
        progressTotal: progressTotal === "" ? null : Number(progressTotal),
        // Blank means remove the saved value. The API reads null as "leave unchanged".
        clearProgressCurrent: progressCurrent === "",
        clearProgressTotal: progressTotal === "",
        ...(entry.kind === "SHOW" && {
          seasonNumber: season === "" ? null : Number(season),
          clearSeasonNumber: season === "",
        }),
        privateEntry,
      });
      // The API may keep or adjust progress, so show what was actually saved.
      setProgressCurrent(updated.progressCurrent?.toString() ?? "");
      setProgressTotal(updated.progressTotal?.toString() ?? "");
      setSeason(updated.seasonNumber?.toString() ?? "");
      setSaved("entry");
      onUpdated(updated);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not update this entry");
    } finally {
      setBusy(false);
    }
  }

  async function saveReview(event: React.FormEvent) {
    event.preventDefault();
    setReviewBusy(true);
    setReviewError(null);
    setSaved(null);
    try {
      const updated = await apiFetch<LibraryEntry>(`/api/library/${entry.id}/review`, {
        method: "PUT",
        body: JSON.stringify({ rating, body: reviewBody || null }),
      });
      setSaved("review");
      onUpdated(updated);
    } catch (caught: unknown) {
      setReviewError(caught instanceof Error ? caught.message : "Could not save this review");
    } finally {
      setReviewBusy(false);
    }
  }

  async function deleteEntry() {
    if (!window.confirm(`Remove ${entry.title} and its review from your library?`)) return;
    setDeleteBusy(true);
    setError(null);
    try {
      await apiFetch<void>(`/api/library/${entry.id}`, { method: "DELETE" });
      onDeleted(entry.id);
      onClose();
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not remove this entry");
      setDeleteBusy(false);
    }
  }

  return (
    <Sheet title={`Edit ${entry.title}`} onClose={onClose}>
      <div className="flex items-start gap-4">
        <div className="relative h-28 w-[4.75rem] flex-none overflow-hidden rounded-md"><Cover src={entry.posterUrl} kind={entry.kind} sizes="76px" /></div>
        <div className="space-y-2">
          <KindTag kind={entry.kind} year={entry.year} />
          <p><Link href={`/media/${entry.mediaId}`} onClick={onClose} className="link">Open title page</Link></p>
        </div>
      </div>

      <form className="mt-6 space-y-4" onSubmit={updateEntry}>
        <label className="field">
          Status
          <select className="input mt-1.5 font-normal" value={status} onChange={(event) => setStatus(event.target.value as LibraryStatus)} aria-label={`Status for ${entry.title}`}>
            {STATUSES.map((value) => <option key={value} value={value}>{STATUS_LABEL[value]}</option>)}
          </select>
        </label>
        {tracksProgress(status) && (entry.kind === "SHOW" ? (
          <SeasonFields
            externalId={entry.externalId}
            value={{ season, current: progressCurrent, total: progressTotal }}
            onChange={(next) => { setSeason(next.season); setProgressCurrent(next.current); setProgressTotal(next.total); }}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <label className="field">
              Current
              <input className="input mt-1.5 font-normal" type="number" inputMode="decimal" min="0" step="0.1" value={progressCurrent} onChange={(event) => setProgressCurrent(event.target.value)} aria-label={`Current progress for ${entry.title}`} />
            </label>
            <label className="field">
              Total, if known
              <input className="input mt-1.5 font-normal" type="number" inputMode="decimal" min="0.1" step="0.1" value={progressTotal} onChange={(event) => setProgressTotal(event.target.value)} aria-label={`Total progress for ${entry.title}`} />
            </label>
          </div>
        ))}
        <label className="check">
          <input type="checkbox" checked={privateEntry} onChange={(event) => setPrivateEntry(event.target.checked)} />
          Private entry
        </label>
        {error && <p role="alert" className="error-note">{error}</p>}
        <div className="flex items-center gap-4">
          <button className="btn" type="submit" disabled={busy}>{busy ? "Saving…" : "Save update"}</button>
          <span role="status" className="font-medium text-ink-2">{saved === "entry" ? "Saved" : ""}</span>
        </div>
      </form>

      {entry.status === "COMPLETED" && (
        <form className="mt-8 space-y-4 border-t pt-6" onSubmit={saveReview}>
          <h3 className="subheading">{entry.rating == null ? "Add your review" : "Your review"}</h3>
          <StarRating value={rating} onChange={setRating} />
          <textarea
            className="input min-h-32"
            maxLength={4000}
            placeholder="Write a short review (optional)"
            aria-label={`Review of ${entry.title}`}
            value={reviewBody}
            onChange={(event) => setReviewBody(event.target.value)}
          />
          {reviewError && <p role="alert" className="error-note">{reviewError}</p>}
          <div className="flex items-center gap-4">
            <button className="btn-outline" type="submit" disabled={reviewBusy}>
              {reviewBusy ? "Saving review…" : entry.rating == null ? "Add review" : "Update review"}
            </button>
            <span role="status" className="font-medium text-ink-2">{saved === "review" ? "Saved" : ""}</span>
          </div>
        </form>
      )}

      <div className="mt-8 border-t pt-4">
        <button className="btn-danger -ml-3" type="button" onClick={deleteEntry} disabled={deleteBusy}>
          {deleteBusy ? "Removing…" : "Remove from library"}
        </button>
      </div>
    </Sheet>
  );
}
