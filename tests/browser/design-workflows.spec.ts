import { expect } from "@playwright/test";
import { editor, output, shortcut, test } from "./browser-fixtures";

test("Run is available by pointer and confirms an execution without output", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("jspark:autoRunDelay", "5000"));
  await page.goto("/");
  await editor(page).fill("const result = 42;");
  await page.getByRole("button", { name: "Run code", exact: true }).click();
  await expect(output(page)).toContainText("Run complete");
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

test("Help and shortcut disclosures dismiss with Escape and restore focus", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Help", "Keyboard shortcuts"]) {
    const trigger = page.getByRole("button", { name, exact: true });
    await trigger.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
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
  await expect(library.getByRole("searchbox")).toBeFocused();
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
