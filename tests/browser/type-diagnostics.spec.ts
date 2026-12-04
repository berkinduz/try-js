import { expect } from "@playwright/test";
import { editor, output, test } from "./browser-fixtures";

test("type checking can be retried while TypeScript execution remains available", async ({ page }) => {
  const worker = /\/typescript-worker(?:-[^/]+\.js|\.ts)(?:\?|$)/;
  await page.route(worker, (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "TypeScript", exact: true }).click();
  await editor(page).fill('const label: string = 42;\nconsole.log("runtime result", label);');
  await expect(output(page)).toContainText("runtime result");
  await expect(page.getByText("Type checking is unavailable.")).toBeVisible();

  await page.unroute(worker);
  await page.getByRole("button", { name: "Retry type checking" }).click();
  await expect(output(page).getByText("Type", { exact: true })).toBeVisible();
  await expect(output(page)).toContainText("Type 'number' is not assignable to type 'string'");
  await expect(output(page)).toContainText("runtime result");
  await expect(page.getByText("Type checking is unavailable.")).toBeHidden();
});
