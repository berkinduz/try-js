import { expect } from "@playwright/test";
import { editor, test } from "./browser-fixtures";

test("the workspace loads its Geist Sans font locally on narrow screens", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  const requests: string[] = [];
  page.on("response", (response) => {
    if (response.url().endsWith(".woff2") && response.ok()) requests.push(response.url());
  });
  await page.goto("/");
  await expect(editor(page)).toBeVisible();
  const loaded = await page.evaluate(async () => {
    const faces = await document.fonts.load('650 14px "Geist Variable"', "TryJS");
    return {
      family: getComputedStyle(document.body).fontFamily,
      faces: faces.length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  expect(loaded.family).toContain("Geist Variable");
  expect(loaded.faces).toBeGreaterThan(0);
  expect(loaded.overflow).toBeLessThanOrEqual(0);
  expect(requests.some((url) => url.startsWith(new URL(page.url()).origin) && url.includes("geist-latin-"))).toBe(true);
});

test("a slow font stylesheet does not block the editor", async ({ page }) => {
  const stylesheet = /^https:\/\/fonts\.googleapis\.com\/css2/;
  let releaseCss = () => {};
  const delayedCss = new Promise<void>((resolve) => { releaseCss = resolve; });
  await page.route(stylesheet, async (route) => {
    await delayedCss;
    await route.fulfill({ contentType: "text/css", body: "" });
  });
  await page.goto("/", { waitUntil: "commit" });
  const response = page.waitForResponse(stylesheet);
  try {
    await expect(editor(page)).toBeVisible({ timeout: 4000 });
  } finally {
    releaseCss();
    await response;
  }
});
