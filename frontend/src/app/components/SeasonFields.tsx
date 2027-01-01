"use client";

import { useSeasons } from "@/lib/useSeasons";

export type SeasonProgress = { season: string; current: string; total: string };

/** Where someone is in a show. Picking a season fills in its episode count, which stays editable. */
export default function SeasonFields({ externalId, value, onChange }: {
  externalId: string | null | undefined;
  value: SeasonProgress;
  onChange: (value: SeasonProgress) => void;
}) {
  const seasons = useSeasons(externalId);
  const { season, current, total } = value;
  const savedIsListed = !season || seasons?.some((item) => String(item.number) === season);

  function pickSeason(next: string) {
    const known = seasons?.find((item) => String(item.number) === next);
    if (!known) return onChange({ ...value, season: next });
    // Numbers saved before a season was chosen are kept. Otherwise a new season starts from zero.
    const keep = !season && current !== "" && Number(current) <= known.episodeCount;
    onChange({ season: next, current: keep ? current : "0", total: String(known.episodeCount) });
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      <label className="field col-span-2">
        Season
        {seasons?.length === 0 ? (
          <input className="input mt-1.5 font-normal" type="number" inputMode="numeric" min="1" step="1" value={season} onChange={(event) => pickSeason(event.target.value)} />
        ) : (
          <select aria-label="Season" className="input mt-1.5 font-normal" value={season} onChange={(event) => pickSeason(event.target.value)}>
            <option value="">{seasons ? "Choose a season" : "Loading seasons…"}</option>
            {!savedIsListed && <option value={season}>Season {season}</option>}
            {seasons?.map((item) => <option key={item.number} value={item.number}>Season {item.number} ({item.episodeCount} {item.episodeCount === 1 ? "episode" : "episodes"})</option>)}
          </select>
        )}
      </label>
      <label className="field">
        Episodes watched
        <input className="input mt-1.5 font-normal" type="number" inputMode="numeric" min="0" max={total || undefined} step="1" value={current} onChange={(event) => onChange({ ...value, current: event.target.value })} />
      </label>
      <label className="field">
        Episodes this season
        <input className="input mt-1.5 font-normal" type="number" inputMode="numeric" min="1" step="1" value={total} onChange={(event) => onChange({ ...value, total: event.target.value })} />
      </label>
    </div>
  );
}
