import { expect, type Page } from "@playwright/test";
import { editor, shortcut, test } from "./browser-fixtures";

async function openImportDiagnostics(page: Page, source: string) {
  await page.goto("/");
  await editor(page).fill(source);
  await editor(page).press(`${shortcut}+Shift+KeyM`);
  return page.locator(".cm-panel-lint");
}

test("a default import fix inserts after existing imports and supports Undo", async ({ page }) => {
  const source = 'import React from "react";\nconst chart = new Chart();';
  const panel = await openImportDiagnostics(page, source);
  await panel.getByRole("button", { name: /Add import Chart from "chart\.js\/auto"/ }).click();

  await expect(editor(page)).toHaveText('import React from "react";\nimport Chart from "chart.js/auto";\nconst chart = new Chart();', { useInnerText: true });
  await editor(page).press(`${shortcut}+z`);
  await expect(editor(page)).toHaveText(source, { useInnerText: true });
});

test("unknown namespace and named symbols offer their matching module imports", async ({ page }) => {
  const panel = await openImportDiagnostics(page, "THREE.Vector3;\nSuspense;");

  await expect(panel.getByRole("button", { name: /Add import \* as THREE from "three"/ })).toBeVisible();
  await expect(panel.getByRole("button", { name: /Add import \{ Suspense \} from "react"/ })).toBeVisible();
});

test("quick fixes ignore known bindings and report each missing symbol once", async ({ page }) => {
  const panel = await openImportDiagnostics(page, `import { Suspense } from "react";
const { Chart } = plugins;
function wrap(Component) { return Component; }
const parser = tools.Papa;
const caption = "DateTime";
// ReactDOM is just a comment.
Suspense; Chart;
new Decimal(2);
new Decimal(3);`);

  const suggestions = panel.getByRole("button", { name: /Add import/ });
  await expect(suggestions).toHaveCount(1);
  await expect(suggestions.first()).toHaveAccessibleName(/Add import Decimal from "decimal\.js"/);
});

test("a prototype property name cannot interrupt valid import diagnostics", async ({ page }) => {
  const panel = await openImportDiagnostics(page, "__proto__;\nnew Decimal(2);");

  await expect(panel.getByRole("button", { name: /Add import/ })).toHaveCount(1);
  await expect(panel.getByRole("button", { name: /Add import Decimal from "decimal\.js"/ })).toBeVisible();
});
