import Cover from "./Cover";
import KindTag from "./KindTag";
import type { SearchItem } from "@/types";

export default function SearchResults({ items, onPick }: { items: SearchItem[]; onPick: (item: SearchItem) => void }) {
  return (
    <ul className="divide-y">
      {items.map((item) => (
        <li key={`${item.kind}-${item.externalId ?? item.title}`}>
          <button type="button" className="flex w-full items-center gap-3 p-2.5 text-left -outline-offset-2 hover:bg-ground" onClick={() => onPick(item)}>
            <span className="relative h-16 w-11 flex-none overflow-hidden rounded-sm"><Cover src={item.posterUrl} kind={item.kind} sizes="44px" /></span>
            <span className="min-w-0 flex-1">
              <span className="mb-1 line-clamp-2 font-semibold leading-snug">{item.title}</span>{" "}
              <KindTag kind={item.kind} year={item.year} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
