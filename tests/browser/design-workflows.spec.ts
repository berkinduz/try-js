import { expect } from "@playwright/test";
import { encodeToHash } from "../../src/utils/share";
import { editor, output, shortcut, test } from "./browser-fixtures";

test("toasts and feedback leave the editor and console at the same height", async ({ page }) => {
  await page.goto("/");
  const code = editor(page);
  const panels = page.locator(".split-pane__left, .split-pane__right");
  const heights = () => panels.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().height));
  const original = await heights();

  for (const count of [1, 2, 3]) {
    await code.fill(`console.log("Run ${count}");`);
    await expect(output(page)).toContainText(`Run ${count}`);
  }
  const feedback = page.getByRole("complementary", { name: "What are you trying today?" });
  await expect(feedback).toBeVisible();
  expect(await heights()).toEqual(original);

  await page.evaluate(() => Object.defineProperty(navigator.clipboard, "writeText", { value: async () => {} }));
  await code.press(`${shortcut}+Shift+C`);
  const toast = page.getByText("Code copied", { exact: true });
  await expect(toast).toBeVisible();
  expect(await heights()).toEqual(original);
  expect((await toast.boundingBox())!.y).toBeLessThan((await feedback.boundingBox())!.y);
});

test("automatic runs stay out of the action bar and manual mode keeps a Run button", async ({ page }) => {
  await page.goto("/");
  const run = page.getByRole("button", { name: "Run code", exact: true });
  await expect(run).toHaveCount(0);
  await editor(page).fill('console.log("Runs automatically")');
  await expect(output(page)).toContainText("Runs automatically");

  await page.getByRole("switch", { name: "Auto-run", exact: true }).uncheck();
  await page.getByRole("button", { name: "Clear console" }).click();
  await editor(page).fill("const result = 42;");
  await expect(output(page)).toContainText("No output yet");
  await run.click();
  await expect(output(page)).toContainText("Run complete");
  await page.reload();
  await expect(run).toBeVisible();
});

test("React is reachable from the script workspace in one action", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('console.log("Keep this draft")');
  await page.getByRole("link", { name: "React", exact: true }).click();
  await expect(page).toHaveURL(/\/react$/);
  await expect(editor(page)).toHaveAccessibleName("App.jsx code editor");
  await page.goBack();
  await expect(editor(page)).toContainText("Keep this draft");
});

test("Settings, Help and keyboard shortcuts dismiss with Escape and return focus to the gear", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Settings", exact: true });
  for (const name of ["Settings", "Help", "Keyboard shortcuts"]) {
    await trigger.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const settings = page.getByRole("dialog", { name: "Settings", exact: true });
    if (name !== "Settings") await settings.getByRole("button", { name, exact: true }).press("Enter");
    const panel = page.getByRole("dialog", { name, exact: true });
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  }
});

test("editor shortcuts leave the workspace alone while a modal is active", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('console.log("Keep this output")');
  await expect(output(page)).toContainText("Keep this output");
  await page.getByRole("button", { name: "My playgrounds" }).click();
  await expect(page.getByRole("dialog", { name: "My playgrounds" })).toBeVisible();
  await page.keyboard.press(shortcut + "+l");
  await page.keyboard.press("Escape");
  await expect(output(page)).toContainText("Keep this output");
});

test("the examples dialog makes the workspace inert and returns focus to its opener", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Browse examples", exact: true });
  await trigger.press("Enter");
  const library = page.getByRole("dialog", { name: "Examples", exact: true });
  await expect(library.getByRole("searchbox")).toBeFocused();
  const react = page.getByRole("link", { name: "React", exact: true });
  await react.evaluate(element => (element as HTMLElement).focus());
  const search = library.getByRole("searchbox");
  await expect(search).toBeFocused();
  await search.fill("closures");
  await page.keyboard.press("Escape");
  await expect(library).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test("overflowing code in an embed can receive keyboard scroll focus", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 });
  await page.goto("/embed");
  await editor(page).fill(Array.from({ length: 45 }, (_, index) => `// Line ${index + 1}`).join("\n"));
  const scroller = page.locator(".cm-scroller");
  await expect(scroller).toHaveAttribute("tabindex", "0");
  await scroller.focus();
  await page.keyboard.press("Home");
  await page.keyboard.press("PageDown");
  await expect.poll(() => scroller.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
});

test("shared TypeScript console controls fit the narrowest saved pane", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/");
  await page.getByRole("separator", { name: "Editor width" }).press("End");
  const fragment = encodeToHash({ language: "typescript", code: "const value: number = 42;\nconsole.log(value);" });
  await page.goto("/embed" + fragment);
  const consolePanel = page.getByRole("region", { name: "Console", exact: true });
  await expect(output(page)).toContainText("42");
  await expect(consolePanel.getByRole("status")).toHaveText("1 entry");

  const clear = consolePanel.getByRole("button", { name: "Clear console" });
  await expect.poll(async () => {
    const [control, panel] = await Promise.all([clear.boundingBox(), consolePanel.boundingBox()]);
    return control !== null && panel !== null && control.x + control.width <= panel.x + panel.width;
  }).toBe(true);
  await clear.click();
  await expect(output(page)).toContainText("No output yet");
});

test("compiler suggestions add new members without duplicating built-in ones", async ({ page }) => {
  await page.goto("/");
  const code = editor(page);
  await code.fill("console.di");
  await code.press("Control+Space");
  const suggestions = page.getByRole("listbox", { name: "Completions" });
  await expect(suggestions.getByText("dirxml", { exact: true })).toBeVisible();
  await expect(suggestions.getByText("dir", { exact: true })).toHaveCount(1);
});

test("Enter starts a new line while Tab explicitly accepts a code suggestion", async ({ page }) => {
  await page.goto("/");
  const code = editor(page);
  const suggestions = page.getByRole("listbox", { name: "Completions" });
  const lines = page.locator(".cm-content .cm-line");
  await code.fill("console.lo");
  await code.press("Control+Space");
  await expect(suggestions.getByText("log", { exact: true })).toBeVisible();
  await page.waitForTimeout(100);
  await code.press("Enter");
  await expect(lines).toHaveCount(2);
  await expect(lines.first()).toHaveText("console.lo");

  await code.fill("console.lo");
  await code.press("Control+Space");
  await expect(suggestions.getByText("log", { exact: true })).toBeVisible();
  const lineCount = await lines.count();
  await page.waitForTimeout(100);
  await code.press("Tab");
  await expect(lines.first()).toHaveText("console.log");
  await expect(lines).toHaveCount(lineCount);
});

test("automatic completion offers relevant members and stays out of comments", async ({ page }) => {
  await page.goto("/");
  const code = editor(page);
  const suggestions = page.getByRole("listbox", { name: "Completions" });
  await code.pressSequentially("console.lo");
  await expect(suggestions.getByText("log", { exact: true })).toBeVisible();
  await page.waitForTimeout(350);
  await expect(suggestions.getByText("timeLog", { exact: true })).toHaveCount(0);

  await code.fill("// con");
  await code.press("Control+Space");
  await page.waitForTimeout(350);
  await expect(suggestions).toHaveCount(0);
});

test("manual completion still works after automatic suggestions are turned off", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByRole("switch", { name: "Automatic suggestions" }).uncheck();
  await page.keyboard.press("Escape");

  const code = editor(page);
  await code.pressSequentially("console.lo");
  const suggestions = page.getByRole("listbox", { name: "Completions" });
  await page.waitForTimeout(350);
  await expect(suggestions).toHaveCount(0);
  await code.press("Control+Space");
  await expect(suggestions.getByText("log", { exact: true })).toBeVisible();
});
