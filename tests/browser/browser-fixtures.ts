import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";

export const shortcut = process.platform === "darwin" ? "Meta" : "Control";

export function editor(page: Page) {
  return page.getByRole("textbox");
}

export function output(page: Page) {
  return page.locator(".console-list");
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

export async function copyFromShareMenu(page: Page, option: string) {
  // Clipboard permissions differ by engine. Capture the actual write at the OS boundary.
  await page.evaluate(() => {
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
