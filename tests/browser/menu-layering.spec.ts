import { expect } from "@playwright/test";
import { editor, test } from "./browser-fixtures";

test("Share controls stay clickable over the editor completion list", async ({ page }) => {
  await page.goto("/");
  const codeEditor = editor(page);
  await codeEditor.fill('console.log("embedded code smoke")');

  const share = page.getByRole("button", { name: "Share options", exact: true });
  await share.click();
  await expect(page.getByRole("button", { name: "Copy embed code", exact: true })).toBeFocused();

  const popup = page.locator(".cm-tooltip-autocomplete");
  const completion = popup.getByText("AbortSignal", { exact: true });
  await codeEditor.press("Control+Space");
  await expect(completion).toBeVisible();
  await page.getByRole("button", { name: "Copy embed code", exact: true }).click({ timeout: 3_000 });
  await expect(share).toHaveAttribute("aria-expanded", "false");

  await expect(popup).toBeHidden();
  await codeEditor.fill("AbortSign");
  await completion.click();
  await expect(codeEditor).toHaveText("AbortSignal");
});
