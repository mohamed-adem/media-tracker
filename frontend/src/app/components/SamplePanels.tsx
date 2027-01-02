"use client";

import { useState } from "react";
import NowPanel from "./NowPanel";
import ProgressControls, { type ProgressChange } from "./ProgressControls";
import { KIND_UNIT } from "@/lib/media";
import type { LibraryEntry, MediaKind } from "@/types";

function sample(id: string, kind: MediaKind, title: string, year: number, posterUrl: string, progressCurrent: number, progressTotal: number | null, seasonNumber: number | null = null): LibraryEntry {
  return {
    id, mediaId: id, externalId: null, seasonNumber, progressUnit: KIND_UNIT[kind] ?? null, kind, title, year, posterUrl, progressCurrent, progressTotal,
    status: "IN_PROGRESS", startedAt: null, completedAt: null, privateEntry: false, createdAt: "", updatedAt: "",
    rating: null, reviewBody: null, reviewedAt: null,
  };
}

const SAMPLES = [
  sample("severance", "SHOW", "Severance", 2022, "https://image.tmdb.org/t/p/w500/pPHpeI2X1qEd1CS1SeyrdhZ4qnT.jpg", 6, 10, 2),
  sample("dune", "BOOK", "Dune", 1965, "https://covers.openlibrary.org/b/id/11481354-L.jpg", 212, 688),
  sample("hollow-knight", "GAME", "Hollow Knight", 2017, "https://media.rawg.io/media/games/4cf/4cfc6b7f1850590a4634b08bfab308ab.jpg", 18, null),
];

// The same controls as the library, changing only what is on this page.
async function keepOnPage(entry: LibraryEntry, change: ProgressChange): Promise<LibraryEntry> {
  return { ...entry, ...change, ...("status" in change ? { progressCurrent: entry.progressTotal } : {}) };
}

export default function SamplePanels() {
  const [entries, setEntries] = useState(SAMPLES);
  const replace = (updated: LibraryEntry) => setEntries((current) => current.map((entry) => entry.id === updated.id ? updated : entry));

  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1.16fr_1fr_1fr] md:max-xl:[&>:first-child:nth-last-child(3)]:col-span-2">
      {entries.map((entry, index) => (
        <div key={entry.id}>
          <NowPanel entry={entry} lead={index === 0} sample>
            {entry.status === "COMPLETED" ? (
              <div className="space-y-3">
                <p className="text-4xl font-bold leading-none" role="status">Finished</p>
                <button type="button" className="btn-on-ink-outline" onClick={() => replace(SAMPLES[index])} aria-label={`Start ${entry.title} over`}>Start over</button>
              </div>
            ) : <ProgressControls entry={entry} onUpdated={replace} onFinished={replace} save={keepOnPage} />}
          </NowPanel>
        </div>
      ))}
    </div>
  );
}
