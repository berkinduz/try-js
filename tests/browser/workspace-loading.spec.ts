import { expect } from "@playwright/test";
import { editor, test } from "./browser-fixtures";

const vanillaBundle = /\/assets\/VanillaPlayground-[^/]+\.js$/;

test("initial navigation downloads the active workspace entry", async ({ page }) => {
  const loaded = new Set<string>();
  page.on("request", (request) => {
    const match = new URL(request.url()).pathname.match(/\/assets\/(JsPlayground|VanillaPlayground|ReactPlayground|ScreenshotModal|Gallery)-[^/]+\.js$/);
    if (match) loaded.add(match[1]);
  });
  await page.goto("/");
  await expect(editor(page)).toBeVisible();
  expect([...loaded]).toEqual(["JsPlayground"]);

  await page.getByRole("link", { name: "Web", exact: true }).click();
  const webPreview = page.locator('iframe[title="Web preview"]');
  await expect(webPreview).toBeVisible();
  await expect(webPreview).toHaveAttribute("srcdoc", /^<!doctype html>/i);
  await expect(webPreview.contentFrame().getByRole("heading", { name: "Hello, Web" })).toBeVisible();
  expect([...loaded]).toEqual(["JsPlayground", "VanillaPlayground"]);

  await page.getByRole("link", { name: "React", exact: true }).click();
  const reactPreview = page.locator('iframe[title="React preview"]');
  await expect(reactPreview).toBeVisible();
  await expect(reactPreview).toHaveAttribute("srcdoc", /^<!doctype html>/i);
  expect([...loaded]).toEqual(["JsPlayground", "VanillaPlayground", "ReactPlayground"]);
});

test("a workspace chunk failure shows a reload action and can recover", async ({ page }) => {
  let blockWorkspace = true;
  await page.route(vanillaBundle, (route) => blockWorkspace
    ? route.fulfill({ status: 503, headers: { "Cache-Control": "no-store" } })
    : route.continue());
  await page.goto("/");
  await page.getByRole("link", { name: "Web", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("The editor could not load");
  blockWorkspace = false;
  await Promise.all([
    page.waitForEvent("load"),
    page.getByRole("button", { name: "Reload editor" }).click(),
  ]);
  await expect(editor(page)).toHaveAttribute("aria-label", "HTML code editor");
});
