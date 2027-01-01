"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { apiFetch, getJSON, postJSON } from "@/lib/api";
import { currentUserId, loadAccessToken } from "@/lib/auth";
import { useRequireAuth } from "@/hooks/useAuth";
import Avatar from "@/app/components/Avatar";
import { RowsSkeleton } from "@/app/components/LoadingSkeleton";
import EmptyState from "@/app/components/EmptyState";
import LoadError from "@/app/components/LoadError";
import { shortDate } from "@/lib/media";
import type { FriendView, IncomingRequest, UserResult } from "@/types";

export default function FriendsPage() {
  const { loading: authLoading } = useRequireAuth();

  const [friends, setFriends] = useState<FriendView[]>([]);
  const [incoming, setIncoming] = useState<IncomingRequest[]>([]);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserResult[] | null>(null);
  const [searchedFor, setSearchedFor] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);

  async function refreshAll() {
    const token = loadAccessToken();
    if (!token) return;
    setErr(null);
    try {
      const [myFriends, reqs] = await Promise.all([
        apiFetch<FriendView[]>("/api/friends", { token }),
        apiFetch<IncomingRequest[]>("/api/friends/requests", { token }),
      ]);
      setFriends(myFriends);
      setIncoming(reqs);
      setLoaded(true);
    } catch {
      // Before the first load succeeds, the friends section shows its own error and retry.
      if (loaded) setErr("We couldn’t refresh your friends.");
    } finally {
      setDataLoading(false);
    }
  }

  function retryLoad() {
    setDataLoading(true);
    void refreshAll();
  }

  useEffect(() => {
    if (authLoading) return;
    refreshAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once when the session is known
  }, [authLoading]);

  async function searchUsers(e: React.FormEvent) {
    e.preventDefault();
    const token = loadAccessToken();
    if (!token) return;
    setErr(null);
    setResults(null);
    try {
      const data = await getJSON<UserResult[]>(
        `/api/users/search?q=${encodeURIComponent(query)}`,
        { token }
      );
      setResults(data);
      setSearchedFor(query.trim());
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Search failed");
    }
  }

  async function sendRequest(friendId: string) {
    const token = loadAccessToken();
    if (!token) return;
    setBusy(true);
    setErr(null);
    try {
      await postJSON(`/api/friends/${friendId}`, {}, { token });
      await refreshAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Send request failed");
    } finally {
      setBusy(false);
    }
  }

  async function acceptRequest(requesterId: string) {
    const token = loadAccessToken();
    if (!token) return;
    setBusy(true);
    setErr(null);
    try {
      await postJSON(`/api/friends/${requesterId}/accept`, {}, { token });
      await refreshAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Accept failed");
    } finally {
      setBusy(false);
    }
  }

  async function declineRequest(requesterId: string) {
    const token = loadAccessToken();
    if (!token) return;
    setBusy(true);
    setErr(null);
    try {
      await postJSON(`/api/friends/${requesterId}/decline`, {}, { token });
      await refreshAll();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Decline failed");
    } finally {
      setBusy(false);
    }
  }

  const outgoingPending = useMemo(
    () => friends.filter((f) => f.status === "PENDING"),
    [friends]
  );
  const accepted = useMemo(
    () => friends.filter((f) => f.status === "ACCEPTED"),
    [friends]
  );

  function relationship(userId: string): string | null {
    if (userId === currentUserId()) return "You";
    if (accepted.some((friend) => friend.friendId === userId)) return "Friends";
    // Someone who has also asked you gets an Accept button instead.
    if (incoming.some((request) => request.requesterId === userId)) return null;
    return outgoingPending.some((friend) => friend.friendId === userId) ? "Request sent" : null;
  }

  if (authLoading) return null;

  return (
    <div>
      <div className="mb-6">
        <div className="flex min-h-11 items-center justify-between gap-4">
          <h1 className="heading">Friends</h1>
          <button type="button" className="btn-quiet" onClick={refreshAll} disabled={busy}>Refresh</button>
        </div>
        {err && <p role="alert" className="error-note mt-3">{err}</p>}
      </div>

      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_26rem] lg:gap-14">
      <section className="lg:col-start-2">
        <h2 className="subheading mb-3">Find a friend</h2>
        <form onSubmit={searchUsers} className="flex gap-2">
          <input className="input flex-1" placeholder="Name or full email" aria-label="Search by name or full email" value={query} onChange={(e) => setQuery(e.target.value)} />
          <button className="btn" type="submit" disabled={!query.trim() || busy}>Find</button>
        </form>
        {results?.length === 0 && (
          <p role="status" className="mt-3 text-ink-2">No one found for “{searchedFor}”. Try another name, or their full email address.</p>
        )}
        {results && results.length > 0 && (
          <ul className="panel mt-3 divide-y">
            {results.map((u) => (
              <PersonRow key={u.id} id={u.id} name={u.displayName}>
                {relationship(u.id) ? (
                  <span className="px-3 font-medium text-ink-2">{relationship(u.id)}</span>
                ) : incoming.some((request) => request.requesterId === u.id) ? (
                  <button type="button" className="btn" onClick={() => acceptRequest(u.id)} disabled={busy}>Accept request</button>
                ) : (
                  <button type="button" className="btn-outline" onClick={() => sendRequest(u.id)} disabled={busy}>Add friend</button>
                )}
              </PersonRow>
            ))}
          </ul>
        )}
      </section>

      <div className="space-y-10 lg:col-start-1 lg:row-start-1">
      {incoming.length > 0 && (
        <section>
          <h2 className="subheading mb-3">{incoming.length === 1 ? "Someone wants to be friends" : `${incoming.length} people want to be friends`}</h2>
          <ul className="panel divide-y">
            {incoming.map((req) => (
              <PersonRow key={req.requesterId} id={req.requesterId} name={req.requesterDisplayName} detail={`Asked ${shortDate(req.createdAt)}`}>
                <button type="button" className="btn" onClick={() => acceptRequest(req.requesterId)} disabled={busy}>Accept</button>
                <button type="button" className="btn-quiet" onClick={() => declineRequest(req.requesterId)} disabled={busy}>Decline</button>
              </PersonRow>
            ))}
          </ul>
        </section>
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 className="subheading">Your friends</h2>
          {loaded && accepted.length > 0 && <span className="text-ink-2 tabular-nums">{accepted.length}</span>}
        </div>
        {dataLoading ? <RowsSkeleton /> : !loaded ? (
          <LoadError message="We couldn’t load your friends." onRetry={retryLoad} />
        ) : accepted.length === 0 ? (
          <EmptyState title="No friends yet" description="Find people by name above. Once they accept, you’ll see the ratings and reviews they share." />
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {accepted.map((f) => (
              <li key={f.friendId}>
                <Link href={`/profile/${f.friendId}`} className="panel flex min-h-16 items-center gap-3 px-4 py-2.5 font-semibold hover:bg-sunken">
                  <Avatar name={f.friendDisplayName} /><span className="min-w-0 truncate">{f.friendDisplayName}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {outgoingPending.length > 0 && (
        <section>
          <h2 className="subheading mb-3">Waiting for a reply</h2>
          <ul className="panel divide-y">
            {outgoingPending.map((f) => <PersonRow key={f.friendId} id={f.friendId} name={f.friendDisplayName} detail={`Sent ${shortDate(f.createdAt)}`} />)}
          </ul>
        </section>
      )}
      </div>
      </div>
    </div>
  );
}

function PersonRow({ id, name, detail, children }: { id: string; name: string; detail?: string; children?: React.ReactNode }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
      <Avatar name={name} />
      <div className="min-w-32 flex-1">
        <Link href={`/profile/${id}`} className="font-semibold hover:underline">{name}</Link>
        {detail && <p className="text-sm text-ink-3">{detail}</p>}
      </div>
      <div className="flex items-center gap-1">{children}</div>
    </li>
  );
}
