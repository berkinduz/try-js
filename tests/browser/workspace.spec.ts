import { expect } from "@playwright/test";
import { editor, output, test } from "./browser-fixtures";

test("JavaScript and TypeScript restore separate drafts after refresh", async ({ page }) => {
  await page.goto("/");
  const javascriptDraft = 'console.log("JavaScript draft")';
  await editor(page).fill(javascriptDraft);
  await expect(output(page)).toContainText("JavaScript draft");

  const typescript = page.getByRole("button", { name: "TS (TypeScript)", exact: true });
  await typescript.click();
  const typescriptDraft = 'const draft: string = "TypeScript draft";\nconsole.log(draft)';
  await editor(page).fill(typescriptDraft);
  await expect(output(page)).toContainText("TypeScript draft");

  const javascript = page.getByRole("button", { name: "JS (JavaScript)", exact: true });
  await javascript.click();
  await page.reload();
  await expect(editor(page)).toHaveText(javascriptDraft);
  await typescript.click();
  await expect(editor(page)).toContainText("TypeScript draft");
});

test("a named playground reopens from the library after refresh", async ({ page }) => {
  await page.goto("/");
  const source = 'console.log("saved playground smoke")';
  await editor(page).fill(source);

  const library = page.getByRole("button", { name: "My playgrounds", exact: true });
  await library.click();
  await page.getByRole("button", { name: "Save current code…", exact: true }).click();
  const save = page.getByRole("dialog", { name: "Save playground" });
  await save.getByLabel("Playground name").fill("Saved smoke example");
  await save.getByRole("button", { name: "Save playground", exact: true }).click();
  await page.getByRole("button", { name: "Close playground", exact: true }).click();
  await editor(page).fill('console.log("separate scratch draft")');
  await expect(output(page)).toContainText("separate scratch draft");
  await page.reload();
  await expect(editor(page)).toContainText("separate scratch draft");

  await library.click();
  const open = page.getByRole("dialog", { name: "My playgrounds" });
  await open.getByRole("button", { name: "Open Saved smoke example", exact: true }).click();
  await expect(editor(page)).toHaveText(source);
  await expect(output(page)).toContainText("saved playground smoke");
});

test("keyboard focus moves into the library and returns on Escape", async ({ page }) => {
  await page.goto("/");
  const library = page.getByRole("button", { name: "My playgrounds", exact: true });
  await library.press("Enter");
  const dialog = page.getByRole("dialog", { name: "My playgrounds" });
  await expect(dialog.getByRole("heading", { name: "My playgrounds" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(library).toBeFocused();
});
