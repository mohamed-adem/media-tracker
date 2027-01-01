import { expect, test, type Page, type Route } from "@playwright/test";

const demoEmail = "demo@mediatracker.app";
const personalEmail = "reader@example.com";
const entry = { id: "1", mediaId: "2", kind: "BOOK", title: "Foundation", status: "PLANNED" };

function tokens(email: string) {
  const payload = Buffer.from(JSON.stringify({ email, typ: "access" })).toString("base64url");
  return { accessToken: `mock.${payload}.mock`, refreshToken: "mock-refresh" };
}

test.beforeEach(async ({ page, baseURL }) => {
  // Prevent external calls even if a local build has a hosted API configured.
  await page.route("**/*", route => {
    const { origin, pathname } = new URL(route.request().url());
    if (!pathname.startsWith("/api/")) return origin === baseURL ? route.continue() : route.abort();

    if (pathname === "/api/auth/login") {
      return route.fulfill({ json: tokens(route.request().postDataJSON().email) });
    }
    if (pathname === "/api/auth/refresh") {
      return route.fulfill({ json: tokens(personalEmail) });
    }
    const auth = route.request().headers().authorization;
    const email = [personalEmail, demoEmail].find(e => auth === `Bearer ${tokens(e).accessToken}`);
    if (!email) return route.fulfill({ status: 401, json: {} });

    switch (pathname) {
      case "/api/users/me": return route.fulfill({ json: { email, displayName: "Reader" } });
      case "/api/notifications": return route.fulfill({ json: { unreadCount: 0 } });
      case "/api/library": return route.fulfill({ json: [entry] });
      case "/api/feed":
      case "/api/lists": return route.fulfill({ json: [] });
      default: return route.fulfill({ status: 404, json: {} });
    }
  });
});

async function openDemo(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page).toHaveURL("/dashboard");
  await expect(page.getByRole("link", { name: entry.title, exact: true })).toBeVisible();
}

test("one click opens the shared demo and its label persists on mobile", async ({ page }) => {
  await openDemo(page);
  const label = page.getByRole("banner").getByText("Shared demo", { exact: true });
  await expect(label).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/lists");
  await expect(label).toBeInViewport();
});

test("the registration demo button opens the same collection and sign-out clears its label", async ({ page }) => {
  await page.goto("/register");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByText("1 entry")).toBeVisible();
  await expect(page.getByText("Shared demo")).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL("/login");
  await expect(page.getByText("Shared demo")).toHaveCount(0);
});

test("slow demo sign-in shows progress and supports a retry", async ({ page }) => {
  const pending = Promise.withResolvers<Route>();
  await page.route("**/api/auth/login", pending.resolve, { times: 1 });
  await page.goto("/login");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("button", { name: "Opening demo…" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Log in" })).toBeDisabled();
  await expect(page.getByText(/Still connecting/)).toBeVisible({ timeout: 8000 });
  await (await pending.promise).fulfill({ status: 503, json: {} });
  await page.getByRole("button", { name: "Retry demo" }).click();
  await expect(page.getByText("1 entry")).toBeVisible();
});

test("personal login shows an empty library only after a successful response", async ({ page }) => {
  const pending = Promise.withResolvers<Route>();
  await page.route("**/api/library", pending.resolve, { times: 1 });
  await page.goto("/login");
  await page.getByLabel("Email").fill(personalEmail);
  await page.getByLabel("Password").fill("mock-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Loading library…")).toBeVisible();
  await expect(page.getByText("0 entries")).toHaveCount(0);
  await (await pending.promise).fulfill({ json: [] });
  await expect(page.getByText("0 entries")).toBeVisible();
  await expect(page.getByText("Shared demo")).toHaveCount(0);
});

for (const state of ["signed out", "expired", "refreshable"]) {
  test(`${state} session never flashes empty library counts`, async ({ page }) => {
    await page.addInitScript(() => {
      // Preserve evidence across a full-page redirect, even for a single render.
      new MutationObserver(() => {
        if (document.body?.textContent?.includes("0 entries")) sessionStorage.setItem("flashed", "yes");
      }).observe(document, { childList: true, subtree: true, characterData: true });
    });
    if (state !== "signed out") {
      await page.goto("/login");
      await page.evaluate(() => {
        localStorage.setItem("accessToken", "expired");
        localStorage.setItem("refreshToken", "mock-refresh");
      });
      if (state === "expired") {
        await page.route("**/api/auth/refresh", route => route.fulfill({ status: 401, json: {} }));
      }
    }
    await page.goto("/dashboard");
    if (state === "refreshable") {
      await expect(page.getByText("1 entry")).toBeVisible();
    } else {
      await expect(page).toHaveURL("/login");
      expect(await page.evaluate(() => localStorage.getItem("accessToken"))).toBeNull();
    }
    expect(await page.evaluate(() => sessionStorage.getItem("flashed"))).toBeNull();
  });
}

test("profile and feed outages leave the collection and demo label available", async ({ page }) => {
  await page.route("**/api/{users/me,feed}", route => route.fulfill({ status: 503, json: {} }));
  await openDemo(page);
  await expect(page.getByRole("heading", { name: "Your library" })).toBeVisible();
  await expect(page.getByText("Friend activity is temporarily unavailable.")).toBeVisible();
  await expect(page.getByText("Shared demo")).toBeVisible();
});

test("a library failure offers retry instead of displaying an empty collection", async ({ page }) => {
  await page.route("**/api/library", route => route.fulfill({ status: 503, json: {} }), { times: 1 });
  await page.goto("/");
  await page.getByRole("button", { name: "Try the demo" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("load your library");
  await expect(page.getByText("0 entries")).toHaveCount(0);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("1 entry")).toBeVisible();
});

test("header search can retry a provider failure without changing the query", async ({ page }) => {
  await openDemo(page);
  const result = { title: "Dune", externalId: "123", kind: "BOOK", year: 1965 };
  await page.route("**/api/search?*", route => route.fulfill({ json: [result] }));
  await page.route("**/api/search?*", route => route.fulfill({ status: 503, json: {} }), { times: 1 });
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByPlaceholder("Search media...").fill("Dune");
  const retry = page.waitForRequest("**/api/search?*");
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  const params = new URL((await retry).url()).searchParams;
  expect(Object.fromEntries(params)).toMatchObject({ q: "Dune", limit: "6", kind: "ALL" });
  await expect(page.getByRole("button", { name: /Dune.*1965.*BOOK/ })).toBeVisible();
});

test("quick add cancels an outdated search when a newer query arrives", async ({ page }) => {
  await openDemo(page);
  const first = Promise.withResolvers<Route>();
  await page.route("**/api/search?*", route => route.fulfill({
    json: [{ title: "Arrival", externalId: "321", kind: "MOVIE" }],
  }));
  await page.route("**/api/search?*", first.resolve, { times: 1 });
  await page.getByRole("button", { name: "Add something new" }).click();
  const input = page.getByPlaceholder("Search and pick...");
  await input.fill("Dune");
  const outdated = await first.promise;
  const channel = new URL(outdated.request().url()).searchParams.get("channel");
  expect(channel).toBeTruthy();
  const replacement = page.waitForRequest("**/api/search?*");
  const canceled = page.waitForEvent("requestfailed", request => request === outdated.request());
  await input.fill("Arrival");
  await canceled;
  const params = new URL((await replacement).url()).searchParams;
  expect(Object.fromEntries(params)).toMatchObject({ q: "Arrival", channel });
  await expect(page.getByRole("button", { name: /Arrival.*MOVIE/ })).toBeVisible();
});
