"use client";

import { useEffect, useState } from "react";
import { getJSON } from "@/lib/api";
import type { ShowSeason } from "@/types";

/** A show's seasons and episode counts. Null while loading, empty when they cannot be looked up. */
export function useSeasons(externalId: string | null | undefined, enabled = true): ShowSeason[] | null {
  const [loaded, setLoaded] = useState<{ id: string; seasons: ShowSeason[] } | null>(null);

  useEffect(() => {
    if (!externalId || !enabled) return;
    let current = true;
    getJSON<ShowSeason[]>(`/api/media/shows/${encodeURIComponent(externalId)}/seasons`)
      .catch(() => [])
      .then((seasons) => { if (current) setLoaded({ id: externalId, seasons }); });
    return () => { current = false; };
  }, [externalId, enabled]);

  if (!externalId) return [];
  return loaded?.id === externalId ? loaded.seasons : null;
}
