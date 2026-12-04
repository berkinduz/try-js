import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { editor, seedEmptyScriptDraft, test } from "./browser-fixtures";

async function saveAndOpenLibrary(page: Page, name: string, source: string) {
  await seedEmptyScriptDraft(page);
  await page.goto("/");
  await editor(page).fill(source);
  const library = page.getByRole("button", { name: "My playgrounds", exact: true });
  await library.click();
  await page.getByRole("button", { name: "Save current code…" }).click();
  const save = page.getByRole("dialog", { name: "Save playground" });
  await save.getByLabel("Playground name").fill(name);
  await save.getByRole("button", { name: "Save playground", exact: true }).click();
  await library.click();
  return page.getByRole("dialog", { name: "My playgrounds" });
}

test("deleting a saved playground offers Undo and restores the saved code", async ({ page }) => {
  const source = 'console.log("still here")';
  const dialog = await saveAndOpenLibrary(page, "Restore this playground", source);
  const openSaved = dialog.getByRole("button", { name: "Open Restore this playground" });
  await dialog.getByRole("button", { name: "Delete Restore this playground" }).click();
  await expect(openSaved).toBeVisible();
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(openSaved).toHaveCount(0);

  await dialog.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(openSaved).toBeVisible();
  await openSaved.click();
  await expect(editor(page)).toHaveText(source);
});

test("a downloaded playground backup can be imported with its name and code", async ({ page }) => {
  const source = 'const greeting = "🎉";';
  const dialog = await saveAndOpenLibrary(page, "Unicode backup", source);
  await dialog.getByRole("button", { name: "Actions for Unicode backup" }).click();

  const downloadReady = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Export backup (.json)", exact: true }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toBe("tryjs-playground.json");
  const buffer = await readFile(await download.path());
  const backup = JSON.parse(buffer.toString("utf8"));
  expect(backup.playgrounds).toMatchObject([{ name: "Unicode backup", state: { code: source } }]);

  await dialog.locator('input[type="file"]').setInputFiles({
    name: "tryjs-playground.json",
    mimeType: "application/json",
    buffer,
  });
  const imported = dialog.getByRole("button", { name: /^Open Unicode backup\b/ });
  await expect(imported).toHaveCount(2);
  await imported.first().click();
  await expect(editor(page)).toHaveText(source);
});

test("the mobile library returns keyboard focus to its trigger when closed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const library = page.getByRole("button", { name: "My playgrounds", exact: true });
  await library.press("Enter");
  const dialog = page.getByRole("dialog", { name: "My playgrounds" });
  const heading = dialog.getByRole("heading", { name: "My playgrounds" });
  await expect(heading).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(library).toBeFocused();
});
