import { fileURLToPath } from "node:url";
import { expect, type Page } from "@playwright/test";
import { exportBackup, LIBRARY_KEY } from "../../src/utils/library";
import { editor, output, seedEmptyScriptDraft, test } from "./browser-fixtures";
import { serveReactRuntime } from "./react-runtime";

test("all workspace panels close with Escape and restore focus to their opener", async ({ page }) => {
  await page.goto("/");
  for (const [button, name, view] of [
    ["Settings", "Settings"],
    ["Settings", "Help", "Help"],
    ["Settings", "Keyboard shortcuts", "Keyboard shortcuts"],
    ["Browse examples", "Examples"],
    ["My playgrounds", "My playgrounds"],
  ]) {
    const opener = page.getByRole("button", { name: button, exact: true });
    await opener.press("Enter");
    if (view) await page.getByRole("dialog", { name: "Settings", exact: true })
      .getByRole("button", { name: view, exact: true }).press("Enter");
    const panel = page.getByRole("dialog", { name, exact: true });
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(opener).toBeFocused();
  }
});

const syntaxError = 'const message = "Hello, world";\n\nconsole.log(';
const typeError = 'interface User {\n  id: number;\n  name: string;\n}\n\nconst user: User = { id: "A42", name: "Taylor" };\nconsole.log(user.name);';

async function openPanel(page: Page, opener: string, name: string) {
  await page.getByRole("button", { name: opener, exact: true }).click();
  await expect(page.getByRole("dialog", { name, exact: true })).toBeVisible();
}

async function seedLibrary(page: Page) {
  const now = Date.now();
  const backup = exportBackup([
    { id: "collections", name: "Work with arrays", updatedAt: now - 8 * 60_000,
      state: { mode: "js", language: "javascript", code: "[1, 2, 3].map(value => value * 2)" } },
    { id: "types", name: "Type narrowing", updatedAt: now - 2 * 3_600_000,
      state: { mode: "js", language: "typescript", code: 'type Result = "ready" | "loading";' } },
    { id: "counter", name: "Counter component", updatedAt: now - 2 * 86_400_000,
      state: { mode: "react", language: "javascript", code: "export default () => <p>Hello</p>;", css: "" } },
    { id: "layout", name: "Responsive layout", updatedAt: now - 3 * 86_400_000,
      state: { mode: "web", language: "javascript", code: "", html: "<main>Hello</main>", css: "", webJs: "" } },
    { id: "objects", name: "Object utilities", updatedAt: now - 4 * 86_400_000,
      state: { mode: "js", language: "javascript", code: 'Object.keys({ status: "ready" })' } },
    { id: "generic", name: "Generic function", updatedAt: now - 5 * 86_400_000,
      state: { mode: "js", language: "typescript", code: "const identity = <T>(value: T): T => value;" } },
  ]);
  await page.addInitScript(([key, value]) => {
    if (window.top === window) localStorage.setItem(key, value);
  }, [LIBRARY_KEY, backup] as const);
}

