"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import EmptyState from "@/app/components/EmptyState";
import Cover from "@/app/components/Cover";
import EntryEditor from "@/app/components/EntryEditor";
import Icon from "@/app/components/Icon";
import MediaListMembership from "@/app/components/MediaListMembership";
import ProgressControls from "@/app/components/ProgressControls";
import { Score } from "@/app/components/StarRating";
import { useQuickAdd } from "@/app/components/QuickAddProvider";
import { useRequireAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { kindAndYear, plural, progressShare, shortDate, STATUS_LABEL, tracksProgress } from "@/lib/media";
import type { LibraryEntry, MediaDetail } from "@/types";

export default function MediaDetailPage() {
  const params = useParams<{ mediaId: string }>();
  const { loading: authLoading } = useRequireAuth();
  const quickAdd = useQuickAdd();
  const [detail, setDetail] = useState<MediaDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (authLoading || !params.mediaId) return;
    setLoading(true);
    setError(null);
    apiFetch<MediaDetail>(`/api/media/${params.mediaId}`)
      .then(setDetail)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not load this title"))
      .finally(() => setLoading(false));
  }, [authLoading, params.mediaId]);

  useEffect(() => {
    if (!quickAdd) return;
    return quickAdd.onEntrySaved((entry) => {
      if (entry.mediaId === params.mediaId) {
        setDetail((current) => current ? { ...current, libraryEntry: entry } : current);
      }
    });
  }, [params.mediaId, quickAdd]);

  if (authLoading || loading) {
    return <div className="skeleton h-96 rounded-[10px]" role="status" aria-label="Loading title" />;
  }

  if (error || !detail) {
    return (
      <EmptyState
        title="This title could not be loaded"
        description={error ?? "It may have been removed."}
        action={<Link href="/dashboard" className="btn">Back to library</Link>}
      />
    );
  }

  const entry = detail.libraryEntry;

  function updateEntry(updated: LibraryEntry) {
    setDetail((current) => current ? { ...current, libraryEntry: updated } : current);
  }

  return (
    <>
      <Link href="/dashboard" className="btn-quiet -ml-3 mb-2"><Icon name="back" size={18} />Library</Link>

      <section className="flex flex-col overflow-hidden rounded-[10px] sm:flex-row">
        <div className="relative hidden aspect-[2/3] flex-none sm:block sm:w-56 lg:w-72">
          <Cover src={detail.posterUrl} kind={detail.kind} alt={`${detail.title} cover`} priority sizes="(max-width: 1024px) 224px, 288px" />
        </div>
        <div className={`ink-field kind-${detail.kind} flex min-w-0 flex-1 flex-col p-4 sm:p-7 lg:p-9`}>
          {entry && tracksProgress(entry.status) && <div className="ink-fill" style={{ "--done": progressShare(entry) } as React.CSSProperties} />}
          <div className="flex gap-4">
            <div className="relative aspect-[2/3] w-28 flex-none self-start overflow-hidden rounded-md sm:hidden">
              <Cover src={detail.posterUrl} kind={detail.kind} alt={`${detail.title} cover`} priority sizes="112px" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-medium">{kindAndYear(detail.kind, detail.year)}</p>
              <h1 className="mt-1 max-w-[18ch] break-words text-3xl sm:text-5xl lg:text-6xl lg:leading-none">{detail.title}</h1>
            </div>
          </div>

          <div className="mt-8 sm:mt-auto sm:pt-10">
            {entry ? (
              <>
                <p className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-lg font-semibold">
                  <span>In your library: {STATUS_LABEL[entry.status].toLowerCase()}</span>
                  {entry.rating != null && <Score value={entry.rating} />}
                  {entry.privateEntry && <span className="inline-flex items-center gap-1.5"><Icon name="lock" size={17} />Private</span>}
                </p>
                {entry.status === "IN_PROGRESS" && (
                  <ProgressControls entry={entry} onUpdated={updateEntry} onFinished={(updated) => { updateEntry(updated); setEditing(true); }}>
                    <button type="button" className="btn-on-ink-outline" onClick={() => setEditing(true)}>Edit entry</button>
                  </ProgressControls>
                )}
                {entry.reviewBody && <p className="mb-5 max-w-[60ch] text-lg">{entry.reviewBody}</p>}
                {entry.status !== "IN_PROGRESS" && (
                  <button type="button" className="btn-on-ink" onClick={() => setEditing(true)}>
                    {entry.status === "COMPLETED" && entry.rating == null ? "Rate and review" : "Edit entry"}
                  </button>
                )}
              </>
            ) : (
              <button type="button" className="btn-on-ink" onClick={() => quickAdd?.openQuickAdd(detail.kind, detail)}>Add to library</button>
            )}
          </div>
        </div>
      </section>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section>
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="heading">From friends</h2>
            {detail.friendReviews.length > 0 && <span className="text-ink-2">{plural(detail.friendReviews.length, "review", "reviews")}</span>}
          </div>
          {detail.friendReviews.length === 0 ? (
            <EmptyState title="No friend reviews yet" description="When a friend shares a rating for this title, you’ll see it here." />
          ) : (
            <ul className="divide-y">
              {detail.friendReviews.map((review) => (
                <li key={review.reviewId} className="py-5 first:pt-0">
                  <p className="flex flex-wrap items-baseline gap-x-3">
                    <Link href={`/profile/${review.authorId}`} className="text-lg font-bold hover:underline">{review.author}</Link>
                    <Score value={review.rating} />
                    <span className="text-sm text-ink-3">{shortDate(review.updatedAt)}</span>
                  </p>
                  <p className={`mt-1 max-w-[65ch] ${review.body ? "" : "text-ink-3"}`}>{review.body || "Left a rating without a written review."}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
        <MediaListMembership media={detail} />
      </div>

      {editing && entry && (
        <EntryEditor
          entry={entry}
          onClose={() => setEditing(false)}
          onUpdated={updateEntry}
          onDeleted={() => setDetail((current) => current ? { ...current, libraryEntry: null } : current)}
        />
      )}
    </>
  );
}
