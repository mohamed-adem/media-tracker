import { expect, test } from "@playwright/test";

const payload = Buffer.from(JSON.stringify({ email: "reader@example.com" })).toString("base64url");
const accessToken = `mock.${payload}.mock`;
const entry = {
  id: "1", mediaId: "2", kind: "BOOK", title: "Foundation", year: 1951, posterUrl: null, status: "COMPLETED",
  progressCurrent: null, progressTotal: null, privateEntry: false, rating: 4.5, reviewBody: "Old review",
  createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z",
};
const list = {
  id: "l1", name: "Favorites", description: "", privateList: true,
  items: [{ id: "i1", mediaId: "2", kind: "BOOK", title: "Foundation", year: 1951, posterUrl: null, position: 0, note: null }],
};
const badGateway = { status: 502, contentType: "text/html", body: "<html><body><h1>502 Bad Gateway</h1></body></html>" };

test.beforeEach(async ({ page, baseURL }) => {
  await page.addInitScript(token => {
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
});

const pages = [
  { path: "/lists", api: "/api/lists", message: "load your lists", empty: "No lists yet", ready: "1 item · Private" },
  { path: "/friends", api: "/api/friends", message: "load your friends", empty: "No friends yet", ready: "No friends yet" },
  { path: "/discover", api: "/api/recommendations", message: "load your suggestions", empty: "Nothing to suggest yet", ready: "Nothing to suggest yet" },
  { path: "/notifications", api: "/api/notifications", message: "load your inbox", empty: "Nothing new", ready: "Nothing new" },
  { path: "/profile", api: "/api/library", message: "load your profile", empty: "0 items", ready: "1 items" },
];

for (const { path, api, message, empty, ready } of pages) {
  test(`${path} distinguishes loading and failure from an empty account`, async ({ page }) => {
    const main = page.getByRole("main");
    const release = Promise.withResolvers<void>();
    let failing = true;
    await page.route(url => url.pathname === api, async route => {
      if (!failing) return route.fallback();
      await release.promise;
      await route.fulfill(badGateway);
    });
    const requested = page.waitForRequest(request => new URL(request.url()).pathname === api);

    await page.goto(path);
    await requested;
    await expect(main.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(main.getByText(empty)).toHaveCount(0);

    release.resolve();
    await expect(main.getByRole("alert")).toContainText(message);
    await expect(main.getByText(empty)).toHaveCount(0);
    await expect(main.getByText(/Bad Gateway/)).toHaveCount(0);

    failing = false;
    await main.getByRole("button", { name: "Try again" }).click();
    await expect(main.getByText(ready)).toBeVisible();
    await expect(main.getByRole("alert")).toHaveCount(0);
  });
}

test("an HTML error page from the host is never shown as a message", async ({ page }) => {
  await page.route("**/api/library/1", route => route.fulfill(badGateway));
  await page.goto("/dashboard");
  await page.getByText("Update entry").click();
  await page.getByRole("button", { name: "Save update" }).click();
  await expect(page.getByText("Request failed (502). Please try again.")).toBeVisible();
  await expect(page.getByText(/Bad Gateway/)).toHaveCount(0);
});

test("updating an entry keeps an unsaved review draft", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByText("Update entry").click();
  const review = page.getByPlaceholder("Write a short review (optional)");
  await review.fill("Unsaved draft");
  await page.getByLabel("Numeric rating").fill("3");
  await page.getByLabel("Private entry").check();
  await page.getByRole("button", { name: "Save update" }).click();
  await expect(page.getByRole("article").getByText("Private", { exact: true })).toBeVisible();
  await expect(review).toHaveValue("Unsaved draft");
  await expect(page.getByLabel("Numeric rating")).toHaveValue("3");
});

test("saving a note keeps unsaved list details", async ({ page }) => {
  await page.goto("/lists");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  const form = page.locator("form", { has: page.getByRole("button", { name: "Save changes" }) });
  await form.getByLabel("Name").fill("Renamed");
  await page.getByLabel("Note").fill("Read first");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByRole("button", { name: "Save note" })).toBeDisabled();
  await expect(page.getByLabel("Note")).toHaveValue("Read first");
  await expect(form.getByLabel("Name")).toHaveValue("Renamed");
});

for (const viewport of [{ width: 375, height: 667 }, { width: 1280, height: 720 }]) {
  test(`the add dialog fits and scrolls at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Add something new" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder("Search and pick...").fill("Dune");
    const last = dialog.getByRole("button", { name: /Dune 7/ });
    await expect(last).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  });
}
