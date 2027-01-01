import Icon from "./Icon";
import type { MediaKind } from "@/types";

const LINES: [MediaKind, string][] = [
  ["SHOW", "Count the episodes"],
  ["MOVIE", "Rate what you watched"],
  ["GAME", "Log the hours"],
  ["BOOK", "Keep your page"],
];

/** Sign-in layout: the form, beside the app's four type colors on wide screens. */
export default function AuthPanel({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="panel mx-auto grid max-w-md overflow-hidden lg:max-w-5xl lg:grid-cols-[1fr_1.1fr]">
      <div className="px-5 py-8 sm:px-10 sm:py-10">
        <h1 className="text-3xl">{title}</h1>
        <p className="mb-7 mt-2 text-ink-2">{intro}</p>
        {children}
      </div>
      <div className="hidden grid-rows-4 lg:grid" aria-hidden="true">
        {LINES.map(([kind, line]) => (
          <div key={kind} className={`kind-${kind} flex items-center gap-5 bg-(--kind) px-10 text-(--on-kind)`}>
            <Icon name={kind} size={40} />
            <span className="text-3xl font-bold tracking-[-0.02em]">{line}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
