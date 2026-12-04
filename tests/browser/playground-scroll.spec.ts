import { expect, type Locator, type Page } from "@playwright/test";
import { editor, test } from "./browser-fixtures";
import { serveReactRuntime } from "./react-runtime";

async function expectWheelStaysInPanel(page: Page, panel: Locator, name: string) {
  await panel.hover();
  await page.mouse.wheel(0, 600);
  const scrollY = await page.evaluate(() => new Promise<number>((resolve) => {
    // Wheel dispatch returns before the browser applies the scroll.
    requestAnimationFrame(() => requestAnimationFrame(() => resolve(window.scrollY)));
  }));
  expect.soft(scrollY, `Wheel over ${name} moved the page`).toBe(0);
  if (scrollY) await page.evaluate(() => window.scrollTo(0, 0));
}

for (const { name, path, previewTitle, previewSource } of [
  { name: "JavaScript", path: "/", previewTitle: null, previewSource: null },
  { name: "TypeScript", path: "/typescript", previewTitle: null, previewSource: null },
  { name: "Web", path: "/web", previewTitle: "Web preview", previewSource: "<h1>Short preview</h1>" },
  { name: "React", path: "/react", previewTitle: "React preview", previewSource: "export default function App() { return <h1>Short preview</h1>; }" },
] as const) {
  test(`${name} panels contain wheel scrolling and the page header still scrolls`, async ({ page, context }) => {
    if (path === "/react") await serveReactRuntime(context);
    await page.goto(path);
    await expect(editor(page)).toBeVisible();

    if (previewTitle) {
      await editor(page).fill(previewSource);
      const preview = page.getByTitle(previewTitle);
      await expect(preview.contentFrame().getByRole("heading", { name: "Short preview" })).toBeVisible();
      await expectWheelStaysInPanel(page, preview, "the short preview iframe");
      await expectWheelStaysInPanel(page, page.locator(".preview-editor__files"), "the file tabs");
      await page.getByRole("button", { name: "Console", exact: true }).click();
      await expectWheelStaysInPanel(page, page.getByRole("separator", { name: "Console height" }), "the console divider");
    }

    await expectWheelStaysInPanel(page, page.locator(".cm-scroller:visible"), "the short editor");
    await expectWheelStaysInPanel(page, page.getByRole("region", { name: /console output/i }), "the short console");
    await expectWheelStaysInPanel(page, page.locator(".split-pane__divider"), "the workspace divider");

    await page.getByRole("navigation", { name: "Playground modes" }).hover();
    await page.mouse.wheel(0, 600);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
}

test("a long preview scrolls internally and stops at its own boundary", async ({ page }) => {
  await page.goto("/web");
  await editor(page).fill('<main style="height: 2400px"><h1>Long preview</h1></main>');
  const preview = page.getByTitle("Web preview");
  const body = preview.contentFrame().locator("body");
  await expect(body.getByRole("heading", { name: "Long preview" })).toBeVisible();

  await expectWheelStaysInPanel(page, preview, "the long preview iframe");
  await expect.poll(() => body.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await body.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expectWheelStaysInPanel(page, preview, "the bottom of the preview iframe");
});
