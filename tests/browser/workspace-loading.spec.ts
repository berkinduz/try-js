import { expect, type Page } from "@playwright/test";
import { editor, output, test } from "./browser-fixtures";

const vanillaBundle = /\/assets\/VanillaPlayground-[^/]+\.js$/;
const reactBundle = /\/assets\/ReactPlayground-[^/]+\.js$/;
const appBundle = /\/assets\/app-[^/]+\.js$/;

function holdIdleCallbacks(page: Page) {
  return page.addInitScript(() => {
    const callbacks = new Map<number, IdleRequestCallback>();
    let handle = 0;
    window.requestIdleCallback = (callback) => {
      callbacks.set(++handle, callback);
      return handle;
    };
    window.cancelIdleCallback = (id) => { callbacks.delete(id); };
    window.addEventListener("workspace-test-idle", () => {
      const scheduled = [...callbacks.values()];
      callbacks.clear();
      for (const callback of scheduled) callback({ didTimeout: false, timeRemaining: () => 50 });
    });
  });
}

test("idle preloading warms the other workspaces without fetching dialogs", async ({ page }) => {
  await holdIdleCallbacks(page);
  const loaded = new Set<string>();
  page.on("request", (request) => {
    const match = new URL(request.url()).pathname.match(/\/assets\/(JsPlayground|VanillaPlayground|ReactPlayground|ScreenshotModal|Gallery)-[^/]+\.js$/);
    if (match) loaded.add(match[1]);
  });
  await page.goto("/");
  await expect(editor(page)).toBeVisible();
  expect([...loaded]).toEqual(["JsPlayground"]);

  await expect.poll(async () => {
    await page.evaluate(() => { window.dispatchEvent(new Event("workspace-test-idle")); });
    return loaded.has("VanillaPlayground") && loaded.has("ReactPlayground");
  }).toBe(true);
  await expect(editor(page)).toHaveAccessibleName("JavaScript code editor");

  await page.getByRole("link", { name: "Web", exact: true }).click();
  const webPreview = page.locator('iframe[title="Web preview"]');
  await expect(webPreview).toBeVisible();
  await expect(webPreview).toHaveAttribute("srcdoc", /^<!doctype html>/i);
  await expect(webPreview.contentFrame().getByRole("heading", { name: "Hello, Web" })).toBeVisible();
  expect(loaded.has("VanillaPlayground")).toBe(true);

  await page.getByRole("link", { name: "React", exact: true }).click();
  const reactPreview = page.locator('iframe[title="React preview"]');
  await expect(reactPreview).toBeVisible();
  await expect(reactPreview).toHaveAttribute("srcdoc", /^<!doctype html>/i);
  expect(loaded).toEqual(new Set(["JsPlayground", "VanillaPlayground", "ReactPlayground"]));
});

for (const { name, path, bundle, editorName, preload } of [
  { name: "Web", path: "/web", bundle: vanillaBundle, editorName: "HTML code editor", preload: "hover" },
  { name: "React", path: "/react", bundle: reactBundle, editorName: "App.jsx code editor", preload: "focus" },
] as const) {
  test(`the first switch to ${name} keeps JavaScript visible until its chunk loads`, async ({ page }) => {
    await holdIdleCallbacks(page);
    let release = () => {};
    const blocked = new Promise<void>((resolve) => { release = resolve; });
    await page.route(bundle, async (route) => {
      await blocked;
      await route.continue();
    });

    const chunkRequested = page.waitForRequest(bundle);
    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      const previous = page.getByRole("textbox", { name: "JavaScript code editor", exact: true });
      const source = 'console.log("Keep this workspace visible");';
      await previous.fill(source);
      await expect(output(page)).toContainText("Keep this workspace visible");
      await expect(page.locator("main.startup")).toHaveCount(0);

      const startup = await page.evaluateHandle(() => {
        let insertions = 0;
        const observer = new MutationObserver((records) => {
          for (const { addedNodes } of records) {
            for (const node of addedNodes) {
              if (node instanceof Element && (node.matches("main.startup") || node.querySelector("main.startup"))) insertions++;
            }
          }
        });
        observer.observe(document.getElementById("app")!, { childList: true, subtree: true });
        return { count: () => insertions, disconnect: () => observer.disconnect() };
      });

      try {
        const target = page.getByRole("link", { name, exact: true });
        if (preload === "hover") await target.hover();
        else await target.focus();
        await chunkRequested;

        await target.click();
        await expect(target).toHaveAttribute("aria-busy", "true");
        await expect(previous).toBeVisible();
        await expect(previous).toHaveText(source);
        await expect(output(page)).toContainText("Keep this workspace visible");
        await expect(page.getByRole("textbox", { name: editorName, exact: true })).toHaveCount(0);

        release();
        await expect(page).toHaveURL(new RegExp(`${path}$`));
        await expect(page.getByRole("textbox", { name: editorName, exact: true })).toBeVisible();
        await expect(target).toHaveAttribute("aria-current", "page");
        await expect(page.locator("main.startup")).toHaveCount(0);
        expect(await startup.evaluate((watch) => watch.count())).toBe(0);
      } finally {
        await startup.evaluate((watch) => watch.disconnect());
        await startup.dispose();
      }
    } finally {
      release();
    }
  });
}

test("a workspace chunk failure keeps the editor and offers recovery", async ({ page }) => {
  let blockWorkspace = true;
  await page.route(vanillaBundle, (route) => blockWorkspace
    ? route.fulfill({ status: 503, headers: { "Cache-Control": "no-store" } })
    : route.continue());
  await page.goto("/");
  const previous = page.getByRole("textbox", { name: "JavaScript code editor", exact: true });
  await previous.fill('console.log("Still editable");');
  await page.getByRole("link", { name: "Web", exact: true }).click();
  const error = page.getByRole("status").filter({ hasText: "The editor could not load" });
  await expect(error).toBeVisible();
  await expect(previous).toContainText("Still editable");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator("main.startup")).toHaveCount(0);
  blockWorkspace = false;
  await error.getByRole("button", { name: "Reload editor", exact: true }).click();
  await expect(page).toHaveURL(/\/web$/);
  await expect(editor(page)).toHaveAttribute("aria-label", "HTML code editor");
});

test("an initial editor shell failure renders a recovery alert", async ({ page }) => {
  await page.route(appBundle, (route) => route.abort());
  const response = await page.goto("/");
  expect(await response!.text()).not.toContain("The editor could not load");
  const alert = page.getByRole("alert").filter({ hasText: "The editor could not load" });
  await expect(alert).toBeVisible();
  await expect(alert.getByRole("button", { name: "Reload editor" })).toBeEnabled();
  await expect(page.locator("#startup-skeleton")).toBeHidden();
});
