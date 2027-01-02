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
    await page.getByRole("button", { name: "Edit profile" }).click();
    await page.getByLabel("Bio").fill("Reads a lot");
    const saved = page.waitForRequest(request => request.method() === "PATCH");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    expect((await saved).postDataJSON()).toEqual({ displayName: "Reader", bio: "Reads a lot" });
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "Add title" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder("Search movies by title").fill("Dune");
    await dialog.getByRole("button", { name: /Dune 0/ }).click();
    const status = dialog.getByLabel("Library status");
    await status.selectOption("IN_PROGRESS");
    await expect(dialog.getByRole("spinbutton")).toHaveCount(0);
    await status.selectOption("DROPPED");
    const added = page.waitForRequest(request => request.method() === "POST");
    await dialog.getByRole("button", { name: "Add to library" }).click();
    expect((await added).postDataJSON()).toMatchObject({ status: "DROPPED", progressCurrent: null, progressTotal: null });
    await expect(page.getByRole("link", { name: "2 titles" })).toBeVisible();
    await expect(page.getByText("Movies", { exact: true }).locator("..")).toContainText("1 title");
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
    await page.getByRole("button", { name: "Edit Foundation" }).click();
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
    await page.getByRole("button", { name: "Edit Foundation" }).click();
    await page.getByLabel("Pages in your edition").fill("");
    const saved = page.waitForRequest("**/api/library/1");
    await page.getByRole("button", { name: "Save update" }).click();
    expect((await saved).postDataJSON()).toMatchObject({ progressCurrent: 5, clearProgressCurrent: false, clearProgressTotal: true });
    await expect(page.getByRole("article").getByText("5", { exact: true }).first()).toBeVisible();
  });

  test("inbox read state updates the navigation count", async ({ page }) => {
    await page.route("**/api/notifications", route => route.fulfill({ json: { unreadCount: 2, notifications: [notice("one"), notice("two"), notice("old", "2026-12-02T00:00:00Z")] } }));
    await page.route("**/api/notifications/read-all", route => route.fulfill({ status: 204 }));
    await page.goto("/notifications");
    const inbox = page.getByRole("banner").getByRole("link", { name: /Inbox/ });
    await expect(inbox).toHaveText(/2 unread/);
    await expect(inbox).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("main").getByLabel("Unread")).toHaveCount(2);
    await page.getByRole("button", { name: "Mark all read" }).click();
    await expect(page.getByRole("main").getByLabel("Unread")).toHaveCount(0);
    await expect(inbox).toHaveText("Inbox");
  });

  test("phone navigation reaches every section, the inbox and the account menu", async ({ page }) => {
    await page.route("**/api/notifications", route => route.fulfill({ json: { unreadCount: 3, notifications: [] } }));
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/lists");
    const sections = page.getByRole("navigation", { name: "Main sections" });
    await expect(sections.getByRole("link")).toHaveText(["Library", "For you", "Lists", "Friends"]);
    await expect(sections.getByRole("link", { name: "Lists" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: "Inbox 3 unread" })).toBeInViewport({ ratio: 1 });

    const account = page.getByRole("button", { name: "Account" });
    await account.click();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Sign out" })).toHaveCount(0);
    await expect(account).toBeFocused();
    await account.click();
    await page.getByRole("link", { name: "Profile" }).click();
    await expect(page).toHaveURL("/profile");
    await expect(page.getByRole("link", { name: "Profile" })).toHaveCount(0);
  });

  test("an editing panel traps focus, closes with Escape and returns focus", async ({ page }) => {
    await page.goto("/dashboard");
    const opener = page.getByRole("button", { name: "Edit Foundation" });
    await opener.click();
    const panel = page.getByRole("dialog", { name: "Edit Foundation" });
    await expect(panel).toBeFocused();
    for (let i = 0; i < 16; i++) {
      await page.keyboard.press("Tab");
      expect(await panel.evaluate(node => node.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("progress can be added and finished from the library", async ({ page }) => {
    const show = { ...entry, kind: "SHOW", title: "Severance", status: "IN_PROGRESS", progressCurrent: 6, progressTotal: 10, rating: null, reviewBody: null };
    await page.route("**/api/library", route => route.fulfill({ json: [show] }));
    await page.route("**/api/library/1", route => route.fulfill({ json: { ...show, progressCurrent: 7, ...route.request().postDataJSON() } }));
    await page.goto("/dashboard");
    const added = page.waitForRequest("**/api/library/1");
    await page.getByRole("button", { name: "Add 1 to Severance" }).click();
    expect((await added).postDataJSON()).toEqual({ progressCurrent: 7 });
    await expect(page.getByRole("article").first()).toContainText("7 of 10");
    const finished = page.waitForRequest("**/api/library/1");
    await page.getByRole("button", { name: "Mark Severance finished" }).click();
    expect((await finished).postDataJSON()).toEqual({ status: "COMPLETED" });
    await expect(page.getByRole("dialog").getByRole("button", { name: "Add review" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "In progress" })).toHaveCount(0);
  });

  test("a finished season leads to the next one", async ({ page }) => {
    const show = { ...entry, externalId: "95396", kind: "SHOW", title: "Severance", status: "IN_PROGRESS", seasonNumber: 1, progressCurrent: 8, progressTotal: 9, rating: null, reviewBody: null };
    let saved = show;
    await page.route("**/api/library", route => route.fulfill({ json: [saved] }));
    await page.route("**/api/library/1", route => route.fulfill({ json: saved = { ...saved, ...route.request().postDataJSON() } }));
    await page.route("**/api/media/shows/95396/seasons", route => route.fulfill({ json: [{ number: 1, name: "Season 1", episodeCount: 9 }, { number: 2, name: "Season 2", episodeCount: 10 }] }));
    await page.goto("/dashboard");
    await expect(page.getByText("Season 1", { exact: true })).toBeVisible();
    await expect(page.getByText("of 9 episodes")).toBeVisible();
    await page.getByRole("button", { name: "Add 1 to Severance" }).click();
    await page.getByRole("button", { name: "Start season 2 of Severance" }).click();
    await expect(page.getByText("Season 2", { exact: true })).toBeVisible();
    await expect(page.getByText("of 10 episodes")).toBeVisible();
    expect(saved).toMatchObject({ seasonNumber: 2, progressCurrent: 0, progressTotal: 10 });

    await page.getByRole("button", { name: "Add 1 to Severance" }).click();
    await page.getByRole("button", { name: "Edit Severance" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Season", { exact: true }).selectOption("1");
    await expect(dialog.getByLabel("Episodes watched")).toHaveValue("0");
    await expect(dialog.getByLabel("Episodes this season")).toHaveValue("9");
    await dialog.getByLabel("Season", { exact: true }).selectOption("");
    await dialog.getByRole("button", { name: "Save update" }).click();
    await expect(dialog.getByText("Saved")).toBeVisible();
    expect(saved).toMatchObject({ seasonNumber: null, clearSeasonNumber: true });
  });

  test("seasons can be typed when they cannot be looked up", async ({ page }) => {
    const show = { ...entry, externalId: "95396", kind: "SHOW", title: "Severance", status: "PAUSED", seasonNumber: null, progressCurrent: 6, progressTotal: 10 };
    await page.route("**/api/library", route => route.fulfill({ json: [show] }));
    await page.route("**/api/media/shows/**", route => route.fulfill({ status: 503, json: { error: "down" } }));
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Edit Severance" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("spinbutton", { name: "Season", exact: true }).fill("2");
    await expect(dialog.getByLabel("Episodes watched")).toHaveValue("6");
    const saved = page.waitForRequest(request => request.method() === "PATCH");
    await dialog.getByRole("button", { name: "Save update" }).click();
    expect((await saved).postDataJSON()).toMatchObject({ seasonNumber: 2, progressCurrent: 6, progressTotal: 10 });
  });

  test("a book suggests its page count and keeps your edition's", async ({ page }) => {
    const book = { ...entry, externalId: "/works/OL46125W", status: "IN_PROGRESS", progressCurrent: null, progressTotal: null, progressUnit: null, rating: null, reviewBody: null };
    let saved = book;
    await page.route("**/api/library", route => route.fulfill({ json: [saved] }));
    await page.route("**/api/library/1", route => route.fulfill({ json: saved = { ...saved, ...route.request().postDataJSON() } }));
    await page.route("**/api/media/books/OL46125W/pages", route => route.fulfill({ json: { pages: 255 } }));
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Edit Foundation" }).click();
    const dialog = page.getByRole("dialog");
    const pages = dialog.getByLabel("Pages in your edition");
    await expect(pages).toHaveValue("255");
    await pages.fill("296");
    await dialog.getByLabel("Current page").fill("80");
    await dialog.getByRole("button", { name: "Save update" }).click();
    await expect(dialog.getByText("Saved")).toBeVisible();
    expect(saved).toMatchObject({ progressUnit: "PAGES", progressCurrent: 80, progressTotal: 296 });
    await page.keyboard.press("Escape");
    await expect(page.getByText("Page 80 of 296").first()).toBeVisible();

    await page.getByRole("button", { name: "Edit Foundation" }).click();
    await expect(dialog.getByText("Most editions have about 255 pages")).toBeVisible();
    await expect(pages).toHaveValue("296");
  });

  test("games count hours and older numbers stay plain", async ({ page }) => {
    const game = { ...entry, kind: "GAME", title: "Hollow Knight", status: "IN_PROGRESS", progressCurrent: 18, progressTotal: null, progressUnit: "HOURS", rating: null, reviewBody: null };
    const older = { ...entry, id: "3", mediaId: "4", title: "Dune", status: "IN_PROGRESS", progressCurrent: 5, progressTotal: 20, progressUnit: null, rating: null, reviewBody: null };
    await page.route("**/api/library", route => route.fulfill({ json: [game, older] }));
    await page.route("**/api/library/1", route => route.fulfill({ json: { ...game, ...route.request().postDataJSON() } }));
    await page.goto("/dashboard");
    await expect(page.getByText("hours played")).toBeVisible();
    await expect(page.getByText(/^Page/)).toHaveCount(0);
    await page.getByRole("button", { name: "Update progress for Hollow Knight" }).click();
    await page.getByLabel("New progress for Hollow Knight").fill("20.5");
    const saved = page.waitForRequest(request => request.method() === "PATCH");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    expect((await saved).postDataJSON()).toEqual({ progressCurrent: 20.5 });
    await expect(page.getByText("20.5 hours").first()).toBeVisible();
  });

  test("movies hide saved numbers without changing them", async ({ page }) => {
    const movie = { ...entry, kind: "MOVIE", title: "Inception", status: "IN_PROGRESS", progressCurrent: 45, progressTotal: 148, rating: null, reviewBody: null };
    await page.route("**/api/library", route => route.fulfill({ json: [movie] }));
    await page.route("**/api/library/1", route => route.fulfill({ json: { ...movie, ...route.request().postDataJSON() } }));
    await page.goto("/dashboard");
    await expect(page.getByText("Started", { exact: true })).toBeVisible();
    await expect(page.getByText("148")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Update progress for Inception" })).toHaveCount(0);
    await page.getByRole("button", { name: "Edit Inception" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("spinbutton")).toHaveCount(0);
    let saved = page.waitForRequest(request => request.method() === "PATCH");
    await dialog.getByRole("button", { name: "Save update" }).click();
    expect((await saved).postDataJSON()).toEqual({ status: "IN_PROGRESS", privateEntry: false });
    await page.keyboard.press("Escape");
    saved = page.waitForRequest(request => request.method() === "PATCH");
    await page.getByRole("button", { name: "Mark Inception finished" }).click();
    expect((await saved).postDataJSON()).toEqual({ status: "COMPLETED" });
  });

  test("hours typed before choosing another status are not saved", async ({ page }) => {
    await page.route("**/api/search**", route => route.fulfill({ json: [{ kind: "GAME", externalId: "9767", title: "Hollow Knight", year: 2017, posterUrl: null }] }));
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Add title" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Games" }).click();
    await dialog.getByPlaceholder("Search games by title").fill("Hollow");
    await dialog.getByRole("button", { name: /Hollow Knight/ }).click();
    await dialog.getByLabel("Library status").selectOption("IN_PROGRESS");
    await dialog.getByLabel("Hours played").fill("5");
    await dialog.getByLabel("Library status").selectOption("DROPPED");
    const added = page.waitForRequest(request => request.method() === "POST");
    await dialog.getByRole("button", { name: "Add to library" }).click();
    expect((await added).postDataJSON()).toMatchObject({ status: "DROPPED", progressCurrent: null, progressUnit: null });
  });

  test("typed progress survives a failed save", async ({ page }) => {
    await page.route("**/api/library", route => route.fulfill({ json: [{ ...entry, status: "IN_PROGRESS", progressCurrent: 5, progressTotal: 100 }] }));
    await page.route("**/api/library/1", route => route.fulfill({ status: 503, json: { error: "Busy" } }));
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Update progress for Foundation" }).click();
    const field = page.getByLabel("New progress for Foundation");
    await field.fill("42");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await expect(field).toHaveValue("42");
  });

  test("the add dialog keeps focus and returns it on close", async ({ page }) => {
    await page.goto("/dashboard");
    const opener = page.getByRole("button", { name: "Add title" });
    await opener.click();
    const dialog = page.getByRole("dialog");
    for (const key of ["Shift+Tab", "Tab", "Tab", "Tab", "Tab", "Tab"]) {
      await page.keyboard.press(key);
      expect(await dialog.evaluate(node => node !== document.activeElement && node.contains(document.activeElement))).toBe(true);
    }
    await dialog.getByPlaceholder("Search movies by title").pressSequentially("Dune");
    await expect(dialog.getByPlaceholder("Search movies by title")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("closing header search on a phone returns focus to its button", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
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
    await page.getByRole("button", { name: "Favorites", pressed: true }).click();
    await expect(page.getByRole("button", { name: "Favorites", exact: true })).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: "Edit entry" }).click();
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
    await page.getByRole("button", { name: "New list" }).click();
    await page.getByLabel("Name").fill("Weekend");
    await page.getByRole("button", { name: "Create list" }).click();
    await expect(page.getByRole("heading", { name: "Weekend" })).toBeVisible();
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await page.getByLabel("Name").fill("Sunday");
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
