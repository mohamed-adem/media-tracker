"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { apiFetch } from "@/lib/api";
import type { MediaDetail, MediaList } from "@/types";

export default function MediaListMembership({ media }: { media: MediaDetail }) {
  const [lists, setLists] = useState<MediaList[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyListId, setBusyListId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<MediaList[]>("/api/lists")
      .then(setLists)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not load your lists"))
      .finally(() => setLoading(false));
  }, []);

  async function toggleMembership(list: MediaList) {
    const existing = list.items.find((item) => item.mediaId === media.mediaId);
    setBusyListId(list.id);
    setError(null);
    try {
      if (existing) {
        await apiFetch<void>(`/api/lists/${list.id}/items/${existing.id}`, { method: "DELETE" });
        setLists((current) => current.map((candidate) => candidate.id === list.id
          ? { ...candidate, items: candidate.items.filter((item) => item.id !== existing.id) }
          : candidate));
      } else {
        const updated = await apiFetch<MediaList>(`/api/lists/${list.id}/items`, {
          method: "POST",
          body: JSON.stringify({
            kind: media.kind,
            externalId: media.externalId,
            title: media.title,
            year: media.year,
            posterUrl: media.posterUrl,
          }),
        });
        setLists((current) => current.map((candidate) => candidate.id === list.id ? updated : candidate));
      }
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not update this list");
    } finally {
      setBusyListId(null);
    }
  }

  return (
    <section>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="heading">Your lists</h2>
        <Link href="/lists" className="link">Manage lists</Link>
      </div>
      {error && <p className="error-note mb-3" role="alert">{error}</p>}
      {loading ? <p role="status" className="text-ink-2">Loading lists…</p> : lists.length === 0 ? !error && (
        <p className="text-ink-2">You don’t have any lists yet. <Link href="/lists" className="link">Create one</Link></p>
      ) : (
        <div className="space-y-2">
          {lists.map((list) => {
            const included = list.items.some((item) => item.mediaId === media.mediaId);
            return (
              <button
                key={list.id}
                className="panel flex min-h-12 w-full items-center gap-3 px-3.5 py-2 text-left font-semibold hover:bg-sunken disabled:opacity-60"
                type="button"
                disabled={busyListId === list.id}
                onClick={() => void toggleMembership(list)}
                aria-pressed={included}
              >
                <span aria-hidden="true" className={`flex size-6 flex-none items-center justify-center rounded-[5px] ${included ? "bg-ink text-white" : "border-[1.5px] border-control"}`}>{included && <Icon name="check" size={16} />}</span>
                <span className="min-w-0 truncate">{busyListId === list.id ? "Saving…" : list.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
