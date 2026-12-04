import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { blockExternalRequests, copyShareText, editor, output, seedEmptyScriptDraft, test } from "./browser-fixtures";
import { serveReactRuntime } from "./react-runtime";

for (const { option, source } of [
  { option: "Copy link", source: "const number = 2;\nconsole.log(number * 3);" },
  { option: "Copy selection link", source: "2" },
] as const) {
  test(`the quick example's ${option} opens the intended source`, async ({ page, browser }) => {
    await seedEmptyScriptDraft(page);
    await page.goto("/");
    await page.getByRole("button", { name: "Multiply a number", exact: true }).click();
    await expect(output(page)).toContainText("6");
    const link = await copyShareText(page, option);

    const recipient = await browser.newContext();
    try {
      await blockExternalRequests(recipient);
      const sharedPage = await recipient.newPage();
      await sharedPage.goto(link);
      await expect(editor(sharedPage)).toHaveText(source, { useInnerText: true });
    } finally {
      await recipient.close();
    }
  });
}

test("Share does not interrupt a keyboard choice made as the menu opens", async ({ page }) => {
  await page.goto("/");
  const share = page.getByRole("button", { name: "Share", exact: true });
  const opening = await share.evaluateHandle((button) => ({
    firstActionWasFocused: new Promise<boolean>((resolve) => {
      const wrapper = button.parentElement!;
      const observer = new MutationObserver(() => {
        const actions = [...wrapper.querySelectorAll<HTMLButtonElement>(".playground-share-menu button")];
        const exportAction = actions.find((action) => action.textContent === "Export as image");
        if (!exportAction) return;
        observer.disconnect();
        const firstActionWasFocused = document.activeElement === actions[0];
        exportAction.focus();
        resolve(firstActionWasFocused);
      });
      observer.observe(wrapper, { childList: true, subtree: true });
    }),
  }));

  await share.press("Enter");
  const firstActionWasFocused = await opening.evaluate((state) => state.firstActionWasFocused);
  await opening.dispose();
  expect(firstActionWasFocused).toBe(true);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "Export as image" }).getByRole("button", { name: "Close" })).toBeFocused();
});

test("the PNG dialog keeps keyboard focus inside and restores Share on dismissal", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('console.log("image focus")');
  const share = page.getByRole("button", { name: "Share", exact: true });
  await share.click();
  await page.getByRole("button", { name: "Export as image" }).click();

  const dialog = page.getByRole("dialog", { name: "Export as image" });
  const close = dialog.getByRole("button", { name: "Close" });
  const copy = dialog.getByRole("button", { name: "Copy to clipboard" });
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(copy).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(share).toBeFocused();

  await share.press("Enter");
  await page.getByRole("button", { name: "Export as image" }).press("Enter");
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(share).toBeFocused();
});

test("the PNG dialog downloads a valid image after changing export options", async ({ page }) => {
  await page.goto("/");
  await editor(page).fill('console.log("image download")');
  await page.getByRole("button", { name: "Share", exact: true }).click();
  await page.getByRole("button", { name: "Export as image" }).click();
  await page.getByRole("combobox", { name: "Padding" }).selectOption("wide");

  const downloadReady = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toBe("tryjs-snippet.png");
  const bytes = await readFile(await download.path());
  expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  expect(bytes.length).toBeGreaterThan(1000);
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("Image download started");
});

test("examples restore the search and filters on Back without changing the canonical URL", async ({ page }) => {
  await page.goto("/snippets");
  const search = page.getByRole("searchbox", { name: "Search examples" });
  const javascript = page.getByRole("button", { name: "JavaScript", exact: true });
  const goal = page.getByRole("combobox", { name: "Goal" });
  await search.fill("destructuring");
  await javascript.click();
  await goal.selectOption("explore");
  await expect(page.getByRole("status").filter({ hasText: "1 example" })).toBeVisible();

  await page.locator('a[href="/snippets/destructuring"]').first().click();
  await expect(page).toHaveURL(/\/snippets\/destructuring$/);
  await page.goBack();
  await expect(search).toHaveValue("destructuring");
  await expect(javascript).toHaveAttribute("aria-pressed", "true");
  await expect(goal).toHaveValue("explore");
  expect(new URL(page.url()).searchParams.get("q")).toBe("destructuring");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://tryjs.app/snippets");

  await page.reload();
  await expect(search).toHaveValue("destructuring");
  await expect(javascript).toHaveAttribute("aria-pressed", "true");
  await expect(goal).toHaveValue("explore");
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(page).toHaveURL(/\/snippets$/);
});

