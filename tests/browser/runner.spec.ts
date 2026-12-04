import { expect } from "@playwright/test";
import { editor, output, shortcut, test } from "./browser-fixtures";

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
