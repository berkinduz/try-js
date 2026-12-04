import { expect } from "@playwright/test";
import { test } from "./browser-fixtures";

test("the toolbar dropdown handles Escape as soon as its first link appears", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "More options" });
  const opening = await trigger.evaluateHandle((button) => ({
    firstLinkWasFocused: new Promise<boolean>((resolve) => {
      const menu = button.parentElement!;
      const observer = new MutationObserver(() => {
        const firstLink = menu.querySelector("a");
        if (!firstLink) return;
        observer.disconnect();
        const focused = document.activeElement;
        focused?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        resolve(focused === firstLink);
      });
      observer.observe(menu, { childList: true, subtree: true });
    }),
  }));

  await trigger.press("Enter");
  const firstLinkWasFocused = await opening.evaluate((state) => state.firstLinkWasFocused);
  await opening.dispose();
  expect(firstLinkWasFocused).toBe(true);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});
