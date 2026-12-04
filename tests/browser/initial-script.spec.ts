import { expect } from "@playwright/test";
import { encodeToHash } from "../../src/utils/share";
import { editor, output, test } from "./browser-fixtures";

const scriptSurfaces = [
  { path: "/", language: "javascript", declaration: "const number = 2;" },
  { path: "/typescript", language: "typescript", declaration: "const number: number = 2;" },
] as const;

for (const { path, language, declaration } of scriptSurfaces) {
  const starter = `// Paste your code here, or change the number below
${declaration}
console.log(number * 3);`;

  test(`the first ${language} scratch runs a selected starter and accepts a replacement paste`, async ({ page }) => {
    await page.goto(path);
    const code = editor(page);
    await expect(code.locator(".cm-line")).toHaveText(starter.split("\n"));
    await expect(code).toBeFocused();
    await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe(starter);
    await expect(output(page).getByText("6", { exact: true })).toBeVisible();

    const replacement = 'console.log("pasted scratch")';
    await code.evaluate((node, source) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", source);
      node.dispatchEvent(new ClipboardEvent("paste", { clipboardData, bubbles: true, cancelable: true }));
    }, replacement);
    await expect(code).toHaveText(replacement);
    await expect(output(page)).toContainText("pasted scratch");

    await code.fill("");
    await page.reload();
    await expect(code.locator(".cm-placeholder")).toBeVisible();
    await expect(page.getByRole("group", { name: "Start from" })).toBeVisible();
  });

  test(`an empty ${language} share opens its own document`, async ({ page }) => {
    await page.goto(path + encodeToHash({ mode: "js", language, code: "" }));
    await expect(page.getByRole("group", { name: "Start from" })).toBeVisible();
    await expect(output(page)).toContainText("No output yet");
  });
}

test("the first starter runs in manual mode and reloads like a saved draft", async ({ page }) => {
  await page.addInitScript(() => {
    if (window.top === window) localStorage.setItem("jspark:autoRunEnabled", "false");
  });
  await page.goto("/");
  const code = editor(page);
  await expect(code).toBeFocused();
  await expect(output(page).getByText("6", { exact: true })).toBeVisible();

  await page.reload();
  await expect(code).toContainText("const number = 2;");
  await expect(code).not.toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe("");
  await expect(output(page)).toContainText("No output yet");
});

test("resizing does not select the starter again after moving the caret", async ({ page }) => {
  await page.goto("/");
  const code = editor(page);
  await expect(code).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe("");

  await page.setViewportSize({ width: 390, height: 780 });
  await expect(page.getByRole("group", { name: "Playground panels" })).toBeVisible();
  await expect(code).toContainText("const number = 2;");
  await expect(code).not.toBeFocused();
  await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe("");
});

test("an embed without a shared document opens empty", async ({ page }) => {
  await page.goto("/embed");
  await expect(editor(page).locator(".cm-placeholder")).toBeVisible();
});