test("the examples home link includes its visible brand text in its accessible name", async ({ page }) => {
  for (const route of ["/snippets", "/snippets/destructuring"]) {
    await page.goto(route);
    await expect(page.getByRole("link", { name: "TryJS home", exact: true })).toHaveAttribute("href", "/");
  }
});

test("the examples filter URL is preserved in the browser and redacted by both analytics integrations", async ({ page }) => {
  await page.goto("/snippets?q=private-search-fixture&technology=javascript&utm_source=sample");
  await expect(page.getByRole("searchbox")).toHaveValue("private-search-fixture");

  const dispatched = await page.evaluate(() => {
    const tracker = document.getElementById("umami-tracker");
    const umami = Reflect.get(window, tracker?.getAttribute("data-before-send") ?? "");
    const queuedVercel = (Reflect.get(window, "vaq") ?? []) as [string, unknown][];
    const vercel = queuedVercel.find(([event]) => event === "beforeSend")?.[1];
    const filterUrl = window.location.pathname + window.location.search;
    return {
      umami: typeof umami === "function" ? umami("event", {
        url: filterUrl,
        referrer: window.location.href,
        name: "examples_filter_used",
        data: { filter: "technology", value: "JavaScript" },
      }) : null,
      vercel: typeof vercel === "function" ? vercel({ type: "pageview", url: window.location.href }) : null,
    };
  });
  const origin = new URL(page.url()).origin;
  const filtered = "/snippets?technology=javascript&utm_source=sample";
  expect(dispatched.umami).toEqual({
    url: filtered,
    referrer: origin + filtered,
    name: "examples_filter_used",
    data: { filter: "technology", value: "JavaScript" },
  });
  expect(dispatched.vercel).toEqual({ type: "pageview", url: origin + filtered });

  const requestStarted = page.waitForRequest(request => request.url().endsWith("/favicon-32.png?analytics-fixture"));
  await page.evaluate(() => fetch("/favicon-32.png?analytics-fixture"));
  expect(await (await requestStarted).headerValue("referer")).toBe(`${origin}/`);
});

async function openExamplePreview(page: Page, slug: string, title: string) {
  await page.goto(`/snippets/${slug}`);
  await page.getByRole("region", { name: "Live example" }).scrollIntoViewIfNeeded();
  return page.frameLocator(".example-live__frame > iframe").frameLocator(`iframe[title="${title}"]`);
}

test("the localStorage example saves and clears a preference inside the sandbox", async ({ page }) => {
  const preview = await openExamplePreview(page, "localstorage", "Web preview");
  await expect(preview.getByText("Preview storage: in memory.", { exact: true })).toBeVisible();
  await preview.getByLabel("Theme").selectOption("dark");
  await preview.getByRole("button", { name: "Save theme", exact: true }).click();
  await expect(preview.getByRole("status")).toHaveText("Saved theme: dark");
  await preview.getByRole("button", { name: "Clear saved theme", exact: true }).click();
  await expect(preview.getByRole("status")).toHaveText("No saved theme.");
});

test("the Grid example places cards in two columns and wraps the third card", async ({ page }) => {
  const preview = await openExamplePreview(page, "css-grid-layout", "Web preview");
  const cards = preview.locator(".card");
  await expect(cards).toHaveCount(3);
  const positions = await cards.evaluateAll(elements => elements.map(element => {
    const { x, y } = element.getBoundingClientRect();
    return { x, y };
  }));
  expect(positions[0].y).toBe(positions[1].y);
  expect(positions[1].x).toBeGreaterThan(positions[0].x);
  expect(positions[2].x).toBe(positions[0].x);
  expect(positions[2].y).toBeGreaterThan(positions[0].y);
});

test("the Flexbox example centers its card on both axes", async ({ page }) => {
  const preview = await openExamplePreview(page, "css-flexbox-centering", "Web preview");
  await expect(preview.getByText("Centered on both axes", { exact: true })).toBeVisible();
  const inset = await preview.locator(".stage").evaluate(stage => {
    const outer = stage.getBoundingClientRect();
    const inner = stage.firstElementChild!.getBoundingClientRect();
    return {
      horizontal: (inner.left - outer.left) - (outer.right - inner.right),
      vertical: (inner.top - outer.top) - (outer.bottom - inner.bottom),
    };
  });
  expect(inset.horizontal).toBeCloseTo(0, 0);
  expect(inset.vertical).toBeCloseTo(0, 0);
});

