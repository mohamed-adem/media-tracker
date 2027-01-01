"use client";

import { useState } from "react";
import { useMediaSearch } from "@/hooks/useMediaSearch";
import type { SearchItem, MediaKind } from "@/types";
import Image from "next/image";

export default function MediaSearchBox({
  kind,
  onPick,
  placeholder = "Search movies, shows, games, books...",
}: {
  kind: MediaKind | "ALL";
  onPick: (item: SearchItem) => void;
  placeholder?: string;
}) {
  const [q, setQ] = useState("");
  const { results: items, loading, failed, retry } = useMediaSearch(q, kind, 8);

  return (
    <div className="space-y-2">
      <input
        aria-label={placeholder}
        className="input w-full"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
      />
      {loading && <div className="text-xs text-text-tertiary">Searching...</div>}
      {failed && (
        <p role="alert" className="text-sm text-text-secondary">
          Search unavailable. <button type="button" className="underline" onClick={retry}>Retry</button>
        </p>
      )}
      {q.trim() && !failed && !loading && !items.length && <p role="status">No matches found.</p>}
      {items.length > 0 && (
        <ul className="rounded-xl border border-border bg-bg-elevated divide-y divide-border-muted overflow-hidden">
          {items.map((it) => (
            <li key={`${it.kind}-${it.externalId ?? it.title}`}>
              <button
                type="button"
                className="w-full text-left p-3 flex gap-3 items-center hover:bg-bg-hover transition-colors"
                onClick={() => onPick(it)}
              >
                {it.posterUrl ? (
                  <Image src={it.posterUrl} alt="" width={40} height={56} className="h-14 w-10 flex-none rounded-lg object-cover" />
                ) : (
                  <div className="w-10 h-14 bg-bg-hover rounded-lg flex-none flex items-center justify-center text-text-tertiary">
                    🎬
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-text-primary truncate">
                    {it.title} {it.year ? `(${it.year})` : ""}
                  </div>
                  <div className="text-xs text-text-tertiary">{it.kind}</div>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
