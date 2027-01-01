"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { isLoggedIn, loginPath } from "@/lib/auth";

/**
 * Hook that requires authentication.
 * Redirects to /login if not authenticated, and keeps reporting `loading` while it does
 * so signed-out visitors never see the page or trigger its requests.
 */
export function useRequireAuth() {
  const r = useRouter();
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    if (isLoggedIn()) {
      setAuthed(true);
    } else {
      r.replace(loginPath());
    }
  }, [r]);

  return { authed, loading: !authed };
}
