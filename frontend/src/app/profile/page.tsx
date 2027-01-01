"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiFetch, patchJSON } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useAuth";
import { useQuickAdd } from "@/app/components/QuickAddProvider";
import Avatar from "@/app/components/Avatar";
import EmptyState from "@/app/components/EmptyState";
import { RowsSkeleton } from "@/app/components/LoadingSkeleton";
import ReviewItem from "@/app/components/ReviewItem";
import Sheet from "@/app/components/Sheet";
import LoadError from "@/app/components/LoadError";
import { KINDS, KIND_PLURAL, plural } from "@/lib/media";
import type { LibraryEntry, Me } from "@/types";

export default function ProfilePage() {
  const { loading: authLoading } = useRequireAuth();
  const quickAdd = useQuickAdd();

  const [me, setMe] = useState<Me | null>(null);
  const [entries, setEntries] = useState<LibraryEntry[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    (async () => {
      try {
        setLoadFailed(false);
        setLoading(true);
        const [u, mine] = await Promise.all([
          apiFetch<Me>("/api/users/me"),
          apiFetch<LibraryEntry[]>("/api/library"),
        ]);
        setMe(u);
        setDisplayName(u.displayName);
        setBio(u.bio ?? "");
        setEntries(mine);
      } catch {
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    })();
  }, [authLoading, attempt]);

  useEffect(() => {
    if (!quickAdd) return;
    return quickAdd.onEntrySaved((created) => {
      setEntries((previous) => [created, ...previous.filter((entry) => entry.id !== created.id)]);
    });
  }, [quickAdd]);

  const reviewed = useMemo(
    () => entries.filter((entry) => entry.rating != null).sort((a, b) => new Date(b.reviewedAt ?? b.updatedAt).getTime() - new Date(a.reviewedAt ?? a.updatedAt).getTime()),
    [entries]
  );

  function startEditing() {
    setDisplayName(me?.displayName ?? "");
    setBio(me?.bio ?? "");
    setErr(null);
    setEditing(true);
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErr(null);
    try {
      const updated = await patchJSON<Me>("/api/users/me", {
        displayName: displayName.trim(),
        bio,
      });
      setMe(updated);
      setDisplayName(updated.displayName);
      setBio(updated.bio ?? "");
      setEditing(false);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to save profile");
    } finally {
      setSaving(false);
    }
  }

  if (authLoading) return null;

  if (loadFailed || loading || !me) return (
    <>
      <h1 className="heading mb-5">Profile</h1>
      {loadFailed ? <LoadError message="We couldn’t load your profile." onRetry={() => setAttempt((n) => n + 1)} /> : <RowsSkeleton />}
    </>
  );

  return (
    <>
      <div className="flex flex-wrap items-start gap-5">
        <Avatar name={me.displayName} large />
        <div className="min-w-56 flex-1">
          <h1 className="break-words text-3xl sm:text-4xl">{me.displayName}</h1>
          {me.bio && <p className="mt-2 max-w-[65ch] text-lg">{me.bio}</p>}
          <p className="mt-1.5 text-ink-2">
            {me.email}{me.createdAt && `, member since ${new Date(me.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}`}
          </p>
        </div>
        <button type="button" className="btn-outline" onClick={startEditing}>Edit profile</button>
      </div>

      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-14">
        <section>
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 className="heading">How you rate</h2>
            <Link href="/dashboard" className="link">{plural(entries.length, "title", "titles")}</Link>
          </div>
          <RatingHabits entries={entries} />
        </section>

        <section>
          <h2 className="heading mb-5">Your reviews</h2>
          {reviewed.length === 0 ? (
            <EmptyState title="No reviews yet" description="Finish a title and rate it. Your reviews collect here." action={<Link href="/dashboard" className="btn-outline">Go to your library</Link>} />
          ) : (
            <div className="grid gap-x-10 gap-y-8 xl:grid-cols-2">
              {reviewed.map((entry) => <ReviewItem key={entry.id} review={entry} fallback="You rated this without writing a review." />)}
            </div>
          )}
        </section>
      </div>

      {editing && (
        <Sheet title="Edit profile" onClose={() => setEditing(false)}>
          <form onSubmit={saveProfile} className="space-y-5">
            <label className="field">
              Display name
              <input className="input mt-1.5 font-normal" value={displayName} onChange={(e) => setDisplayName(e.target.value)} maxLength={100} required />
            </label>
            <label className="field">
              Bio
              <textarea className="input mt-1.5 min-h-28 font-normal" placeholder="What do you like to watch, play and read?" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={500} />
            </label>
            {err && <p role="alert" className="error-note">{err}</p>}
            <button className="btn w-full" type="submit" disabled={saving || !displayName.trim()}>{saving ? "Saving…" : "Save"}</button>
          </form>
        </Sheet>
      )}
    </>
  );
}

/** Per type: how many titles, and the average score given to the rated ones. */
function RatingHabits({ entries }: { entries: LibraryEntry[] }) {
  const rows = KINDS.map((kind) => {
    const ofKind = entries.filter((entry) => entry.kind === kind);
    const ratings = ofKind.flatMap((entry) => entry.rating ?? []);
    return { kind, count: ofKind.length, average: ratings.length ? ratings.reduce((sum, value) => sum + value, 0) / ratings.length : null };
  });

  return (
    <dl className="space-y-2">
      {rows.map(({ kind, count, average }) => (
        <div key={kind} className={`ink-field kind-${kind} flex min-h-16 items-center justify-between gap-3 rounded-md px-4 py-2`}>
          <dt className="text-lg font-bold">{KIND_PLURAL[kind]}</dt>
          <dd className="text-right font-medium tabular-nums">
            <span className="block text-lg font-bold">{average == null ? "No ratings" : `${average.toFixed(1)} average`}</span>
            {plural(count, "title", "titles")}
          </dd>
        </div>
      ))}
    </dl>
  );
}
