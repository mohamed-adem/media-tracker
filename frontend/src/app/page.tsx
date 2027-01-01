"use client";

import Link from "next/link";
import Cover from "@/app/components/Cover";
import DemoLogin from "@/app/components/DemoLogin";
import SamplePanels from "@/app/components/SamplePanels";
import { isLoggedIn } from "@/lib/auth";
import type { MediaKind } from "@/types";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const SHELF: [MediaKind, string, string][] = [
  ["MOVIE", "Interstellar", "https://image.tmdb.org/t/p/w500/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg"],
  ["SHOW", "Arcane", "https://image.tmdb.org/t/p/w500/fqldf2t8ztc9aiwn3k6mlX3tvRT.jpg"],
  ["BOOK", "1984", "https://covers.openlibrary.org/b/id/7222246-L.jpg"],
  ["GAME", "Elden Ring", "https://media.rawg.io/media/games/b29/b294fdd866dcdb643e7bab370a552855.jpg"],
  ["MOVIE", "Dune: Part Two", "https://image.tmdb.org/t/p/w500/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg"],
  ["BOOK", "Project Hail Mary", "https://covers.openlibrary.org/b/id/11200092-L.jpg"],
];

export default function HomePage() {
  const r = useRouter();
  const [authed, setAuthed] = useState(false);
  useEffect(() => {
    const loggedIn = isLoggedIn();
    setAuthed(loggedIn);
    if (loggedIn) {
      r.replace("/dashboard");
    }
  }, [r]);

  return (
    <>
      <section className="grid items-end gap-x-12 gap-y-6 pb-8 pt-4 lg:grid-cols-[1.25fr_1fr] lg:pb-10 lg:pt-8">
        <h1 className="text-[2.5rem] leading-[1.02] tracking-[-0.03em] sm:text-6xl xl:text-7xl">Everything you watch, play and read, in one library.</h1>
        <div>
          <p className="max-w-[46ch] text-lg text-ink-2 sm:text-xl">Pick up where you left off, rate what you finish, and see what your friends thought.</p>
          {!authed && (
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <DemoLogin className="btn" />
              <Link href="/register" className="btn-outline">Start your library</Link>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="try-heading">
        <h2 id="try-heading" className="sr-only">Try it with sample titles</h2>
        <SamplePanels />
        <p className="mt-3 text-ink-2">Go on, press the buttons. These are sample titles, and the color fills as you go.</p>
      </section>

      <section className="mt-20 lg:mt-28">
        <h2 className="max-w-[20ch] text-3xl sm:text-5xl">Four kinds of titles, four colors.</h2>
        <p className="mt-4 max-w-[58ch] text-lg text-ink-2">Shows are blue, movies orange, games green and books red, on every screen. You can scan a hundred titles and know what each one is.</p>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {SHELF.map(([kind, title, poster]) => (
            <li key={title} className="overflow-hidden rounded-[10px]">
              <p className={`kind-${kind} flex h-[3.75rem] items-start bg-(--kind) px-3 py-2 text-[1.0625rem] font-bold leading-tight text-(--on-kind)`}>{title}</p>
              <div className="relative aspect-[2/3]"><Cover src={poster} kind={kind} sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 210px" /></div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20 grid gap-x-12 gap-y-8 lg:mt-28 lg:grid-cols-[1.25fr_1fr]">
        <h2 className="max-w-[18ch] text-3xl sm:text-5xl">Suggestions from people you know.</h2>
        <div className="max-w-[58ch] space-y-4 text-lg text-ink-2">
          <p>Add friends to read what they wrote about the titles you share. The For you page shows what they rated highly that you haven’t added yet, and who liked it.</p>
          <p>Gather titles into lists with a note on each. Any title or list can stay private.</p>
          {!authed && <p className="pt-2"><Link href="/register" className="btn">Start your library</Link></p>}
        </div>
      </section>
    </>
  );
}
