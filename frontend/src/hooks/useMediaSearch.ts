import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { MediaKind, SearchItem } from "@/types";

export function useMediaSearch(input: string, kind: MediaKind | "ALL", limit: number) {
  const query = input.trim();
  const channel = useRef<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<SearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setResults([]);
    setLoading(Boolean(query));
    if (!query) return;

    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        // Each mounted search box supersedes only its own previous requests.
        channel.current ??= crypto.randomUUID?.() ?? null;
        const params = new URLSearchParams({ q: query, limit: String(limit), kind });
        if (channel.current) params.set("channel", channel.current);
        const data = await apiFetch<SearchItem[]>(`/api/search?${params}`, { signal });
        if (!signal.aborted) setResults(data);
      } catch {
        if (!signal.aborted) setFailed(true);
      } finally {
        if (!signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, kind, limit, attempt]);

  return { results, loading, failed, retry: () => setAttempt(n => n + 1) };
}
