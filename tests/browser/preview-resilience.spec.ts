import { expect } from "@playwright/test";
import { encodeToHash } from "../../src/utils/share";
import { editor, test } from "./browser-fixtures";
import { serveReactRuntime } from "./react-runtime";

test("React reports an unavailable runtime and retries the current preview", async ({ page, context }) => {
  await page.goto("/react");
  const preview = page.frameLocator('iframe[title="React preview"]');
  await expect(preview.getByRole("alert")).toContainText("Could not load React");

  await serveReactRuntime(context);
  await preview.getByRole("button", { name: "Retry preview", exact: true }).click();
  await preview.getByRole("button", { name: "Increment", exact: true }).click();
  await expect(preview.getByText("Count: 1", { exact: true })).toBeVisible();
});

test("a stalled React runtime times out and a later edit can recover", async ({ page, context }) => {
  let releaseRuntime = () => {};
  const pending = new Promise<void>((resolve) => { releaseRuntime = resolve; });
  await context.route(/^https:\/\/esm\.sh\/react(?:-dom)?@/, async (route) => {
    await pending;
    await route.abort().catch(() => {});
  });

  try {
    await page.goto("/react", { waitUntil: "domcontentloaded" });
    const preview = page.frameLocator('iframe[title="React preview"]');
    await expect(preview.getByRole("alert")).toContainText("Could not load React", { timeout: 12_000 });

    await serveReactRuntime(context);
    await editor(page).fill("export default function App() { return <h1>Recovered after an edit</h1>; }");
    await expect(preview.getByRole("heading", { name: "Recovered after an edit" })).toBeVisible();
  } finally {
    releaseRuntime();
  }
});

for (const mode of ["web", "react"] as const) {
  test(`the ${mode} console drawer exposes its expanded state and preserves output`, async ({ page, context }) => {
    if (mode === "react") await serveReactRuntime(context);
    await page.goto(`/${mode}`);
    if (mode === "web") await page.getByRole("button", { name: "JS", exact: true }).click();
    await editor(page).fill(mode === "web"
      ? 'console.info("drawer smoke output", 42, true, null);'
      : 'export default function App() { console.info("drawer smoke output", 42, true, null); return <p>Preview</p>; }');

    const toggle = page.getByRole("button", { name: /^Console\b/ });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveAttribute("aria-controls", /.+/);
    const panel = page.locator(`[id="${await toggle.getAttribute("aria-controls")}"]`);
    await expect(panel).toHaveCount(1);
    await expect(panel).toBeHidden();

    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByText("drawer smoke output", { exact: true })).toBeVisible();
    await expect(panel.locator(".val-number")).toHaveText("42");
    await expect(panel.locator(".val-boolean")).toHaveText("true");
    await expect(panel.locator(".val-null")).toHaveText("null");

    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
  });
}

test("React reuses pinned package metadata across preview edits", async ({ page, context }) => {
  await serveReactRuntime(context);
  const headers = { "access-control-allow-origin": "*" };
  let requests = 0;
  await context.route("https://cdn.jsdelivr.net/npm/metadata-smoke-fixture@1.2.3/package.json", (route) => {
    requests++;
    return route.fulfill({ headers, json: {} });
  });
  await context.route("https://esm.sh/metadata-smoke-fixture@1.2.3", (route) => route.fulfill({
    headers,
    contentType: "text/javascript",
    body: 'export default "ready";',
  }));

  await page.goto("/react");
  const preview = page.frameLocator('iframe[title="React preview"]');
  for (const title of ["First edit", "Second edit", "Third edit"]) {
    await editor(page).fill(`import status from 'metadata-smoke-fixture@1.2.3';
export default function App() { return <h1>${title} {status}</h1>; }`);
    await expect(preview.getByRole("heading", { name: `${title} ready` })).toBeVisible();
  }
  expect(requests).toBe(1);
});

test("late React metadata cannot replace a newer preview", async ({ page, context }) => {
  await serveReactRuntime(context);
  const headers = { "access-control-allow-origin": "*" };
  const metadataUrl = "https://cdn.jsdelivr.net/npm/delayed-preview-fixture@1.2.3/package.json";
  let release = () => {};
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await context.route(metadataUrl, async (route) => {
    await pending;
    await route.fulfill({ headers, json: {} }).catch(() => {});
  });
  await context.route("https://esm.sh/delayed-preview-fixture@1.2.3", (route) => route.fulfill({
    headers,
    contentType: "text/javascript",
    body: 'export const value = "ready";',
  }));

  try {
    await page.goto("/react");
    const iframe = page.getByTitle("React preview");
    const preview = iframe.contentFrame();
    const documents = await iframe.evaluateHandle((element) => {
      const seen: string[] = [];
      new MutationObserver((records) => {
        for (const record of records) if (record.oldValue) seen.push(record.oldValue);
        seen.push(element.getAttribute("srcdoc") ?? "");
      }).observe(element, { attributeFilter: ["srcdoc"], attributeOldValue: true });
      return seen;
    });
    await editor(page).fill(`import { value } from 'delayed-preview-fixture@1.2.3';
export default function App() { return <h1>Discarded preview {value}</h1>; }`);
    await expect(page.getByText("Preparing preview…", { exact: true })).toBeVisible();
    await editor(page).fill("export default function App() { return <h1>Newer preview</h1>; }");
    await expect(preview.getByRole("heading", { name: "Newer preview" })).toBeVisible();

    const metadata = page.waitForResponse(metadataUrl);
    release();
    await (await metadata).finished();
    await editor(page).fill(`import { value } from 'delayed-preview-fixture@1.2.3';
export default function App() { return <h1>Latest preview {value}</h1>; }`);
    await expect(preview.getByRole("heading", { name: "Latest preview ready" })).toBeVisible();
    expect(await documents.evaluate((seen) => seen.some((document) => document.includes("Discarded preview")))).toBe(false);
  } finally {
    release();
  }
});

test("Web preview reports an event handler error with the available detail", async ({ page }) => {
  const webJs = `const button = document.querySelector('#run');
button.onclick = () => { throw new Error('Web handler failed'); };
button.textContent = 'Trigger preview error';`;
  await page.goto("/web" + encodeToHash({ mode: "web", language: "javascript", code: "", css: "", webJs,
    html: '<button id="run">Waiting for JavaScript</button>',
  }));

  const preview = page.frameLocator('iframe[title="Web preview"]');
  await preview.getByRole("button", { name: "Trigger preview error" }).click();
  await page.getByRole("button", { name: /^Console\b/ }).click();
  await expect(page.getByRole("region", { name: "Preview console output" })).toContainText(
    /Web handler failed|The browser did not provide the error message or source location/,
  );
});
