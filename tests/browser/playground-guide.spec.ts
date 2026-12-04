import { expect } from "@playwright/test";
import { editor, test } from "./browser-fixtures";

const guideSelector = "#playground-guide";

test.describe("prerendered playground guides", () => {
  test.use({ javaScriptEnabled: false });

  test("each mode has its own readable guide below the initial viewport", async ({ page }) => {
    for (const [path, heading] of [
      ["/", "Online JavaScript Compiler & Playground"],
      ["/typescript", "TypeScript Playground Online — Type Checking & npm"],
      ["/web", "HTML, CSS & JS Online Editor with Live Preview"],
      ["/react", "React Playground — JSX Compiler & Live Preview"],
    ]) {
      await page.goto(path);
      const title = page.locator(guideSelector).getByRole("heading", { name: heading, level: 1 });
      await expect(title).toBeVisible();
      await expect(title).not.toBeInViewport();
      await title.scrollIntoViewIfNeeded();
      await expect(title).toBeInViewport();
    }
    await page.goto("/embed");
    await expect(page.locator(guideSelector)).toHaveCount(0);
  });
});

test("editor scrolling stays inside the workspace and the guide follows the active mode", async ({ page }) => {
  await page.goto("/");
  const code = editor(page);
  const guide = page.locator(guideSelector);
  await expect(code).toBeVisible();
  const workspaceFillsViewport = await page.locator(".playground").evaluate((node) => {
    const { top, bottom } = node.getBoundingClientRect();
    return top === 0 && bottom === window.innerHeight;
  });
  expect(workspaceFillsViewport).toBe(true);
  await expect(guide).not.toBeInViewport();
  const scroller = page.locator(".playground .cm-scroller");
  await code.fill("// A long script\n".repeat(160));
  await scroller.evaluate((node) => { node.scrollTop = 0; });
  await scroller.hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => scroller.evaluate((node) => node.scrollTop)).toBeGreaterThan(0);
  await expect(guide).not.toBeInViewport();

  const toolbar = page.getByRole("navigation", { name: "Playground modes" });
  await toolbar.getByRole("link", { name: "TypeScript", exact: true }).click();
  const title = guide.getByRole("heading", { level: 1 });
  await expect(title).toHaveText("TypeScript Playground Online — Type Checking & npm");
  await toolbar.hover();
  await page.mouse.wheel(0, 600);
  await expect(title).toBeInViewport();

  await guide.getByRole("link", { name: "JavaScript playground", exact: true }).click();
  await expect(title).toHaveText("Online JavaScript Compiler & Playground");
  await expect(title).not.toBeInViewport();

  await page.goto("/embed");
  await expect(code).toBeVisible();
  await expect(guide).toHaveCount(0);
});

test("booting a prerendered workspace leaves its guide in place", async ({ page }) => {
  let release = () => {};
  const blocked = new Promise<void>((resolve) => { release = resolve; });
  await page.route(/\/assets\/app-[^/]+\.js$/, async (route) => {
    await blocked;
    await route.continue();
  });
  const loadedGuideBundles: string[] = [];
  page.on("request", (request) => {
    if (/\/assets\/PlaygroundGuide-[^/]+\.js$/.test(request.url())) loadedGuideBundles.push(request.url());
  });

  try {
    await page.goto("/", { waitUntil: "commit" });
    const staticGuide = await page.locator(guideSelector).elementHandle();
    release();
    await expect(editor(page)).toBeVisible();
    expect(await staticGuide.evaluate((node, selector) => document.querySelector(selector) === node, guideSelector)).toBe(true);
    expect(loadedGuideBundles).toHaveLength(0);
  } finally {
    release();
  }
});
