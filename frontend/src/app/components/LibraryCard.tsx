import Link from "next/link";
import Cover from "./Cover";
import Icon from "./Icon";
import { Score } from "./StarRating";
import { countsProgress, progressShare, progressWords, shortWords, STATUS_LABEL, tracksProgress } from "@/lib/media";
import type { LibraryEntry } from "@/types";

export default function LibraryCard({ entry, onEdit }: { entry: LibraryEntry; onEdit: () => void }) {
  const counted = tracksProgress(entry.status) && countsProgress(entry.kind) && entry.progressCurrent != null;
  const words = progressWords(entry);
  return (
    <article className="panel flex flex-col overflow-hidden">
      <div className={`ink-field kind-${entry.kind} flex h-[3.75rem] items-start px-3 py-2`}>
        {tracksProgress(entry.status) && <div className="ink-fill" style={{ "--done": progressShare(entry) } as React.CSSProperties} />}
        <h3 className="line-clamp-2 break-words text-base leading-tight tracking-[-0.01em] sm:text-[1.0625rem]">
          <Link href={`/media/${entry.mediaId}`} className="hover:underline hover:underline-offset-2">{entry.title}</Link>
        </h3>
      </div>
      <Link href={`/media/${entry.mediaId}`} tabIndex={-1} aria-hidden="true" className="relative block aspect-[2/3]">
        <Cover src={entry.posterUrl} kind={entry.kind} sizes="(max-width: 640px) 45vw, (max-width: 1280px) 24vw, 180px" />
      </Link>
      <div className="flex min-h-[3.25rem] items-center justify-between gap-1 py-1 pl-3 pr-1">
        <div className="min-w-0 text-[0.9375rem] leading-tight">
          {entry.status === "COMPLETED" && entry.rating != null
            ? <Score value={entry.rating} />
            : <p className="font-semibold">{STATUS_LABEL[entry.status]}{counted && <span className="block font-normal text-ink-2 tabular-nums">{entry.seasonNumber != null && <><span aria-hidden="true">S{entry.seasonNumber}, </span><span className="sr-only">Season {entry.seasonNumber}, </span></>}{words.before && <><span aria-hidden="true">p. </span><span className="sr-only">{words.before} </span></>}{entry.progressCurrent} {shortWords(words.after)}</span>}</p>}
          {entry.privateEntry && <p className="flex items-center gap-1 text-ink-2"><Icon name="lock" size={14} /><span>Private</span></p>}
        </div>
        <button type="button" className="btn-quiet !px-2.5" onClick={onEdit} aria-label={`Edit ${entry.title}`}>Edit</button>
      </div>
    </article>
  );
}
