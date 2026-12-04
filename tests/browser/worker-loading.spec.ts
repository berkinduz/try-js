import { expect } from "@playwright/test";
import { editor, output, test } from "./browser-fixtures";

test("a saved TypeScript preference only loads its worker in the active script playground", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("jspark:language", "typescript"));
  const workerRequests: string[] = [];
  page.on("request", (request) => {
    if (/\/typescript-worker(?:-[^/]+\.js|\.ts)(?:\?|$)/.test(request.url())) workerRequests.push(request.url());
  });
  for (const path of ["/web", "/react"]) {
    await page.goto(path);
    await expect(editor(page)).toBeVisible();
    const preview = page.locator('iframe[title$="preview"]');
    if (path === "/web") await expect(page.getByText("No preview yet")).toBeVisible();
    else await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute("srcdoc", /^<!doctype html>/i);
    expect(workerRequests).toHaveLength(0);
  }

  await page.goto("/typescript");
  await editor(page).fill("const value: string = 1;\nconsole.log(value);");
  await expect(output(page).getByText("Type", { exact: true })).toBeVisible();
  await expect(output(page)).toContainText("Type 'number' is not assignable to type 'string'");
  expect(workerRequests).toHaveLength(1);
});
