import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";

export const shortcut = process.platform === "darwin" ? "Meta" : "Control";

export function editor(page: Page) {
  return page.getByRole("textbox");
}

export function output(page: Page) {
  return page.locator(".console-list");
}

export async function seedEmptyScriptDraft(page: Page) {
  await page.addInitScript(() => {
    const key = "jspark:code:javascript";
    if (window.top === window && localStorage.getItem(key) === null) localStorage.setItem(key, "");
  });
}

export async function chooseSetting(page: Page, name: string, value: string) {
  const settings = page.getByRole("dialog", { name: "Settings", exact: true });
  await settings.getByRole("combobox", { name, exact: true }).click();
  await settings.getByRole("option", { name: value, exact: true }).click();
}

export async function blockExternalRequests(context: BrowserContext) {
  await context.route("https://**/*", (route) => route.abort());
}

export const test = base.extend({
  context: async ({ context }, use) => {
    await blockExternalRequests(context);
    await use(context);
  },
});

export async function copyShareText(page: Page, option: "Copy link" | "Copy selection link" | "Copy embed code" = "Copy link") {
  // Clipboard permissions differ by engine. Capture the actual write at the OS boundary.
  await page.evaluate(() => {
    sessionStorage.removeItem("smoke:clipboard");
    Object.defineProperty(navigator.clipboard, "writeText", {
      async value(text: string) {
        sessionStorage.setItem("smoke:clipboard", text);
      },
    });
  });
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await page.getByRole("button", { name: option, exact: true }).click();
  const read = () => page.evaluate(() => sessionStorage.getItem("smoke:clipboard") ?? "");
  await expect.poll(read).not.toBe("");
  return read();
}
