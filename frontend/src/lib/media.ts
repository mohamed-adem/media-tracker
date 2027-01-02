import type { LibraryEntry, LibraryStatus, MediaKind, ProgressUnit } from "@/types";

export const KINDS: MediaKind[] = ["MOVIE", "SHOW", "GAME", "BOOK"];
export const KIND_LABEL: Record<MediaKind, string> = { MOVIE: "Movie", SHOW: "Show", GAME: "Game", BOOK: "Book" };
export const KIND_PLURAL: Record<MediaKind, string> = { MOVIE: "Movies", SHOW: "Shows", GAME: "Games", BOOK: "Books" };

export const STATUSES: LibraryStatus[] = ["PLANNED", "IN_PROGRESS", "COMPLETED", "PAUSED", "DROPPED"];
export const STATUS_LABEL: Record<LibraryStatus, string> = {
  PLANNED: "Want to start",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  PAUSED: "Paused",
  DROPPED: "Dropped",
};

export function kindAndYear(kind: MediaKind, year?: number | null) {
  return year ? `${KIND_LABEL[kind]}, ${year}` : KIND_LABEL[kind];
}

/** Movies are started or finished. Numbers saved for one earlier stay stored but are not shown. */
export function countsProgress(kind: MediaKind) {
  return kind !== "MOVIE";
}

/** Share of a title that is done, from 0 to 1. Unknown totals leave the color unfilled. */
export function progressShare(entry: Pick<LibraryEntry, "kind" | "progressCurrent" | "progressTotal">) {
  if (!countsProgress(entry.kind) || !entry.progressTotal || entry.progressCurrent == null) return 0;
  return Math.min(1, Math.max(0, entry.progressCurrent / entry.progressTotal));
}

export const KIND_UNIT: Partial<Record<MediaKind, ProgressUnit>> = { BOOK: "PAGES", GAME: "HOURS" };

/** What an entry's numbers count. Numbers saved without a unit stay plain, since we cannot tell. */
export function unitOf(entry: LibraryEntry): ProgressUnit | null {
  const unsaved = entry.progressCurrent == null && entry.progressTotal == null;
  return entry.progressUnit ?? (unsaved ? KIND_UNIT[entry.kind] ?? null : null);
}

/** The words around an entry's number: "Page 212 of 688", "18 hours played", "6 of 10 episodes". */
export function progressWords(entry: LibraryEntry): { before: string; after: string } {
  const { progressCurrent: current, progressTotal: total } = entry;
  const unit = unitOf(entry);
  // A non-breaking space keeps "of 688" on one line in narrow panels.
  const of = total != null ? `of\u00a0${total}` : "";
  const words = (one: string, many: string) => `${of} ${(total ?? current) === 1 ? one : many}`.trim();
  if (unit === "PAGES") return { before: "Page", after: of };
  if (unit === "HOURS") return { before: "", after: words("hour played", "hours played") };
  if (entry.seasonNumber != null) return { before: "", after: words("episode", "episodes") };
  return { before: "", after: of };
}

/** The same words without the last one, for tight spaces. */
export function shortWords(after: string) {
  return after.replace(/ (episodes?|played)$/, "");
}

export function tracksProgress(status: LibraryStatus) {
  return status === "IN_PROGRESS" || status === "PAUSED";
}

export function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export function timeAgo(date: string) {
  const minutes = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  if (minutes < 43200) return `${Math.floor(minutes / 1440)}d ago`;
  return shortDate(date);
}

export function shortDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
