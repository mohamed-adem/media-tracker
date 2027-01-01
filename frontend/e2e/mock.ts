import type { Page } from "@playwright/test";

const payload = Buffer.from(JSON.stringify({ sub: "me", email: "reader@example.com" })).toString("base64url");
export const accessToken = `mock.${payload}.mock`;
export const entry = {
  id: "1", mediaId: "2", kind: "BOOK", title: "Foundation", year: 1951, posterUrl: null, status: "COMPLETED",
  progressCurrent: null, progressTotal: null, privateEntry: false, rating: 4.5, reviewBody: "Old review",
  createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z",
};
export const list = {
  id: "l1", name: "Favorites", description: "", privateList: true,
  items: [{ id: "i1", mediaId: "2", kind: "BOOK", title: "Foundation", year: 1951, posterUrl: null, position: 0, note: null }],
};
export const badGateway = { status: 502, contentType: "text/html", body: "<html><body><h1>502 Bad Gateway</h1></body></html>" };

/** Serves every API call from fixtures. Tests add their own routes afterwards to override them. */
export async function mockApi(page: Page, baseURL: string, signedIn = true) {
  if (signedIn) await page.addInitScript(token => {
    localStorage.setItem("accessToken", token);
    localStorage.setItem("refreshToken", "mock-refresh");
  }, accessToken);
  await page.route("**/*", route => {
    const { origin, pathname } = new URL(route.request().url());
    if (!pathname.startsWith("/api/")) return origin === baseURL ? route.continue() : route.abort();
    switch (pathname) {
      case "/api/users/me":
        return route.fulfill({ json: { email: "reader@example.com", displayName: "Reader", bio: "", createdAt: "2026-06-15T00:00:00Z" } });
      case "/api/notifications": return route.fulfill({ json: { unreadCount: 0, notifications: [] } });
      case "/api/library": return route.fulfill({ json: [entry] });
      case "/api/library/1": return route.fulfill({ json: { ...entry, ...route.request().postDataJSON() } });
      case "/api/lists": return route.fulfill({ json: [list] });
      case "/api/lists/l1/items/i1":
        return route.fulfill({ json: { ...list, items: [{ ...list.items[0], ...route.request().postDataJSON() }] } });
      case "/api/search":
        return route.fulfill({
          json: Array.from({ length: 8 }, (_, i) => ({ kind: "MOVIE", externalId: `${i}`, title: `Dune ${i}`, year: 2000, posterUrl: null })),
        });
      default: return route.fulfill({ json: [] });
    }
  });
}
