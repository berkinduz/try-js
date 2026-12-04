import { expect } from "@playwright/test";
import { encodeToHash } from "../../src/utils/share";
import { editor, output, shortcut, test } from "./browser-fixtures";

const compiler = /\/assets\/transpiler-[^/]+\.js$/;
const worker = /\/assets\/typescript-worker-[^/]+\.js$/;

test("plain JavaScript runs without downloading the compiler or type worker", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    const address = request.url();
    if (compiler.test(address) || worker.test(address)) requests.push(address);
  });
  await page.goto("/");
  await editor(page).fill('console.log("plain JavaScript result")');
  await editor(page).press(`${shortcut}+Enter`);
  await expect(output(page)).toContainText("plain JavaScript result");
  expect(requests).toEqual([]);
});

test("TypeScript loads its compiler and worker when code needs them", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("jspark:language", "typescript"));
  const compilerRequest = page.waitForRequest(compiler);
  const workerRequest = page.waitForRequest(worker);
  await page.goto("/");
  await editor(page).fill('const answer: number = 42; console.log("typed answer " + answer);');
  await expect(output(page)).toContainText("typed answer 42");
  await Promise.all([compilerRequest, workerRequest]);

  await editor(page).fill('const answer: number = "mismatch"; console.log("still ran");');
  await expect(output(page)).toContainText("still ran");
  await expect(output(page).getByText("Type", { exact: true })).toBeVisible();
  await expect(output(page)).toContainText("Type 'string' is not assignable to type 'number'");
});

test("a JavaScript syntax error loads the parser and links to the invalid line", async ({ page }) => {
  await page.goto("/");
  await expect(editor(page)).toBeVisible();
  const compilerRequest = page.waitForRequest(compiler);
  await editor(page).fill("const first = 1;\nconst second = ;");
  await editor(page).press(`${shortcut}+Enter`);
  await expect(page.getByRole("button", { name: /^Go to line 2, column / })).toBeVisible();
  await compilerRequest;
});

test("a blocked compiler reports a TypeScript failure without disabling JavaScript", async ({ page }) => {
  await page.route(compiler, (route) => route.abort());
  await page.goto("/");
  await page.getByRole("button", { name: "TypeScript", exact: true }).click();
  await editor(page).fill("const value: number = 1;");
  await expect(output(page)).toContainText("Could not load the TypeScript compiler");

  await page.getByRole("button", { name: "JavaScript", exact: true }).click();
  await editor(page).fill('console.log("JavaScript still runs")');
  await expect(output(page)).toContainText("JavaScript still runs");
});

test("a delayed compiler cannot run code from a replaced document", async ({ page }) => {
  let releaseCompiler!: () => void;
  const gate = new Promise<void>((resolve) => { releaseCompiler = resolve; });
  await page.route(compiler, async (route) => {
    await gate;
    await route.continue();
  });
  try {
    await page.goto("/");
    const compilerRequest = page.waitForRequest(compiler);
    await page.getByRole("button", { name: "TypeScript", exact: true }).click();
    await editor(page).fill('const marker: string = "stale TypeScript output"; console.log(marker);');
    await compilerRequest;

    const next = encodeToHash({ language: "javascript", code: 'console.log("replacement document output")' });
    await page.evaluate((hash) => { window.location.hash = hash; }, next);
    await expect(output(page)).toContainText("replacement document output");
    const delivered = page.waitForResponse(compiler);
    releaseCompiler();
    await page.evaluate(async (url) => {
      await import(url);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }, (await delivered).url());
    await expect(page.locator('iframe[sandbox="allow-scripts"]')).toHaveCount(1);
    await expect(output(page)).toContainText("replacement document output");
    await expect(output(page)).not.toContainText("stale TypeScript output");
  } finally {
    releaseCompiler();
  }
});
