import { kindAndYear } from "@/lib/media";
import type { MediaKind } from "@/types";

export default function KindTag({ kind, year }: { kind: MediaKind; year?: number | null }) {
  return <span className={`kind-${kind} inline-flex rounded-sm bg-(--kind) px-2 py-0.5 text-sm font-semibold text-(--on-kind)`}>{kindAndYear(kind, year)}</span>;
}
