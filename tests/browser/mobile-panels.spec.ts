import { expect } from "@playwright/test";
import { editor, output, seedEmptyScriptDraft, test } from "./browser-fixtures";

test.use({ viewport: { width: 390, height: 844 } });

test("an empty draft keeps the mobile editor and footer in place", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 823 });
  await seedEmptyScriptDraft(page);
  await page.addInitScript(() => localStorage.setItem("jspark:autoRunDelay", "1200"));
  await page.goto("/");
  await expect(editor(page)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const footer = page.locator(".statusbar");
  await expect(footer.getByRole("link", { name: "Support TryJS" })).toHaveCount(0);
  const initialHeight = (await footer.boundingBox())?.height;
  await new Promise((resolve) => setTimeout(resolve, 1400));
  expect((await footer.boundingBox())?.height).toBe(initialHeight);
  await expect(footer).not.toContainText(/\b\d+ms/);
});

test("successful mobile output is signalled without leaving the code editor", async ({ page }) => {
  await page.goto("/");
  const editorButton = page.getByRole("button", { name: "Editor", exact: true });
  const consoleButton = page.getByRole("button", { name: "Console", exact: true });
  await editor(page).fill('console.log("mobile result")');
  await expect(page.getByRole("status", { name: "Console activity" })).toHaveText("1 console entry");
  await expect(page.locator("#startup-status")).toHaveCount(0);
  await expect(editor(page)).toBeFocused();
  await expect(consoleButton).toHaveAttribute("aria-pressed", "false");
  await expect(consoleButton).toContainText("1");
  await consoleButton.press("Enter");
  await expect(editorButton).toHaveAttribute("aria-pressed", "false");
  await expect(consoleButton).toHaveAttribute("aria-pressed", "true");
  const panelId = await consoleButton.getAttribute("aria-controls");
  expect(panelId).toBeTruthy();
  await expect(page.locator(`[id="${panelId}"]`)).toBeVisible();
  await expect(output(page)).toContainText("mobile result");
});

test("the mobile Web preview button identifies and opens its panel", async ({ page }) => {
  await page.goto("/web");
  await editor(page).fill("<h1>Mobile preview</h1>");
  const preview = page.getByRole("button", { name: "Preview", exact: true });
  const panelId = await preview.getAttribute("aria-controls");
  expect(panelId).toBeTruthy();
  await expect(page.locator(`[id="${panelId}"]`)).toBeHidden();
  await preview.press("Enter");
  await expect(preview).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(`[id="${panelId}"]`)).toBeVisible();
  await expect(page.frameLocator('iframe[title="Web preview"]').getByRole("heading", { name: "Mobile preview" })).toBeVisible();
});
