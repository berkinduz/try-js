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

test("consecutive auto-runs never flash the console’s empty placeholder between results", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('console.log("first output");');
  await expect(output(page)).toContainText("first output");
  const emptyStates = await output(page).evaluateHandle((list) => {
    const sightings: string[] = [];
    new MutationObserver(() => {
      const text = list.querySelector(".console-empty__title")?.textContent;
      if (text === "No output yet") sightings.push(text);
    }).observe(list, { childList: true, characterData: true, subtree: true });
    return sightings;
  });

  for (const message of ["second output", "third output"]) {
    await editor(page).fill(`console.log("${message}");`);
    await expect(output(page)).toContainText(message);
  }
  await expect(output(page)).not.toContainText("second output");
  await editor(page).fill("const silent = 42;");
  await expect(output(page)).toContainText("Run complete");
  await expect(output(page)).not.toContainText("third output");

  await editor(page).fill('await new Promise(resolve => setTimeout(resolve, 300));\nthrow new Error("later failure");');
  await expect(output(page)).toContainText("later failure");
  expect(await emptyStates.jsonValue()).toEqual([]);
});

test("retained rows fade at first output and stay isolated from the other script mode", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("jspark:clearConsoleOnRun", "false"));
  await page.goto("/");
  await editor(page).fill('console.log("previous JavaScript run");');
  const previous = output(page).locator(".console-output-row").filter({ hasText: "previous JavaScript run" });
  await expect(previous).toBeVisible();

  await editor(page).fill('await new Promise(resolve => setTimeout(resolve, 1000));\nconsole.log("new JavaScript run");');
  await expect(page.getByRole("region", { name: "Console", exact: true }).getByRole("status")).toHaveText("Loading modules…");
  await expect(previous).not.toHaveClass(/console-entry--previous/);
  await expect(output(page)).toContainText("new JavaScript run");
  await expect(previous).toHaveClass(/console-entry--previous/);

  await page.getByRole("link", { name: "TypeScript", exact: true }).click();
  await page.getByRole("textbox", { name: "TypeScript code editor" }).fill('console.log("TypeScript run");');
  await expect(output(page)).toContainText("TypeScript run");
  await expect(previous).toHaveCount(0);
  await expect(output(page)).not.toContainText("new JavaScript run");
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
