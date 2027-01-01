"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import Avatar from "@/app/components/Avatar";
import EmptyState from "@/app/components/EmptyState";
import Icon from "@/app/components/Icon";
import ReviewItem from "@/app/components/ReviewItem";
import { useRequireAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { plural, shortDate } from "@/lib/media";
import type { PublicProfile } from "@/types";

export default function PublicProfilePage() {
  const params = useParams<{ userId: string }>();
  const { loading: authLoading } = useRequireAuth();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading || !params.userId) return;
    apiFetch<PublicProfile>(`/api/users/${params.userId}/profile`)
      .then(setProfile)
      .catch((caught: unknown) => setError(caught instanceof Error ? caught.message : "Could not load this profile"));
  }, [authLoading, params.userId]);

  const ratedEntries = useMemo(
    () => profile?.entries.filter((entry) => entry.rating != null) ?? [],
    [profile]
  );

  if (authLoading || (!profile && !error)) {
    return <div className="skeleton h-72 rounded-[10px]" role="status" aria-label="Loading profile" />;
  }

  if (error || !profile) {
    return <EmptyState title="Profile unavailable" description={error ?? "This person could not be found."} action={<Link href="/friends" className="btn">Back to friends</Link>} />;
  }

  return (
    <>
      <Link href="/friends" className="btn-quiet -ml-3 mb-3"><Icon name="back" size={18} />Friends</Link>
      <div className="flex items-start gap-5">
        <Avatar name={profile.displayName} large />
        <div className="min-w-0">
          <h1 className="break-words text-3xl sm:text-4xl">{profile.displayName}</h1>
          {profile.bio && <p className="mt-2 max-w-[65ch] text-lg">{profile.bio}</p>}
          <p className="mt-1.5 text-ink-2">Member since {new Date(profile.createdAt).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</p>
        </div>
      </div>

      <section className="mt-10">
        <div className="mb-5 flex items-baseline justify-between gap-4">
          <h2 className="heading">Reviews</h2>
          {ratedEntries.length > 0 && <span className="text-ink-2">{plural(ratedEntries.length, "title", "titles")}</span>}
        </div>
        {ratedEntries.length === 0 ? (
          <EmptyState title="No public reviews yet" description={`Ratings and reviews ${profile.displayName} shares will appear here.`} />
        ) : (
          <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
            {ratedEntries.map((entry) => (
              <ReviewItem key={entry.mediaId} review={entry} fallback="Left a rating without a written review.">
                {entry.reviewedAt && <p className="mt-1.5 text-sm text-ink-3">{shortDate(entry.reviewedAt)}</p>}
              </ReviewItem>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
