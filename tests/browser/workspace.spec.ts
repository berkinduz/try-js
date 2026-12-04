import { expect } from "@playwright/test";
import { encodeToHash } from "../../src/utils/share";
import { editor, output, shortcut, test } from "./browser-fixtures";

test("/typescript opens TypeScript directly and restores it after history or reload", async ({ page }) => {
  const typed = page.getByRole("region", { name: "TypeScript editor", exact: true })
    .getByRole("textbox", { name: "TypeScript code editor" });
  const response = await page.goto("/typescript");
  expect(response?.status()).toBe(200);
  await expect(typed).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://tryjs.app/typescript");
  await expect(page.getByRole("link", { name: "TypeScript", exact: true })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "JavaScript", exact: true }).click();
  await expect(page.getByRole("region", { name: "JavaScript editor", exact: true })
    .getByRole("textbox", { name: "JavaScript code editor" })).toBeVisible();
  await page.goBack();
  await expect(typed).toBeVisible();
  await page.reload();
  await expect(typed).toBeVisible();

  const code = "const legacy: number = 42;";
  const legacyHash = encodeToHash({ code, language: "typescript" }).replace("#v=2&", "#");
  await page.goto(`/${legacyHash}`);
  await expect(page).toHaveURL(/\/typescript$/);
  await expect(typed).toHaveText(code);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://tryjs.app/typescript");
  await expect(page.locator("#playground-guide-usage")).toHaveText("How to check types in the TypeScript playground");
});

test("the home route restores a legacy user's active TypeScript playground", async ({ page }) => {
  const saved = {
    id: "legacy-typescript",
    name: "Legacy TypeScript",
    updatedAt: 1,
    state: { mode: "js", language: "typescript", code: "const answer: number = 40;" },
  };
  const working = { ...saved.state, code: "const answer: number = 42;" };
  await page.addInitScript(({ saved, working }) => {
    localStorage.setItem("jspark:language", "typescript");
    sessionStorage.setItem("tryjs:saved-workspace:v1", JSON.stringify({ saved, working, returnSurface: "typescript" }));
  }, { saved, working });
  await page.goto("/");
  await expect(page).toHaveURL(/\/typescript$/);
  await expect(editor(page)).toHaveAccessibleName("TypeScript code editor");
  await expect(editor(page)).toHaveText(working.code);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://tryjs.app/typescript");
  await expect(page.locator("#playground-guide-usage")).toHaveText("How to check types in the TypeScript playground");
});

test("JavaScript and TypeScript restore separate drafts after refresh", async ({ page }) => {
  await page.goto("/");
  const javascriptDraft = 'console.log("JavaScript draft")';
  await editor(page).fill(javascriptDraft);
  await expect(output(page)).toContainText("JavaScript draft");

  const typescript = page.getByRole("link", { name: "TypeScript", exact: true });
  await typescript.click();
  const typescriptDraft = 'const draft: string = "TypeScript draft";\nconsole.log(draft)';
  await editor(page).fill(typescriptDraft);
  await expect(output(page)).toContainText("TypeScript draft");

  const javascript = page.getByRole("link", { name: "JavaScript", exact: true });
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
  const close = page.getByRole("button", { name: "Close playground", exact: true });
  await close.click();
  await expect(close).toBeHidden();
  // Use CodeMirror's own selection command when replacing a document after a dialog action.
  const scratch = 'console.log("separate scratch draft")';
  await editor(page).press(`${shortcut}+a`);
  await page.keyboard.insertText(scratch);
  await expect(editor(page)).toHaveText(scratch);
  await expect(output(page)).toContainText("separate scratch draft");
  await page.reload();
  await expect(editor(page)).toContainText("separate scratch draft");

  await library.click();
  const open = page.getByRole("dialog", { name: "My playgrounds" });
  await open.getByRole("button", { name: /^Open Saved smoke example\b/ }).click();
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
