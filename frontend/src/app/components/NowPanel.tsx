import Link from "next/link";
import Cover from "./Cover";
import { kindAndYear, progressShare } from "@/lib/media";
import type { LibraryEntry } from "@/types";

/** A title in progress: cover beside a field of its type's color, filled by how much is done. */
export default function NowPanel({ entry, lead, sample, children }: { entry: LibraryEntry; lead?: boolean; sample?: boolean; children: React.ReactNode }) {
  const coverClass = `relative w-[7.5rem] flex-none sm:w-36 ${lead ? "xl:w-[200px]" : "xl:w-44"}`;
  const cover = <Cover src={entry.posterUrl} kind={entry.kind} sizes="(max-width: 640px) 120px, 200px" priority />;
  return (
    <article className="flex h-full min-h-44 overflow-hidden rounded-[10px] md:min-h-64 xl:min-h-[300px]">
      {sample ? <div className={coverClass}>{cover}</div> : <Link href={`/media/${entry.mediaId}`} tabIndex={-1} aria-hidden="true" className={coverClass}>{cover}</Link>}
      <div className={`ink-field kind-${entry.kind} flex min-w-0 flex-1 flex-col p-4 sm:p-5`}>
        <div className="ink-fill" style={{ "--done": progressShare(entry) } as React.CSSProperties} />
        <p className="font-medium">{kindAndYear(entry.kind, entry.year)}</p>
        <h3 className={`mb-4 mt-1 line-clamp-3 break-words ${lead ? "text-2xl sm:text-3xl xl:text-[2.5rem] xl:leading-none" : "text-2xl xl:text-[1.75rem]"}`}>
          {sample ? entry.title : <Link href={`/media/${entry.mediaId}`} className="hover:underline hover:decoration-2 hover:underline-offset-4">{entry.title}</Link>}
        </h3>
        <div className="mt-auto">{children}</div>
      </div>
    </article>
  );
}
