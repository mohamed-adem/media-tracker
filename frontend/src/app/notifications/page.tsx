"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import EmptyState from "@/app/components/EmptyState";
import LoadError from "@/app/components/LoadError";
import { RowsSkeleton } from "@/app/components/LoadingSkeleton";
import { useRequireAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { timeAgo } from "@/lib/media";
import type { NotificationItem, NotificationSummary } from "@/types";

export default function NotificationsPage() {
  const { loading: authLoading } = useRequireAuth();
  const [summary, setSummary] = useState<NotificationSummary | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    setLoadFailed(false);
    apiFetch<NotificationSummary>("/api/notifications")
      .then(setSummary)
      .catch(() => setLoadFailed(true));
  }, [authLoading, attempt]);

  async function markRead(item: NotificationItem) {
    if (item.readAt) return;
    try {
      const updated = await apiFetch<NotificationItem>(`/api/notifications/${item.id}/read`, { method: "PATCH" });
      const nextCount = Math.max(0, (summary?.unreadCount ?? 1) - 1);
      setSummary((current) => current ? {
        unreadCount: Math.max(0, current.unreadCount - 1),
        notifications: current.notifications.map((existing) => existing.id === item.id ? updated : existing),
      } : current);
      window.dispatchEvent(new CustomEvent("notifications:changed", { detail: nextCount }));
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not mark this notification as read");
    }
  }

  async function markAllRead() {
    setMarkingAll(true);
    setError(null);
    try {
      await apiFetch<void>("/api/notifications/read-all", { method: "POST" });
      const now = new Date().toISOString();
      setSummary((current) => current ? {
        unreadCount: 0,
        notifications: current.notifications.map((item) => ({ ...item, readAt: item.readAt ?? now })),
      } : current);
      window.dispatchEvent(new CustomEvent("notifications:changed", { detail: 0 }));
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not mark notifications as read");
    } finally {
      setMarkingAll(false);
    }
  }

  if (authLoading) return null;

  return (
    <div className="max-w-3xl">
      <div className="mb-5 flex min-h-11 items-center justify-between gap-4">
        <h1 className="heading">Inbox</h1>
        {summary && summary.unreadCount > 0 && <button type="button" className="btn-outline" onClick={markAllRead} disabled={markingAll}>{markingAll ? "Saving…" : "Mark all read"}</button>}
      </div>
      {error && <p role="alert" className="error-note mb-4">{error}</p>}
      {loadFailed ? (
        <LoadError message="We couldn’t load your inbox." onRetry={() => setAttempt((n) => n + 1)} />
      ) : !summary ? <><p role="status" className="sr-only">Loading notifications…</p><RowsSkeleton /></> : summary.notifications.length === 0 ? (
        <EmptyState title="Nothing new" description="Friend requests and replies to yours will appear here." />
      ) : (
        <ul className="panel divide-y overflow-hidden">
          {summary.notifications.map((item) => (
            <li key={item.id}>
              <Link href={item.targetPath ?? "/notifications"} onClick={() => void markRead(item)} className="flex min-h-16 items-center gap-4 px-4 py-3 -outline-offset-4 hover:bg-sunken sm:px-5">
                <span className="w-3 flex-none">{!item.readAt && <span role="img" aria-label="Unread" className="block size-3 rounded-full bg-ink" />}</span>
                <span className={`min-w-0 flex-1 ${item.readAt ? "text-ink-2" : "font-bold"}`}>{item.message}</span>
                <time dateTime={item.createdAt} className="flex-none text-sm text-ink-3">{timeAgo(item.createdAt)}</time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
