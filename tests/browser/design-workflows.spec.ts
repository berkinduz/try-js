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
