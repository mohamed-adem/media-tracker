"use client";

import { useMemo, useState } from "react";
import EmptyState from "./EmptyState";
import LibraryCard from "./LibraryCard";
import { KINDS, KIND_PLURAL, STATUSES, STATUS_LABEL } from "@/lib/media";
import type { LibraryEntry, LibraryStatus, MediaKind } from "@/types";

type Props = {
  entries: LibraryEntry[];
  onEdit: (entry: LibraryEntry) => void;
  onAdd: () => void;
};

export default function CollectionGrid({ entries, onEdit, onAdd }: Props) {
  const [kindFilter, setKindFilter] = useState<MediaKind | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<LibraryStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [visibility, setVisibility] = useState<"ALL" | "PUBLIC" | "PRIVATE">("ALL");
  const [sort, setSort] = useState<"RECENT" | "TITLE" | "RATING">("RECENT");

  const counts = useMemo(() => {
    const byStatus = new Map<LibraryStatus, number>();
    for (const entry of entries) byStatus.set(entry.status, (byStatus.get(entry.status) ?? 0) + 1);
    return byStatus;
  }, [entries]);

  const filtered = useMemo(() => {
    const wanted = search.trim().toLowerCase();
    return entries
      .filter((entry) =>
        (kindFilter === "ALL" || entry.kind === kindFilter) &&
        (statusFilter === "ALL" || entry.status === statusFilter) &&
        (!wanted || entry.title.toLowerCase().includes(wanted)) &&
        (visibility === "ALL" || entry.privateEntry === (visibility === "PRIVATE")))
      .toSorted((a, b) => {
        if (sort === "TITLE") return a.title.localeCompare(b.title);
        if (sort === "RATING") return (b.rating ?? -1) - (a.rating ?? -1);
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [entries, kindFilter, statusFilter, search, visibility, sort]);

  function clearFilters() {
    setKindFilter("ALL");
    setStatusFilter("ALL");
    setSearch("");
    setVisibility("ALL");
  }

  if (entries.length === 0) {
    return <EmptyState title="Your library is empty" description="Search for a movie, show, game or book to add your first title." action={<button type="button" className="btn" onClick={onAdd}>Add your first title</button>} />;
  }

  // Paused and dropped stay out of the way until something uses them.
  const tabs = STATUSES.filter((status) => counts.has(status) || status === statusFilter || (status !== "PAUSED" && status !== "DROPPED"));

  return (
    <div>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-1" role="group" aria-label="Filter by status">
        <button type="button" className="tab" aria-pressed={statusFilter === "ALL"} onClick={() => setStatusFilter("ALL")}>All <span className="tabular-nums">{entries.length}</span></button>
        {tabs.map((status) => (
          <button key={status} type="button" className="tab" aria-pressed={statusFilter === status} onClick={() => setStatusFilter(status)}>
            {STATUS_LABEL[status]} <span className="tabular-nums">{counts.get(status) ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-wrap gap-2">
        <div className="grid w-full grid-cols-4 gap-2 sm:flex sm:w-auto" role="group" aria-label="Filter by type">
          {KINDS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={kindFilter === kind}
              onClick={() => setKindFilter(kindFilter === kind ? "ALL" : kind)}
              className={`kind-${kind} inline-flex min-h-11 items-center justify-center gap-2 rounded-md font-semibold sm:px-3.5 ${kindFilter === kind ? "bg-(--kind) text-(--on-kind)" : "bg-surface hover:bg-sunken"}`}
            >
              <span className={`size-3 rounded-[3px] max-sm:hidden ${kindFilter === kind ? "bg-(--on-kind)" : "bg-(--kind)"}`} aria-hidden="true" />
              {KIND_PLURAL[kind]}
            </button>
          ))}
        </div>
        <input className="input min-w-0 flex-1 basis-full sm:basis-40" type="search" placeholder="Find in library" aria-label="Filter your library by title" value={search} onChange={(event) => setSearch(event.target.value)} />
        <select className="input min-w-0 flex-1 sm:!w-auto sm:flex-none" value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} aria-label="Sort library">
          <option value="RECENT">Recently updated</option>
          <option value="TITLE">Title</option>
          <option value="RATING">Highest rated</option>
        </select>
        <select className="input min-w-0 flex-1 sm:!w-auto sm:flex-none" value={visibility} onChange={(event) => setVisibility(event.target.value as typeof visibility)} aria-label="Filter by privacy">
          <option value="ALL">Any privacy</option>
          <option value="PUBLIC">Shared</option>
          <option value="PRIVATE">Private</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No titles match" description="Try a different filter." action={<button type="button" className="btn-outline" onClick={clearFilters}>Clear filters</button>} />
      ) : (
        <div className="card-grid">
          {filtered.map((entry) => <LibraryCard key={entry.id} entry={entry} onEdit={() => onEdit(entry)} />)}
        </div>
      )}
    </div>
  );
}
