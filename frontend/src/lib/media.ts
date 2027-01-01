import type { LibraryEntry, LibraryStatus, MediaKind } from "@/types";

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

/** Share of a title that is done, from 0 to 1. Unknown totals leave the color unfilled. */
export function progressShare(entry: Pick<LibraryEntry, "progressCurrent" | "progressTotal">) {
  if (!entry.progressTotal || entry.progressCurrent == null) return 0;
  return Math.min(1, Math.max(0, entry.progressCurrent / entry.progressTotal));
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
