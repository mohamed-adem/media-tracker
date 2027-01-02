const ACCESS_KEY = "accessToken";
const REFRESH_KEY = "refreshToken";
const SESSION_CHANGE = "session:changed";
export const DEMO_EMAIL = "demo@mediatracker.app";

// Display only. The API is responsible for verifying the token and authorizing requests.
function readClaims(token: string | null): { sub?: string; email?: string } {
  const payload = token?.split(".")[1];
  if (!payload) return {};
  try {
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch {
    return {};
  }
}

export function isDemoToken(token: string | null): boolean {
  return readClaims(token).email?.toLowerCase() === DEMO_EMAIL;
}

export function currentUserId(): string | undefined {
  return readClaims(loadAccessToken()).sub;
}

export function subscribeToSession(onChange: () => void) {
  window.addEventListener(SESSION_CHANGE, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(SESSION_CHANGE, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function saveTokens(accessToken: string, refreshToken: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(REFRESH_KEY, refreshToken);
  setAccessToken(accessToken);
}

export function setAccessToken(accessToken: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(ACCESS_KEY, accessToken);
  window.dispatchEvent(new Event(SESSION_CHANGE));
}

export function loadAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ACCESS_KEY);
}

export function loadRefreshToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(REFRESH_KEY);
}

export function isLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  return !!localStorage.getItem(ACCESS_KEY);
}


export function logout() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  window.dispatchEvent(new Event(SESSION_CHANGE));
}

/** Login URL that remembers the current page. The dashboard is the default, so it is left out. */
export function loginPath(): string {
  const here = window.location.pathname + window.location.search;
  // Two expired requests can both redirect. The later one must not ask to return to the login page.
  if (window.location.pathname === "/login") return here;
  return here === "/dashboard" ? "/login" : `/login?next=${encodeURIComponent(here)}`;
}

/** Page to open after signing in. Only paths on this site are accepted. */
export function afterLoginPath(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  if (next) {
    try {
      const url = new URL(next, window.location.origin);
      if (url.origin === window.location.origin && !url.pathname.startsWith("//")) return url.pathname + url.search;
    } catch {
      // Fall through to the default page.
    }
  }
  return "/dashboard";
}
