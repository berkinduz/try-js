import { expect } from "@playwright/test";
import { editor, output, shortcut, test } from "./browser-fixtures";
import { encodeToHash } from "../../src/utils/share";

test("JavaScript syntax errors replace earlier output and mark the editor", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('throw new Error("old run");');
  await expect(output(page)).toContainText("old run");
  await editor(page).fill("foo(");
  await expect(output(page).getByText("Syntax", { exact: true })).toBeVisible();
  await expect(output(page)).not.toContainText("old run");
  await expect(page.locator(".cm-lintRange-error").first()).toBeVisible();
  await expect(page.locator(".cm-lint-marker-error")).toBeVisible();
  await output(page).getByRole("button", { name: /^Go to line 1, column / }).click();
  await expect(editor(page)).toBeFocused();
});

test("manual Run consumes the pending automatic execution for that edit", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("jspark:autoRunDelay", "800"));
  await page.goto("/");
  await editor(page).fill('console.log("run-marker", Math.random())');
  await editor(page).press(`${shortcut}+Enter`);
  await expect(output(page)).toContainText("run-marker");
  const manualOutput = await output(page).innerText();
  await new Promise((resolve) => setTimeout(resolve, 1000));
  expect(await output(page).innerText()).toBe(manualOutput);

  await editor(page).fill('console.log("next edit")');
  await expect(output(page)).toContainText("next edit");
});

test("a direct runtime error jumps from the mobile console to verified source", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await editor(page).fill('const name = "source example";\nthrow new Error(name);');
  await page.getByRole("button", { name: "Console", exact: true }).click();
  await expect(output(page)).toContainText("source example");
  const location = page.getByRole("button", { name: /^Go to line 2, column / });
  await location.click();
  await expect(editor(page)).toBeFocused();
  await expect(page.locator(".cm-activeLine")).toContainText("throw new Error(name);");
});

test("replacing a workspace disposes its runner and its pending output", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('console.log("first document");\nsetTimeout(() => console.log("stale entry"), 1500);');
  await expect(output(page)).toContainText("first document");
  const next = encodeToHash({ language: "javascript", code: 'console.log("second document")' });
  await page.evaluate((hash) => { window.location.hash = hash; }, next);
  await expect(output(page)).toContainText("second document");
  await new Promise((resolve) => setTimeout(resolve, 1600));
  await expect(output(page)).not.toContainText("stale entry");
});
