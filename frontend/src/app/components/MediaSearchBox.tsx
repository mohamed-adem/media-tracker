"use client";

import { useState } from "react";
import { useMediaSearch } from "@/hooks/useMediaSearch";
import SearchResults from "./SearchResults";
import type { SearchItem, MediaKind } from "@/types";

export default function MediaSearchBox({ kind, onPick, placeholder }: {
  kind: MediaKind | "ALL";
  onPick: (item: SearchItem) => void;
  placeholder: string;
}) {
  const [q, setQ] = useState("");
  const { results: items, loading, failed, retry } = useMediaSearch(q, kind, 8);

  return (
    <div className="space-y-2">
      <input aria-label={placeholder} className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
      {loading && <p role="status" className="text-ink-2">Searching…</p>}
      {failed && (
        <p role="alert">
          Search unavailable. <button type="button" className="link" onClick={retry}>Retry</button>
        </p>
      )}
      {q.trim() && !failed && !loading && !items.length && <p role="status" className="text-ink-2">No matches found.</p>}
      {items.length > 0 && (
        <div className="overflow-hidden rounded-md border"><SearchResults items={items} onPick={onPick} /></div>
      )}
    </div>
  );
}
