import Link from "next/link";
import Cover from "./Cover";
import KindTag from "./KindTag";
import { Score } from "./StarRating";
import type { MediaKind } from "@/types";

/** Someone's rating of a title, led by the title. Used where every review is by the same person. */
export default function ReviewItem({ review, fallback, children }: {
  review: { mediaId: string; title: string; kind: MediaKind; year: number | null; posterUrl: string | null; rating: number | null; reviewBody: string | null };
  fallback: string;
  children?: React.ReactNode;
}) {
  return (
    <article className="flex gap-4">
      <Link href={`/media/${review.mediaId}`} tabIndex={-1} aria-hidden="true" className="relative h-32 w-[5.5rem] flex-none overflow-hidden rounded-md">
        <Cover src={review.posterUrl} kind={review.kind} sizes="88px" />
      </Link>
      <div className="min-w-0 flex-1">
        <h3 className="text-lg leading-tight"><Link href={`/media/${review.mediaId}`} className="hover:underline">{review.title}</Link></h3>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          {review.rating != null && <Score value={review.rating} />}
          <KindTag kind={review.kind} year={review.year} />
        </p>
        <p className={`mt-2 line-clamp-3 max-w-[65ch] ${review.reviewBody ? "" : "text-ink-3"}`}>{review.reviewBody || fallback}</p>
        {children}
      </div>
    </article>
  );
}
