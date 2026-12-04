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

test("runtime errors report a verified source line or explain the missing location", async ({ page, browserName }) => {
  await page.goto("/");
  await editor(page).fill('const name = "source example";\nthrow new Error(name);');
  await expect(output(page)).toContainText("source example");
  const location = page.getByRole("button", { name: /^Go to line 2, column / });
  const unavailable = output(page).getByText(/Source location is unavailable/);
  if (browserName === "webkit") await expect(location.or(unavailable)).toBeVisible();
  else await expect(location).toBeVisible();
});
