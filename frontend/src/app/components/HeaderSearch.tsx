"use client";

import { useEffect, useRef, useState } from "react";
import { useMediaSearch } from "@/hooks/useMediaSearch";
import { useQuickAdd } from "./QuickAddProvider";
import Icon from "./Icon";
import SearchResults from "./SearchResults";

/** Always visible on wide screens. Narrow screens open it from a button, over the header. */
export default function HeaderSearch() {
  const [expanded, setExpanded] = useState(false);
  const [q, setQ] = useState("");
  const { results, loading, failed, retry } = useMediaSearch(q, "ALL", 6);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const quickAdd = useQuickAdd();

  useEffect(() => {
    function closeOutside(event: MouseEvent) {
      if (wrapperRef.current?.contains(event.target as Node)) return;
      setExpanded(false);
      setQ("");
    }
    document.addEventListener("mousedown", closeOutside);
    return () => document.removeEventListener("mousedown", closeOutside);
  }, []);

  useEffect(() => {
    if (expanded) inputRef.current?.focus();
  }, [expanded]);

  function close() {
    setExpanded(false);
    setQ("");
    // The button is hidden on wide screens, where focus simply stays in the field.
    buttonRef.current?.focus();
  }

  return (
    <div ref={wrapperRef}>
      <button ref={buttonRef} type="button" onClick={() => setExpanded(true)} className="icon-btn lg:!hidden" aria-label="Search" aria-expanded={expanded}>
        <Icon name="search" />
      </button>
      <div className={`${expanded ? "max-lg:flex" : "max-lg:hidden"} items-center gap-1 max-lg:absolute max-lg:inset-0 max-lg:z-10 max-lg:bg-surface max-lg:px-4 sm:max-lg:px-6 lg:relative lg:mr-1 lg:w-64 xl:w-[19rem]`}>
        <input
          ref={inputRef}
          className="input"
          placeholder="Search to add a title"
          aria-label="Search media"
          value={q}
          onChange={(event) => setQ(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Escape") close(); }}
        />
        <button type="button" className="icon-btn lg:!hidden" aria-label="Close search" onClick={close}><Icon name="close" /></button>

        {q.trim() && (
          <div className="absolute inset-x-4 top-full z-50 mt-2 max-h-[70dvh] overflow-y-auto rounded-[10px] border bg-surface shadow-[0_12px_32px_rgb(16_20_28/0.18)] sm:max-lg:inset-x-6 lg:inset-x-auto lg:right-0 lg:w-96">
            {!results.length && (
              <div role="status" className="p-4 text-ink-2">
                {loading ? "Searching…" : failed ? (
                  <>Search unavailable. <button type="button" className="link" onClick={retry}>Retry</button></>
                ) : "No matches found."}
              </div>
            )}
            <SearchResults items={results} onPick={(item) => { setExpanded(false); setQ(""); quickAdd?.openQuickAdd(item.kind, item); }} />
          </div>
        )}
      </div>
    </div>
  );
}
