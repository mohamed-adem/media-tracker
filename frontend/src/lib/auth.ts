const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

const ACCESS_KEY = "accessToken";
const REFRESH_KEY = "refreshToken";
const SESSION_CHANGE = "session:changed";
export const DEMO_EMAIL = "demo@mediatracker.app";

// Display only. The API is responsible for verifying the token and authorizing requests.
export function isDemoToken(token: string | null): boolean {
  const payload = token?.split(".")[1];
  if (!payload) return false;
  try {
    const claims = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return claims.email?.toLowerCase() === DEMO_EMAIL;
  } catch {
    return false;
  }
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


export function authHeader(): Record<string, string> {
  const t = loadAccessToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}


export async function refreshAccessToken(): Promise<string | null> {
  try {
    const rt = loadRefreshToken();
    if (!rt) return null;

    const res = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ refreshToken: rt }),
    });

    if (!res.ok) {
      logout();
      return null;
    }

    const data = (await res.json()) as { accessToken: string; refreshToken?: string };

    if (data.refreshToken) {
      saveTokens(data.accessToken, data.refreshToken);
    } else {
      setAccessToken(data.accessToken);
    }

    return data.accessToken;
  } catch {
    return null;
  }
}
