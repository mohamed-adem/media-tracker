"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isDemoToken, loadAccessToken, logout, subscribeToSession } from "@/lib/auth";
import MobileMenu from "./MobileMenu";
import UnreadBadge from "./UnreadBadge";
import HeaderSearch from "./HeaderSearch";
import { useQuickAdd } from "./QuickAddProvider";
import { apiFetch } from "@/lib/api";
import type { NotificationSummary } from "@/types";

const navLinks = [
  { href: "/dashboard", label: "Library" },
  { href: "/discover", label: "For you" },
  { href: "/lists", label: "Lists" },
  { href: "/friends", label: "Friends" },
  { href: "/notifications", label: "Inbox" },
  { href: "/profile", label: "Profile" },
];

export default function Header() {
  const token = useSyncExternalStore(subscribeToSession, loadAccessToken, () => null);
  const authed = Boolean(token);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const pathname = usePathname();
  const r = useRouter();
  const quickAdd = useQuickAdd();

  useEffect(() => {
    if (!authed) {
      setUnreadCount(0);
      return;
    }
    apiFetch<NotificationSummary>("/api/notifications")
      .then((summary) => setUnreadCount(summary.unreadCount))
      .catch(() => setUnreadCount(0));
  }, [pathname, authed]);

  useEffect(() => {
    function updateUnread(event: Event) {
      const count = (event as CustomEvent<number>).detail;
      if (typeof count === "number") setUnreadCount(count);
    }
    window.addEventListener("notifications:changed", updateUnread);
    return () => window.removeEventListener("notifications:changed", updateUnread);
  }, []);

  function doLogout() {
    logout();
    r.push("/login");
  }

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-ink/15 bg-bg-base/92 backdrop-blur-xl">
        {isDemoToken(token) && (
          <p className="bg-ink px-3 py-1.5 text-center text-xs text-paper">
            <strong className="mr-2 text-[#f58b76]">Shared demo</strong>
            Other visitors can see your edits. The sample library resets daily.
          </p>
        )}
        <div className="group/bar mx-auto flex h-16 max-w-[1440px] items-center px-4 sm:px-6 lg:px-10">
          <Link href="/" className="group flex items-center gap-2.5" aria-label="Media Tracker home">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-black text-white transition group-hover:rotate-6">M</span>
            <span className="font-bold tracking-[-0.04em] text-text-primary max-lg:group-has-[input]/bar:hidden">media tracker</span>
          </Link>

          <nav className="ml-6 hidden items-center gap-0.5 xl:flex" aria-label="Primary navigation">
            {authed &&
              navLinks.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${
                      active
                        ? "bg-ink text-paper"
                        : "text-text-secondary hover:bg-bg-hover hover:text-text-primary"
                    }`}
                  >
                    {link.label}
                    {link.href === "/notifications" && <UnreadBadge count={unreadCount} />}
                  </Link>
                );
              })}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {authed && <HeaderSearch />}
            {authed && (
              <button onClick={() => quickAdd?.openQuickAdd("MOVIE")} className="btn !hidden md:!inline-flex">
                Add to library
              </button>
            )}
            {authed && (
              <button onClick={doLogout} className="btn-ghost !hidden xl:!inline-flex">
                Sign out
              </button>
            )}

            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen(true)}
              className="btn-ghost relative !p-2 xl:!hidden"
              aria-label={unreadCount > 0 ? `Open menu, ${unreadCount} unread` : "Open menu"}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M3 12h18M3 6h18M3 18h18" />
              </svg>
              {unreadCount > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-accent" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu drawer */}
      <MobileMenu open={menuOpen} onClose={closeMenu} authed={authed} unreadCount={unreadCount} onLogout={doLogout} />
    </>
  );
}
