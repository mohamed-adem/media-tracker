const PATHS = {
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.3-4.3",
  bell: "M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Zm4 11.5a2.2 2.2 0 0 0 4 0",
  plus: "M12 5v14M5 12h14",
  close: "M18 6 6 18M6 6l12 12",
  check: "m5 12.5 4.5 4.5L19 7.5",
  up: "M12 19V5m-6 6 6-6 6 6",
  down: "M12 5v14m6-6-6 6-6-6",
  back: "M19 12H5m6 6-6-6 6-6",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  library: "M4 4h4v16H4zM10 4h4v16h-4zM16.2 5l3.4-.8L23 19l-3.4.8z",
  foryou: "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z",
  lists: "M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01",
  friends: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6.5 9c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.5c2.2.8 3.5 2.8 3.5 5.5",
  MOVIE: "M3 5h18v14H3zM7.5 5v14M16.5 5v14M3 12h18",
  SHOW: "M3 7h18v12H3zM8 3l4 4 4-4",
  GAME: "M7 8h10a5 5 0 0 1 5 5.5c-.3 3-3.5 4-5.2 1.8L15.5 14h-7l-1.3 1.3C5.5 17.5 2.3 16.5 2 13.5A5 5 0 0 1 7 8Zm0 2.5v2M6 11.5h2M16.5 11.5h.01",
  BOOK: "M12 6.5C10 5 7 4.5 3 4.5v13c4 0 7 .5 9 2 2-1.5 5-2 9-2v-13c-4 0-7 .5-9 2Zm0 0v13",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, size = 22, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
