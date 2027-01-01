import { expect, test } from "@playwright/test";
import { accessToken, entry, list, mockApi } from "./mock";

const detail = { mediaId: "2", kind: "BOOK", title: "Foundation", year: 1951, posterUrl: null, externalId: "x", libraryEntry: entry, friendReviews: [] };
const notice = (id: string, readAt: string | null = null) => ({
  id, actorId: "ana", type: "FRIEND_REQUEST", message: `Request ${id}`, targetPath: "/friends", readAt, createdAt: "2026-12-01T00:00:00Z",
});

test.describe("signed out", () => {
  test.beforeEach(({ page, baseURL }) => mockApi(page, baseURL!, false));

  for (const path of ["/friends", "/lists", "/profile", "/discover", "/notifications", "/media/2"]) {
    test(`${path} opens login without showing the page, then returns after sign-in`, async ({ page }) => {
      const calls: string[] = [];
      page.on("request", request => { if (request.url().includes("/api/")) calls.push(request.url()); });
      await page.addInitScript(() => {
        new MutationObserver(() => {
          const heading = document.querySelector("main h1")?.textContent;
          if (heading && !heading.startsWith("Log in")) sessionStorage.setItem("flashed", heading);
        }).observe(document, { childList: true, subtree: true });
      });
      await page.route("**/api/media/2", route => route.fulfill({ json: detail }));
      await page.goto(path);
      await expect(page).toHaveURL(`/login?next=${encodeURIComponent(path)}`);
      expect(calls).toEqual([]);
      expect(await page.evaluate(() => sessionStorage.getItem("flashed"))).toBeNull();

      await page.route("**/api/auth/login", route => route.fulfill({ json: { accessToken, refreshToken: "mock-refresh" } }));
      await page.getByLabel("Email").fill("reader@example.com");
      await page.getByLabel("Password").fill("mock-password");
      await page.getByRole("button", { name: "Log in" }).click();
      await expect(page).toHaveURL(path);
    });
  }

  for (const next of ["https://example.com/x", "//example.com", "/\\example.com", "/.//example.com", "javascript:alert(1)"]) {
    test(`login ignores the unsafe destination ${next}`, async ({ page }) => {
      await page.route("**/api/auth/login", route => route.fulfill({ json: { accessToken, refreshToken: "mock-refresh" } }));
      await page.goto(`/login?next=${encodeURIComponent(next)}`);
      await page.getByRole("button", { name: "Try the demo" }).click();
      await expect(page).toHaveURL("/dashboard");
    });
  }

  test("a rejected login is announced", async ({ page }) => {
    await page.route("**/api/auth/login", route => route.fulfill({ status: 400, json: { error: "Invalid credentials" } }));
    await page.goto("/login");
    await page.getByLabel("Email").fill("reader@example.com");
    await page.getByLabel("Password").fill("wrong");
    await page.getByRole("button", { name: "Log in" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toHaveText("Invalid credentials");
  });
});

test.describe("signed in", () => {
  test.beforeEach(({ page, baseURL }) => mockApi(page, baseURL!));

  test("an expired session returns to the same page after login", async ({ page }) => {
    await page.route("**/api/lists", route => route.fulfill({ status: 401, json: {} }));
    await page.route("**/api/auth/refresh", route => route.fulfill({ status: 401, json: {} }));
    await page.goto("/lists");
    await expect(page).toHaveURL("/login?next=%2Flists");
  });

  test("friend search explains empty results and existing relationships", async ({ page }) => {
    const friend = (friendId: string, status: string) => ({ userId: "me", friendId, friendDisplayName: friendId, status, createdAt: "2026-12-01T00:00:00Z" });
    const friends = [friend("Ana", "ACCEPTED"), friend("Ben", "PENDING")];
    let incoming = [{ requesterId: "Cam", requesterDisplayName: "Cam", createdAt: "2026-12-01T00:00:00Z" }];
    await page.route("**/api/friends", route => route.fulfill({ json: friends }));
    await page.route("**/api/friends/requests", route => route.fulfill({ json: incoming }));
    await page.route("**/api/friends/Cam/accept", route => {
      incoming = [];
      friends.push(friend("Cam", "ACCEPTED"));
      return route.fulfill({ json: {} });
    });
    await page.route("**/api/friends/Dee", route => {
      friends.push(friend("Dee", "PENDING"));
      return route.fulfill({ json: {} });
    });
    await page.route("**/api/users/search?*", route => {
      const query = new URL(route.request().url()).searchParams.get("q");
      const ids = query === "zzz" ? [] : ["me", "Ana", "Ben", "Cam", "Dee"];
      return route.fulfill({ json: ids.map(id => ({ id, displayName: id })) });
    });
    await page.goto("/friends");
    const input = page.getByLabel("Search by name or full email");
    const results = page.locator("section", { has: input });
    await input.fill("zzz");
    await input.press("Enter");
    await expect(results.getByRole("status")).toContainText("No one found for “zzz”");

    await input.fill("a");
    await input.press("Enter");
    await expect(results.getByText("You", { exact: true })).toBeVisible();
    await expect(results.getByText("Friends", { exact: true })).toHaveCount(1);
    await expect(results.getByText("Request sent")).toHaveCount(1);
    await results.getByRole("button", { name: "Accept request" }).click();
    await expect(results.getByText("Friends", { exact: true })).toHaveCount(2);
    await results.getByRole("button", { name: "Add friend" }).click();
    await expect(results.getByText("Request sent")).toHaveCount(2);
    await expect(results.getByRole("button", { name: "Add friend" })).toHaveCount(0);
  });

  test("profile counts books, saves details and shows a newly added title", async ({ page }) => {
    await page.route("**/api/library", route => route.request().method() === "POST"
      ? route.fulfill({ json: { ...entry, id: "9", mediaId: "9", kind: "MOVIE", title: "Dune 0", rating: null, status: "PLANNED" } })
      : route.fallback());
    await page.goto("/profile");
    await expect(page.getByText("Books", { exact: true }).locator("..")).toContainText("1");
    await page.getByLabel("Bio").fill("Reads a lot");
    const saved = page.waitForRequest(request => request.method() === "PATCH");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    expect((await saved).postDataJSON()).toEqual({ displayName: "Reader", bio: "Reads a lot" });

    await page.getByRole("button", { name: "Add to library" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder("Search and pick...").fill("Dune");
    await dialog.getByRole("button", { name: /Dune 0/ }).click();
    const status = dialog.getByLabel("Library status");
    await status.selectOption("IN_PROGRESS");
    await dialog.getByLabel("Current progress").fill("5");
    await status.selectOption("DROPPED");
    const added = page.waitForRequest(request => request.method() === "POST");
    await dialog.getByRole("button", { name: "Add to library" }).click();
    expect((await added).postDataJSON()).toMatchObject({ status: "DROPPED", progressCurrent: null, progressTotal: null });
    await expect(page.getByText("2 items")).toBeVisible();
    await expect(page.getByRole("link", { name: "Dune 0", exact: true })).toBeVisible();
  });

  test("a suggestion disappears once it is in the library", async ({ page }) => {
    await page.route("**/api/recommendations?*", route => route.fulfill({
      json: [{ mediaId: "9", kind: "MOVIE", title: "Arrival", year: 2016, externalId: "a", posterUrl: null, score: 5, reason: "Ana rated it 5" }],
    }));
    await page.route("**/api/library", route => route.fulfill({ json: { ...entry, id: "9", mediaId: "9", title: "Arrival" } }));
    await page.goto("/discover");
    await page.getByRole("article").getByRole("button", { name: "Add to library" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Add to library" }).click();
    await expect(page.getByRole("article")).toHaveCount(0);
  });

  test("the score can be cleared and retyped", async ({ page }) => {
    await page.goto("/dashboard");
    await page.getByText("Update entry").click();
    const score = page.getByLabel("Numeric rating");
    await score.click();
    await page.keyboard.press("End");
    for (let i = 0; i < 3; i++) await page.keyboard.press("Backspace");
    await expect(score).toHaveValue("");
    await page.keyboard.type("3.5");
    await expect(score).toHaveValue("3.5");
    const saved = page.waitForRequest("**/api/library/1/review");
    await page.getByRole("button", { name: "Update review" }).click();
    expect((await saved).postDataJSON()).toMatchObject({ rating: 3.5 });
  });

  test("blank progress asks the API to clear it", async ({ page }) => {
    await page.route("**/api/library", route => route.fulfill({ json: [{ ...entry, status: "IN_PROGRESS", progressCurrent: 5, progressTotal: 10 }] }));
    await page.goto("/dashboard");
    await page.getByText("Update entry").click();
    await page.getByLabel("Total progress for Foundation").fill("");
    const saved = page.waitForRequest("**/api/library/1");
    await page.getByRole("button", { name: "Save update" }).click();
    expect((await saved).postDataJSON()).toMatchObject({ progressCurrent: 5, clearProgressCurrent: false, clearProgressTotal: true });
    await expect(page.getByText("Progress: 5", { exact: true })).toBeVisible();
  });

  test("inbox read state updates the navigation count", async ({ page }) => {
    await page.route("**/api/notifications", route => route.fulfill({ json: { unreadCount: 2, notifications: [notice("one"), notice("two"), notice("old", "2026-12-02T00:00:00Z")] } }));
    await page.route("**/api/notifications/read-all", route => route.fulfill({ status: 204 }));
    await page.goto("/notifications");
    const inbox = page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: /Inbox/ });
    await expect(inbox).toHaveText(/2 unread/);
    await expect(inbox).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("main").getByLabel("Unread")).toHaveCount(2);
    await page.getByRole("button", { name: "Mark all read" }).click();
    await expect(page.getByRole("main").getByLabel("Unread")).toHaveCount(0);
    await expect(inbox).toHaveText("Inbox");
  });

  test("the mobile menu shows unread count, traps focus and closes with Escape", async ({ page }) => {
    await page.route("**/api/notifications", route => route.fulfill({ json: { unreadCount: 3, notifications: [] } }));
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/lists");
    const opener = page.getByRole("button", { name: "Open menu, 3 unread" });
    await opener.click();
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu.getByRole("link", { name: "Inbox 3 unread" })).toBeVisible();
    await expect(menu).toBeFocused();
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press("Tab");
      expect(await menu.evaluate(node => node.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("the add dialog keeps focus and returns it on close", async ({ page }) => {
    await page.goto("/dashboard");
    const opener = page.getByRole("button", { name: "Add something new" });
    await opener.click();
    const dialog = page.getByRole("dialog");
    for (const key of ["Shift+Tab", "Tab", "Tab", "Tab", "Tab", "Tab"]) {
      await page.keyboard.press(key);
      expect(await dialog.evaluate(node => node !== document.activeElement && node.contains(document.activeElement))).toBe(true);
    }
    await dialog.getByPlaceholder("Search and pick...").pressSequentially("Dune");
    await expect(dialog.getByPlaceholder("Search and pick...")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("closing header search returns focus to its button", async ({ page }) => {
    await page.goto("/dashboard");
    const button = page.getByRole("button", { name: "Search", exact: true });
    await button.click();
    await expect(page.getByLabel("Search media")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
  });

  test("library type filters expose which one is selected", async ({ page }) => {
    await page.goto("/dashboard");
    const movies = page.getByRole("button", { name: /Movies/ });
    await expect(movies).toHaveAttribute("aria-pressed", "false");
    await movies.click();
    await expect(movies).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Try a different filter.")).toBeVisible();
  });

  test("a title page manages list membership and removes its entry", async ({ page }) => {
    await page.route("**/api/media/2", route => route.fulfill({ json: detail }));
    await page.route("**/api/lists/l1/items/i1", route => route.fulfill({ status: 204 }));
    await page.route("**/api/library/1", route => route.fulfill({ status: 204 }));
    page.on("dialog", dialog => dialog.accept());
    await page.goto("/media/2");
    await page.getByRole("button", { name: "✓ Favorites" }).click();
    await expect(page.getByRole("button", { name: "Favorites", exact: true })).toHaveAttribute("aria-pressed", "false");
    await page.getByText("Update entry").click();
    await page.getByRole("button", { name: "Remove from library" }).click();
    await expect(page.getByText("In your library")).toHaveCount(0);
  });

  test("lists can be created, renamed and deleted", async ({ page }) => {
    const created = { ...list, id: "l2", name: "Weekend", items: [] };
    await page.route("**/api/lists", route => route.request().method() === "POST" ? route.fulfill({ json: created }) : route.fallback());
    await page.route("**/api/lists/l2", route => route.request().method() === "DELETE"
      ? route.fulfill({ status: 204 })
      : route.fulfill({ json: { ...created, ...route.request().postDataJSON() } }));
    page.on("dialog", dialog => dialog.accept());
    await page.goto("/lists");
    await page.getByLabel("Name").fill("Weekend");
    await page.getByRole("button", { name: "Create list" }).click();
    await expect(page.getByRole("heading", { name: "Weekend" })).toBeVisible();
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("Name").nth(1).fill("Sunday");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByRole("heading", { name: "Sunday" })).toBeVisible();
    await page.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Favorites" })).toBeVisible();
    await expect(page.getByText("Sunday")).toHaveCount(0);
  });

  test("pages have distinct titles and work under the security policy", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", message => { if (/Content Security Policy/i.test(message.text())) violations.push(message.text()); });
    await page.route("**/api/media/2", route => route.fulfill({ json: detail }));
    await page.route("**/api/users/ana/profile", route => route.fulfill({ json: { id: "ana", displayName: "Ana", bio: null, createdAt: "2026-06-15T00:00:00Z", entries: [] } }));
    for (const [path, title] of [["/dashboard", "Library"], ["/lists", "Lists"], ["/friends", "Friends"], ["/notifications", "Inbox"], ["/discover", "For you"], ["/profile", "Profile"], ["/profile/ana", "Reader profile"], ["/media/2", "Title details"]]) {
      const response = await page.goto(path);
      await expect(page).toHaveTitle(`${title} · Media Tracker`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    }
    expect(violations).toEqual([]);
  });
});
