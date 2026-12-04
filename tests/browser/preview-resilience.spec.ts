import { expect } from "@playwright/test";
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
      ? 'console.info("drawer smoke output");'
      : 'export default function App() { console.info("drawer smoke output"); return <p>Preview</p>; }');

    const toggle = page.getByRole("button", { name: /^Console\b/ });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(toggle).toHaveAttribute("aria-controls", /.+/);
    const panel = page.locator(`[id="${await toggle.getAttribute("aria-controls")}"]`);
    await expect(panel).toHaveCount(1);
    await expect(panel).toBeHidden();

    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(panel.getByText("drawer smoke output", { exact: true })).toBeVisible();

    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();
  });
}