test("the useEffect cleanup example cancels its timer when the child unmounts", async ({ page, context }) => {
  await serveReactRuntime(context);
  const preview = await openExamplePreview(page, "react-useeffect-cleanup", "React preview");
  await preview.getByRole("button", { name: "Start timer", exact: true }).click();
  const result = preview.getByRole("status");
  await expect(result).toHaveText(/^Ticks: [1-9]\d*$/);
  await preview.getByRole("button", { name: "Stop timer", exact: true }).click();
  const stoppedAt = await result.textContent();
  const later = await result.evaluate(async element => {
    await new Promise(resolve => setTimeout(resolve, 350));
    return element.textContent;
  });
  expect(later).toBe(stoppedAt);
});

test("the useReducer example handles add, remove and reset actions", async ({ page, context }) => {
  await serveReactRuntime(context);
  const preview = await openExamplePreview(page, "react-usereducer", "React preview");
  await preview.getByRole("button", { name: "Add item", exact: true }).click({ clickCount: 2 });
  await expect(preview.getByRole("status")).toHaveText("Items: 2");
  await preview.getByRole("button", { name: "Remove item", exact: true }).click();
  await expect(preview.getByRole("status")).toHaveText("Items: 1");
  await preview.getByRole("button", { name: "Reset cart", exact: true }).click();
  await expect(preview.getByRole("status")).toHaveText("Items: 0");
});

test("the custom hook example keeps separate state for each call", async ({ page, context }) => {
  await serveReactRuntime(context);
  const preview = await openExamplePreview(page, "react-custom-hook", "React preview");
  await preview.getByRole("button", { name: "Toggle notes", exact: true }).click();
  await expect(preview.getByText("Notes are open.", { exact: true })).toBeVisible();
  await expect(preview.getByText("Details are open.", { exact: true })).toBeHidden();
  await preview.getByRole("button", { name: "Toggle details", exact: true }).click();
  await expect(preview.getByText("Details are open.", { exact: true })).toBeVisible();
  await expect(preview.getByText("Notes are open.", { exact: true })).toBeVisible();
});

test("the controlled React input updates and clears its greeting", async ({ page, context }) => {
  await serveReactRuntime(context);
  const preview = await openExamplePreview(page, "react-controlled-input", "React preview");
  const input = preview.getByRole("textbox", { name: "Name" });
  await input.fill("Ada");
  await expect(preview.getByRole("status")).toHaveText("Hello, Ada!");
  await preview.getByRole("button", { name: "Clear name", exact: true }).click();
  await expect(input).toHaveValue("");
  await expect(preview.getByRole("status")).toHaveText("Enter a name to see a greeting.");
});

test.describe("320px touch viewport", () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true });

  for (const route of ["/", "/web"]) {
    test(`Share stays reachable without horizontal overflow on ${route}`, async ({ page }) => {
      await page.goto(route);
      const actions = page.getByRole("group", { name: "Editor actions" });
      const copy = actions.getByRole("button", { name: "Copy code", exact: true });
      const format = actions.getByRole("button", { name: "Format code", exact: true });
      const share = actions.getByRole("button", { name: "Share", exact: true });
      await expect(share).toBeVisible();
      await expect(share.getByText("Share", { exact: true })).toBeVisible();
      for (const button of [copy, format, share]) await expect(button).toHaveCSS("height", "28px");
      await expect(copy).toHaveCSS("width", "28px");
      await expect(format).toHaveCSS("width", "28px");
      await expect(share).toHaveCSS("padding-inline-start", "8px");
      await expect(share).toHaveCSS("column-gap", "6px");
      const [copyBox, formatBox, shareBox] = await Promise.all([copy.boundingBox(), format.boundingBox(), share.boundingBox()]);
      expect(formatBox!.x - (copyBox!.x + copyBox!.width)).toBeCloseTo(4);
      expect(shareBox!.x - (formatBox!.x + formatBox!.width)).toBeCloseTo(8);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
      await share.tap();
      await expect(share).toHaveAttribute("aria-expanded", "true");
      await expect(page.getByRole("button", { name: "Copy link", exact: true })).toBeInViewport();
      await expect(page.getByRole("button", { name: "Copy embed code", exact: true })).toBeInViewport();
    });
  }
});
