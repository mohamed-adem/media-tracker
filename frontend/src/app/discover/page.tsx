"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Cover from "@/app/components/Cover";
import EmptyState from "@/app/components/EmptyState";
import LoadError from "@/app/components/LoadError";
import { useQuickAdd } from "@/app/components/QuickAddProvider";
import { useRequireAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { kindAndYear } from "@/lib/media";
import type { Recommendation } from "@/types";

export default function DiscoverPage() {
  const { loading: authLoading } = useRequireAuth();
  const quickAdd = useQuickAdd();
  const [items, setItems] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (authLoading) return;
    setFailed(false);
    setLoading(true);
    apiFetch<Recommendation[]>("/api/recommendations?limit=12")
      .then(setItems)
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, [authLoading, attempt]);

  useEffect(() => {
    if (!quickAdd) return;
    return quickAdd.onEntrySaved((entry) => {
      setItems((current) => current.filter((item) => item.mediaId !== entry.mediaId));
    });
  }, [quickAdd]);

  if (authLoading) return null;

  return (
    <>
      <h1 className="heading">For you</h1>
      <p className="mb-6 mt-1.5 max-w-[65ch] text-ink-2">Titles your friends rated highly that aren’t in your library yet.</p>

      {loading ? (
        <>
          <p role="status" className="sr-only">Loading suggestions…</p>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-64" />)}</div>
        </>
      ) : failed ? (
        <LoadError message="We couldn’t load your suggestions." onRetry={() => setAttempt((n) => n + 1)} />
      ) : items.length === 0 ? (
        <EmptyState title="Nothing to suggest yet" description="Suggestions come from your friends’ ratings. Add a friend who shares theirs, then check back." action={<Link href="/friends" className="btn">Find friends</Link>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.mediaId} className="panel flex overflow-hidden">
              <Link href={`/media/${item.mediaId}`} tabIndex={-1} aria-hidden="true" className="relative min-h-60 w-32 flex-none sm:w-40">
                <Cover src={item.posterUrl} kind={item.kind} sizes="160px" />
              </Link>
              <div className="flex min-w-0 flex-1 flex-col">
                <div className={`ink-field kind-${item.kind} px-4 py-3`}>
                  <h2 className="line-clamp-2 break-words text-xl"><Link href={`/media/${item.mediaId}`} className="hover:underline hover:underline-offset-4">{item.title}</Link></h2>
                  <p className="mt-1 font-medium">{kindAndYear(item.kind, item.year)}</p>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <p className="mb-4 text-lg font-semibold leading-snug">{item.reason}</p>
                  <button type="button" className="btn-outline mt-auto self-start" onClick={() => quickAdd?.openQuickAdd(item.kind, item)}>Add to library</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
