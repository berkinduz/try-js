import { expect, type Page } from "@playwright/test";
import { encodeToHash } from "../../src/utils/share";
import { editor, seedEmptyScriptDraft, shortcut, test } from "./browser-fixtures";

async function captureClipboard(page: Page) {
  await page.evaluate(() => {
    const copies: string[] = [];
    Object.defineProperty(navigator.clipboard, "writeText", {
      value: async (text: string) => { copies.push(text); sessionStorage.setItem("copy-code-fixture", JSON.stringify(copies)); },
    });
  });
  return () => page.evaluate(() => JSON.parse(sessionStorage.getItem("copy-code-fixture") ?? "[]") as string[]);
}

function editorActions(page: Page) {
  return page.getByRole("group", { name: "Editor actions", exact: true });
}

test("Copy code in the pane bar shares temporary feedback with the editor shortcut", async ({ page }) => {
  await seedEmptyScriptDraft(page);
  await page.goto("/");
  const actions = editorActions(page);
  const copy = actions.getByRole("button", { name: "Copy code", exact: true });
  await expect(copy).toBeDisabled();
  await expect(copy).toHaveCSS("width", "28px");
  await expect(copy).toHaveCSS("height", "28px");
  await expect(copy).toHaveAttribute("title", shortcut === "Meta" ? "Copy code  ⌘⇧C" : "Copy code  Ctrl+Shift+C");

  const source = 'console.log("Copy from the editor");';
  await editor(page).fill(source);
  const clipboard = await captureClipboard(page);
  await editor(page).press(`${shortcut}+Shift+C`);
  await expect(copy).toHaveAttribute("data-copied", "true");
  await expect(actions.getByRole("status")).toHaveText("Code copied");
  expect(await clipboard()).toEqual([source]);
  await expect(page.locator(".toast-container")).toHaveCount(0);
  await expect(copy).not.toHaveAttribute("data-copied", "true");

  await copy.click();
  await expect(copy).toHaveAttribute("data-copied", "true");
  expect(await clipboard()).toEqual([source, source]);
  await expect(page.locator(".toast-container")).toHaveCount(0);
});

const html = "<h1>Copy HTML</h1>\n";
const jsx = "export default () => <h1>Copy JSX</h1>;";
const css = "body { color: rebeccapurple; }";

for (const { path, source, state, cssTab } of [
  { path: "/web", source: html, cssTab: "CSS", state: { mode: "web", language: "javascript", code: "", html, css, webJs: "" } },
  { path: "/react", source: jsx, cssTab: "App.css", state: { mode: "react", language: "javascript", code: jsx, css } },
] as const) {
  test(`Copy code uses the active file in ${path}`, async ({ page }) => {
    await page.goto(path + encodeToHash(state));
    await expect(editor(page)).toHaveText(source.trim());
    const clipboard = await captureClipboard(page);
    const copy = editorActions(page).getByRole("button", { name: "Copy code", exact: true });
    await copy.click();
    await expect(copy).toHaveAttribute("data-copied", "true");
    expect(await clipboard()).toEqual([source]);

    await page.getByRole("button", { name: cssTab, exact: true }).click();
    await expect(copy).not.toHaveAttribute("data-copied", "true");
    await expect(editor(page)).toHaveText(css);
    await copy.click();
    await expect(copy).toHaveAttribute("data-copied", "true");
    expect(await clipboard()).toEqual([source, css]);
  });
}
