import Link from "next/link";
import Cover from "./Cover";
import EmptyState from "./EmptyState";
import { Score } from "./StarRating";
import { timeAgo } from "@/lib/media";
import type { FeedItem } from "@/types";

export default function FriendActivity({ items, maxItems = 5 }: { items: FeedItem[]; maxItems?: number }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No reviews yet"
        description="When friends rate a title, you’ll see what they said here."
        action={<Link href="/friends" className="btn-outline">Find friends</Link>}
      />
    );
  }

  return (
    <ul className="grid gap-x-8 gap-y-5 md:grid-cols-3 md:max-xl:gap-x-6 xl:grid-cols-1">
      {items.slice(0, maxItems).map((item, index) => (
        <li key={item.reviewId} className={`flex gap-3.5 ${index > 2 ? "max-xl:hidden" : ""} ${index > 1 ? "max-md:hidden" : ""}`}>
          <Link href={`/media/${item.mediaId}`} tabIndex={-1} aria-hidden="true" className="relative h-[5.5rem] w-[3.75rem] flex-none overflow-hidden rounded-[5px]">
            <Cover src={item.posterUrl} sizes="60px" />
          </Link>
          <div className="min-w-0">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <Link href={`/profile/${item.authorId}`} className="font-bold hover:underline">{item.author}</Link>
              {item.rating != null && <Score value={item.rating} />}
              <span className="text-sm text-ink-3">{timeAgo(item.createdAt)}</span>
            </p>
            <p><Link href={`/media/${item.mediaId}`} className="font-semibold text-ink-2 hover:underline">{item.title}</Link></p>
            {item.body && <p className="mt-0.5 line-clamp-2 text-ink-2">{item.body}</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}