const scenes = [
  { name: "js-empty", path: "/", async ready(page: Page) {
    await expect(page.getByRole("group", { name: "Start from" })).toBeVisible();
    await expect(output(page)).toContainText("No output yet");
  } },
  { name: "js-error", path: "/", async ready(page: Page) {
    await editor(page).fill([
      'console.log("Ready", 42, true, null);',
      'console.warn("High reading", 78, false);',
      'throw new Error("Unable to refresh the preview.\\nCheck the input and try again.");',
    ].join("\n"));
    const rows = output(page).locator(".console-output-row");
    await expect(rows).toHaveCount(3);
    for (const row of await rows.all()) {
      await expect(row.getByRole("button", { name: "Copy output" })).toHaveCSS("height", "20px");
    }
    const error = rows.last();
    await expect(error.getByText("Runtime", { exact: true })).toBeVisible();
    await expect(error.getByRole("button", { name: /^Go to line 3, column / })).toHaveCSS("height", "20px");
    await expect(error.locator(".console-error-line")).toHaveCSS("align-items", "baseline");
    await expect(page.locator(".cm-lint-marker-error").first()).toBeVisible();
    await error.hover();
  } },
  { name: "ts-type-error", path: "/typescript", async ready(page: Page) {
    await editor(page).fill(typeError);
    await expect(output(page).getByText("Type", { exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".cm-lint-marker-error").first()).toBeVisible();
  } },
  { name: "web", path: "/web", async ready(page: Page) {
    const preview = page.frameLocator('iframe[title="Web preview"]');
    await expect(preview.getByRole("heading", { name: "Hello, Web" })).toBeVisible();
    await page.getByRole("button", { name: "Console", exact: true }).click();
    await expect(output(page)).toContainText("Preview ready.");
  } },
  { name: "react", path: "/react", async ready(page: Page) {
    const preview = page.frameLocator('iframe[title="React preview"]');
    await expect(preview.getByRole("heading", { name: "React Playground" })).toBeVisible({ timeout: 15_000 });
    await expect(preview.getByRole("button", { name: "Increment" })).toBeVisible();
  } },
  { name: "settings", path: "/", async ready(page: Page) {
    await openPanel(page, "Settings", "Settings");
    await expect(page.getByRole("switch", { name: "Clear console on run" })).toBeVisible();
  } },
  { name: "examples", path: "/", async ready(page: Page) {
    await openPanel(page, "Browse examples", "Examples");
    await expect(page.getByRole("searchbox", { name: "Search examples" })).toBeFocused();
  } },
  { name: "my-playgrounds", path: "/", async ready(page: Page) {
    await openPanel(page, "My playgrounds", "My playgrounds");
    await expect(page.getByRole("list", { name: "Saved playgrounds" }).getByRole("listitem")).toHaveCount(6);
  } },
  { name: "share", path: "/", async ready(page: Page) {
    await page.getByRole("button", { name: "Multiply a number", exact: true }).click();
    await expect(output(page)).toContainText("6");
    await page.getByRole("button", { name: "Share", exact: true }).click();
    const linkActions = page.getByRole("group", { name: "Link", exact: true }).getByRole("button");
    await expect(linkActions).toHaveText(["Copy link", "Copy selection link", "Copy embed code"]);
    const exportActions = page.getByRole("group", { name: "Export", exact: true }).getByRole("button");
    await expect(exportActions).toHaveText(["Export as image"]);
  } },
  { name: "mobile-js", path: "/", async ready(page: Page) {
    await editor(page).fill(syntaxError);
    await expect(page.getByRole("status", { name: "Console activity" })).toHaveText("1 console error");
    await expect(page.locator(".cm-lint-marker-error").first()).toBeVisible();
  } },
] as const;

test.describe("Revamp screenshots", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "Capture each screen once in Chromium");
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion: "reduce" });

  test("light default JavaScript with no saved preferences", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator(".cm-editor")).toHaveAttribute("data-syntax-theme", "one-light");
    await expect(editor(page)).toContainText("Paste your code here");
    await expect(output(page).getByText("6", { exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const path = fileURLToPath(new URL("../../reports/revamp/light-default-js.png", import.meta.url));
    await page.screenshot({ path, animations: "disabled", caret: "hide" });
  });

  for (const theme of ["light", "dark"] as const) {
    for (const scene of scenes) {
      test(`${theme} ${scene.name}`, async ({ page, context }) => {
        await page.addInitScript((scheme) => {
          if (window.top !== window) return;
          localStorage.setItem("jspark:interfaceTheme", JSON.stringify(scheme));
          localStorage.setItem("jspark:syntaxTheme", scheme === "dark" ? "one-dark" : "one-light");
        }, theme);
        if (scene.name === "mobile-js") await page.setViewportSize({ width: 375, height: 812 });
        if (scene.name === "my-playgrounds") await seedLibrary(page);
        if (scene.name === "react") await serveReactRuntime(context);
        if (scene.name === "js-empty" || scene.name === "share") await seedEmptyScriptDraft(page);

        await page.goto(scene.path);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await scene.ready(page);
        await page.evaluate(() => document.fonts.ready);
        const path = fileURLToPath(new URL(`../../reports/revamp/${theme}-${scene.name}.png`, import.meta.url));
        await page.screenshot({ path, animations: "disabled", caret: "hide" });
      });
    }
  }
});
