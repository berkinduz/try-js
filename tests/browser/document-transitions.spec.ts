import { expect } from "@playwright/test";
import { editor, output, test } from "./browser-fixtures";
import { encodeToHash } from "../../src/utils/share";

test("a named working copy survives fast reloads without overwriting the saved version", async ({ page }) => {
  await page.goto("/");
  const original = 'console.log("saved version")';
  await editor(page).fill(original);
  await page.getByRole("button", { name: "My playgrounds", exact: true }).click();
  await page.getByRole("button", { name: "Save current code…" }).click();
  const save = page.getByRole("dialog", { name: "Save playground" });
  await save.getByLabel("Playground name").fill("Quick reload");
  await save.getByRole("button", { name: "Save playground", exact: true }).click();

  for (const delay of [0, 60, 250, 1300]) {
    const changed = `console.log("edited before ${delay}ms reload")`;
    await editor(page).fill(changed);
    if (delay) await new Promise((resolve) => setTimeout(resolve, delay));
    await page.reload();
    await expect(editor(page)).toHaveText(changed);
    await expect(page.getByRole("button", { name: "Close playground", exact: true })).toBeVisible();
  }

  await page.getByRole("button", { name: "Close playground", exact: true }).click();
  await page.getByRole("button", { name: "Close without saving" }).click();
  await page.getByRole("button", { name: "My playgrounds", exact: true }).click();
  await page.getByRole("button", { name: "Open Quick reload", exact: true }).click();
  await expect(editor(page)).toHaveText(original);
});

test("a new share in the current tab runs its code and keeps a recovery copy", async ({ page }) => {
  await page.goto("/");
  const scratch = 'console.log("previous scratch")';
  const shared = 'console.log("new shared source")';
  await editor(page).fill(scratch);
  await expect(output(page)).toContainText("previous scratch");
  const fragment = encodeToHash({ language: "javascript", code: shared });
  await page.evaluate((hash) => { window.location.hash = hash; }, fragment);
  await expect(editor(page)).toHaveText(shared);
  await expect(output(page)).toContainText("new shared source");
  await expect(page).toHaveURL(/\/$/);

  await page.getByRole("button", { name: "My playgrounds", exact: true }).click();
  await page.getByRole("button", { name: "Open this code", exact: true }).click();
  await expect(editor(page)).toHaveText(scratch);
});
