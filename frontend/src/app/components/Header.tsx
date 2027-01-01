"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isDemoToken, loadAccessToken, logout, subscribeToSession } from "@/lib/auth";
import UnreadBadge from "./UnreadBadge";
import HeaderSearch from "./HeaderSearch";
import Icon, { type IconName } from "./Icon";
import { useQuickAdd } from "./QuickAddProvider";
import { apiFetch } from "@/lib/api";
import type { NotificationSummary } from "@/types";

const NAV: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard", label: "Library", icon: "library" },
  { href: "/discover", label: "For you", icon: "foryou" },
  { href: "/lists", label: "Lists", icon: "lists" },
  { href: "/friends", label: "Friends", icon: "friends" },
];

export default function Header() {
  const token = useSyncExternalStore(subscribeToSession, loadAccessToken, () => null);
  const authed = Boolean(token);
  const [unreadCount, setUnreadCount] = useState(0);
  const pathname = usePathname();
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

  const current = (href: string) => (pathname === href ? "page" as const : undefined);

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface">
        {isDemoToken(token) && (
          <p className="bg-ink px-4 py-1.5 text-center text-sm text-white">
            <strong>Shared demo</strong>
            <span className="ml-2 text-white/85">Visitors see each other’s edits. Resets daily.</span>
          </p>
        )}
        <div className="relative mx-auto flex h-16 max-w-[1440px] items-center gap-1 px-4 sm:px-6 lg:h-[72px] lg:px-12">
          <Link href={authed ? "/dashboard" : "/"} className="mr-2 whitespace-nowrap rounded-sm text-[1.375rem] font-bold tracking-[-0.02em] lg:mr-7 lg:text-2xl">
            Media Tracker
          </Link>

          {authed ? (
            <>
              <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
                {NAV.map(({ href, label }) => (
                  <Link key={href} href={href} aria-current={current(href)} className="tab text-[1.0625rem]">{label}</Link>
                ))}
              </nav>
              <div className="ml-auto flex items-center gap-1 lg:gap-2">
                <HeaderSearch />
                <Link href="/notifications" className="icon-btn relative aria-[current=page]:bg-sunken" aria-current={current("/notifications")}>
                  <Icon name="bell" />
                  <span className="sr-only">Inbox</span>
                  <UnreadBadge count={unreadCount} />
                </Link>
                <AccountMenu />
                <button onClick={() => quickAdd?.openQuickAdd("MOVIE")} className="btn max-lg:!w-11 max-lg:!px-0" aria-label="Add title">
                  <Icon name="plus" size={20} className="lg:hidden" />
                  <span className="max-lg:hidden">Add title</span>
                </button>
              </div>
            </>
          ) : (
            <nav className="ml-auto flex items-center gap-1 sm:gap-2" aria-label="Primary navigation">
              <Link href="/login" className="btn-quiet" aria-current={current("/login")}>Log in</Link>
              <Link href="/register" className="btn max-sm:!px-3" aria-current={current("/register")}>Register</Link>
            </nav>
          )}
        </div>
      </header>

      {authed && (
        <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Main sections">
          {NAV.map(({ href, label, icon }) => (
            <Link key={href} href={href} aria-current={current(href)} className="flex h-16 flex-col items-center justify-center gap-0.5 text-sm font-semibold text-ink-2 -outline-offset-4 aria-[current=page]:text-ink">
              <span className={`flex h-7 w-14 items-center justify-center rounded-full ${pathname === href ? "bg-ink text-white" : ""}`}><Icon name={icon} size={21} /></span>
              {label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

function AccountMenu() {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const r = useRouter();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: Event) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={wrapper} className="relative">
      <button ref={button} type="button" className="icon-btn aria-expanded:bg-sunken" aria-label="Account" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen((value) => !value)}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" /><path d="M4.5 20.5c.8-3.8 3.7-6 7.5-6s6.7 2.2 7.5 6" />
        </svg>
      </button>
      {open && (
        <div id="account-menu" className="absolute right-0 top-full mt-2 w-48 rounded-[10px] border bg-surface p-1.5 shadow-[0_12px_32px_rgb(16_20_28/0.18)]">
          <Link href="/profile" className="btn-quiet w-full !justify-start">Profile</Link>
          <button type="button" className="btn-quiet w-full !justify-start" onClick={() => { logout(); r.push("/login"); }}>Sign out</button>
        </div>
      )}
    </div>
  );
}
