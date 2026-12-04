import { expect } from "@playwright/test";
import { editor, test } from "./browser-fixtures";

test("settings are grouped, return focus and keep cursor preferences across modes", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Settings", exact: true });
  const settings = page.getByRole("dialog", { name: "Settings", exact: true });
  await expect(page.getByRole("combobox", { name: "Syntax theme" })).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Editor font" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Save playground", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Browse examples", exact: true })).toHaveCount(1);

  await trigger.press("Enter");
  await expect(settings.getByRole("button", { name: "Close settings" })).toBeFocused();
  await settings.getByRole("combobox", { name: "Editor font" }).selectOption("jetbrains-mono");
  await settings.getByRole("combobox", { name: "Cursor shape" }).selectOption("underline");
  await settings.getByRole("checkbox", { name: "Blink cursor" }).uncheck();
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();

  await page.getByRole("link", { name: "React", exact: true }).click();
  await expect(editor(page)).toHaveAccessibleName("App.jsx code editor");
  await editor(page).focus();
  const cursor = page.locator(".cm-editor.cm-focused .cm-cursorLayer");
  await expect(cursor.locator(".cm-cursor-primary")).toHaveCSS("border-bottom-width", "2px");
  await expect(cursor).toHaveCSS("animation-iteration-count", "0");
  await trigger.click();
  await expect(settings.getByRole("combobox", { name: "Cursor shape" })).toHaveValue("underline");
  await expect(settings.getByRole("checkbox", { name: "Blink cursor" })).not.toBeChecked();
  await expect(settings.getByRole("combobox", { name: "Editor font" })).toHaveValue("jetbrains-mono");
  await page.reload();
  await trigger.click();
  await expect(settings.getByRole("combobox", { name: "Cursor shape" })).toHaveValue("underline");
});
