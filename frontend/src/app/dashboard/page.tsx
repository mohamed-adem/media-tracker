"use client";

import { useEffect, useMemo, useState } from "react";
import { apiFetch, patchJSON } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useAuth";
import { useQuickAdd } from "@/app/components/QuickAddProvider";
import { CardGridSkeleton, NowSkeleton, RowsSkeleton } from "@/app/components/LoadingSkeleton";
import CollectionGrid from "@/app/components/CollectionGrid";
import Cover from "@/app/components/Cover";
import EntryEditor from "@/app/components/EntryEditor";
import FriendActivity from "@/app/components/FriendActivity";
import LoadError from "@/app/components/LoadError";
import NowPanel from "@/app/components/NowPanel";
import ProgressControls from "@/app/components/ProgressControls";
import { plural } from "@/lib/media";
import type { LibraryEntry, FeedItem } from "@/types";

const NOW_LIMIT = 3;
const newestFirst = (a: LibraryEntry, b: LibraryEntry) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();

export default function LibraryPage() {
  const { authed, loading: authLoading } = useRequireAuth();
  const quickAdd = useQuickAdd();

  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [feed, setFeed] = useState<FeedItem[] | null>(null);
  const [feedFailed, setFeedFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAllNow, setShowAllNow] = useState(false);
  // Keeps panels where they are while someone updates them, instead of jumping to the front.
  const [nowOrder, setNowOrder] = useState<string[]>([]);

  useEffect(() => {
    if (!quickAdd) return;
    return quickAdd.onEntrySaved((created) => {
      setEntries((previous) => [created, ...previous.filter((entry) => entry.id !== created.id)]);
    });
  }, [quickAdd]);

  useEffect(() => {
    if (!authed) return;
    let active = true;
    setFailed(false);
    setLoading(true);
    setFeed(null);
    setFeedFailed(false);

    apiFetch<LibraryEntry[]>("/api/library")
      .then((library) => {
        if (!active) return;
        setEntries(library);
        setNowOrder(library.filter((entry) => entry.status === "IN_PROGRESS").sort(newestFirst).map((entry) => entry.id));
        setLoading(false);
      })
      .catch(() => { if (active) setFailed(true); });

    apiFetch<FeedItem[]>("/api/feed")
      .then((items) => { if (active) setFeed(items); })
      .catch(() => { if (active) setFeedFailed(true); });

    return () => { active = false; };
  }, [authed, attempt]);

  const now = useMemo(() => {
    const place = (entry: LibraryEntry) => nowOrder.indexOf(entry.id); // new titles are -1, so they come first
    return entries.filter((entry) => entry.status === "IN_PROGRESS").sort((a, b) => place(a) - place(b));
  }, [entries, nowOrder]);
  const planned = useMemo(() => entries.filter((entry) => entry.status === "PLANNED").sort(newestFirst), [entries]);
  const editing = entries.find((entry) => entry.id === editingId);

  function replaceEntry(updated: LibraryEntry) {
    setEntries((previous) => previous.map((entry) => entry.id === updated.id ? updated : entry));
  }

  if (authLoading) return <p role="status">Checking your session…</p>;
  if (failed) return (
    <>
      <h1 className="heading mb-4">Library</h1>
      <LoadError message="We couldn’t load your library." onRetry={() => setAttempt((n) => n + 1)} />
    </>
  );

  return (
    <>
      <h1 className="sr-only">Library</h1>

      {loading ? (
        <section className="mb-10"><h2 className="heading mb-4">In progress</h2><NowSkeleton /></section>
      ) : now.length > 0 ? (
        <section className="mb-10" aria-labelledby="now-heading">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="now-heading" className="heading">In progress</h2>
            {now.length > NOW_LIMIT && (
              <button type="button" className="link" aria-expanded={showAllNow} onClick={() => setShowAllNow((value) => !value)}>{showAllNow ? "Show fewer" : `Show all ${now.length}`}</button>
            )}
          </div>
          <div className={`grid gap-4 ${now.length === 1 ? "xl:max-w-3xl" : now.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-[1.16fr_1fr_1fr] md:max-xl:[&>:first-child:nth-last-child(3)]:col-span-2"}`}>
            {(showAllNow ? now : now.slice(0, NOW_LIMIT)).map((entry, index) => (
              <NowPanel key={entry.id} entry={entry} lead={index === 0}>
                <ProgressControls entry={entry} onUpdated={replaceEntry} onFinished={(updated) => { replaceEntry(updated); setEditingId(updated.id); }} />
              </NowPanel>
            ))}
          </div>
        </section>
      ) : planned.length > 0 ? (
        <StartNext entries={planned.slice(0, 3)} onStarted={replaceEntry} />
      ) : null}

      <div className="grid items-start gap-x-10 gap-y-10 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <section className="min-w-0 xl:col-start-2" aria-labelledby="friends-heading">
          <h2 id="friends-heading" className="heading mb-4">From friends</h2>
          {feedFailed ? (
            <p role="status" className="text-ink-2">Friend activity is temporarily unavailable.</p>
          ) : feed === null ? <RowsSkeleton rows={4} /> : <FriendActivity items={feed} />}
        </section>

        <section className="min-w-0 xl:col-start-1 xl:row-start-1" aria-labelledby="library-heading">
          <div className="mb-1 flex items-baseline justify-between gap-4">
            <h2 id="library-heading" className="heading">Your library</h2>
            <span role="status" className="text-ink-2">{loading ? "Loading library…" : plural(entries.length, "entry", "entries")}</span>
          </div>
          {loading ? <div className="mt-5"><CardGridSkeleton /></div> : (
            <CollectionGrid entries={entries} onEdit={(entry) => setEditingId(entry.id)} onAdd={() => quickAdd?.openQuickAdd("MOVIE")} />
          )}
        </section>
      </div>

      {editing && (
        <EntryEditor
          entry={editing}
          onClose={() => setEditingId(null)}
          onUpdated={replaceEntry}
          onDeleted={(entryId) => setEntries((previous) => previous.filter((entry) => entry.id !== entryId))}
        />
      )}
    </>
  );
}

/** With nothing in progress, the same space offers the titles someone already meant to start. */
function StartNext({ entries, onStarted }: { entries: LibraryEntry[]; onStarted: (entry: LibraryEntry) => void }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(entry: LibraryEntry) {
    setBusyId(entry.id);
    setError(null);
    try {
      onStarted(await patchJSON<LibraryEntry>(`/api/library/${entry.id}`, { status: "IN_PROGRESS" }));
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not start this title");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="mb-10" aria-labelledby="start-heading">
      <h2 id="start-heading" className="heading mb-4">Ready to start something?</h2>
      <ul className="grid gap-4 md:grid-cols-3">
        {entries.map((entry) => (
          <li key={entry.id} className={`ink-field kind-${entry.kind} flex items-center gap-4 rounded-[10px] pr-4`}>
            <span className="relative h-28 w-[4.75rem] flex-none"><Cover src={entry.posterUrl} kind={entry.kind} sizes="76px" /></span>
            <span className="line-clamp-2 min-w-0 flex-1 text-lg font-bold leading-tight">{entry.title}</span>
            <button type="button" className="btn-on-ink" disabled={busyId !== null} onClick={() => void start(entry)} aria-label={`Start ${entry.title}`}>{busyId === entry.id ? "Starting…" : "Start"}</button>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="error-note mt-3">{error}</p>}
    </section>
  );
}
