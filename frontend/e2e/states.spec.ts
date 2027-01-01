import { expect, test } from "@playwright/test";
import { badGateway, list, mockApi } from "./mock";

test.beforeEach(({ page, baseURL }) => mockApi(page, baseURL!));

const pages = [
  { path: "/lists", api: "/api/lists", message: "load your lists", empty: "No lists yet", ready: "1 item · Private" },
  { path: "/friends", api: "/api/friends", message: "load your friends", empty: "No friends yet", ready: "No friends yet" },
  { path: "/discover", api: "/api/recommendations", message: "load your suggestions", empty: "Nothing to suggest yet", ready: "Nothing to suggest yet" },
  { path: "/notifications", api: "/api/notifications", message: "load your inbox", empty: "Nothing new", ready: "Nothing new" },
  { path: "/profile", api: "/api/library", message: "load your profile", empty: "0 titles", ready: "1 title" },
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
    await expect(main.getByText(ready).first()).toBeVisible();
    await expect(main.getByRole("alert")).toHaveCount(0);
  });
}

test("an HTML error page from the host is never shown as a message", async ({ page }) => {
  await page.route("**/api/library/1", route => route.fulfill(badGateway));
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Edit Foundation" }).click();
  await page.getByRole("button", { name: "Save update" }).click();
  await expect(page.getByText("Request failed (502). Please try again.")).toBeVisible();
  await expect(page.getByText(/Bad Gateway/)).toHaveCount(0);
});

test("updating an entry keeps an unsaved review draft", async ({ page }) => {
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Edit Foundation" }).click();
  const review = page.getByPlaceholder("Write a short review (optional)");
  await review.fill("Unsaved draft");
  await page.getByLabel("Numeric rating").fill("3");
  await page.getByLabel("Private entry").check();
  await page.getByRole("button", { name: "Save update" }).click();
  await expect(page.getByRole("article").getByText("Private", { exact: true })).toBeVisible();
  await expect(review).toHaveValue("Unsaved draft");
  await expect(page.getByLabel("Numeric rating")).toHaveValue("3");
});

test("saving list details keeps an unsaved note", async ({ page }) => {
  await page.route("**/api/lists/l1", route => route.fulfill({ json: { ...list, ...route.request().postDataJSON() } }));
  await page.goto("/lists");
  await page.getByRole("button", { name: "Add note for Foundation" }).click();
  const note = page.getByRole("textbox", { name: "Note" });
  await note.fill("Read first");
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await page.getByLabel("Name").fill("Renamed");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("heading", { name: "Renamed" })).toBeVisible();
  await expect(note).toHaveValue("Read first");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(note).toHaveCount(0);
  await expect(page.getByRole("listitem").getByText("Read first")).toBeVisible();
});

test("a failed note save keeps what was typed", async ({ page }) => {
  await page.route("**/api/lists/l1/items/i1", route => route.fulfill(badGateway));
  await page.goto("/lists");
  await page.getByRole("button", { name: "Add note for Foundation" }).click();
  await page.getByRole("textbox", { name: "Note" }).fill("Read first");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Note" })).toHaveValue("Read first");
});

for (const viewport of [{ width: 375, height: 667 }, { width: 1280, height: 720 }]) {
  test(`the add dialog fits and scrolls at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Add title" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByPlaceholder("Search movies by title").fill("Dune");
    const last = dialog.getByRole("button", { name: /Dune 7/ });
    await expect(last).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
  });
}
