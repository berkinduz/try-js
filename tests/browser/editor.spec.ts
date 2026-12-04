import { expect } from "@playwright/test";
import { editor, output, seedEmptyScriptDraft, shortcut, test } from "./browser-fixtures";
import { serveReactRuntime } from "./react-runtime";

test("a JavaScript starter runs from the empty editor", async ({ page }) => {
  await seedEmptyScriptDraft(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Multiply a number", exact: true }).click();
  await expect(output(page).getByText("6", { exact: true })).toBeVisible();

  await editor(page).fill("const numbers = [2, 4];\nnumbers.map((number) => number * 10).join(', ')");
  await page.keyboard.press(`${shortcut}+Enter`);
  await expect(output(page)).toContainText("20, 40");
});

test("the empty editor lists starters and opens the example gallery", async ({ page }) => {
  await seedEmptyScriptDraft(page);
  await page.goto("/");
  const starters = page.getByRole("group", { name: "Start from" });
  await expect(page.locator(".cm-placeholder")).toHaveText("// Start typing — code runs as you type");
  await expect(starters.getByRole("list").getByRole("button")).toHaveCount(3);

  const browse = starters.getByRole("button", { name: "Browse all examples", exact: true });
  await browse.click();
  await expect(page.getByRole("dialog", { name: "Examples" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(browse).toBeFocused();
});

test("starter rows are keyboard accessible and stay visible until the first edit", async ({ page }) => {
  await seedEmptyScriptDraft(page);
  await page.goto("/");
  const code = editor(page);
  const starters = page.getByRole("group", { name: "Start from" });
  await code.focus();
  await expect(starters).toBeVisible();
  await code.press("Control+Space");
  const completions = page.getByRole("listbox", { name: "Completions" });
  await expect(completions).toBeVisible();
  await code.press("ArrowDown");
  await expect(code).toBeFocused();
  await code.press("Escape");
  await expect(completions).toBeHidden();
  await code.press("ArrowDown");
  await expect(starters.getByRole("button", { name: "Multiply a number" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(starters.getByRole("button", { name: "Map an array" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(code).toBeFocused();
  await expect(code).toContainText("numbers.map");
  await expect(starters).toBeHidden();

  await code.fill("");
  await expect(starters).toBeVisible();
  await code.press("Space");
  await expect(starters).toBeHidden();
});

test("switching language preserves the TypeScript draft", async ({ page }) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Playground modes" });
  const link = navigation.getByRole("link", { name: "TypeScript", exact: true });
  await link.click();
  const draft = 'const draft: string = "keep this";';
  await editor(page).fill(draft);
  await navigation.getByRole("link", { name: "JavaScript", exact: true }).click();
  await link.click();
  await expect(editor(page)).toHaveText(draft);
});

test("the TypeScript editor runs code with a type annotation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "TypeScript", exact: true }).click();
  await editor(page).fill('const score: number = 21;\nconsole.log(`TypeScript score: ${score * 2}`)');
  await expect(output(page)).toContainText("TypeScript score: 42");
});

test("the Web preview applies CSS and runs an event handler", async ({ page }) => {
  await page.goto("/web");
  await editor(page).fill('<button id="counter">Counter</button>');
  await page.getByRole("button", { name: "CSS", exact: true }).click();
  await editor(page).fill("#counter { color: rgb(12, 34, 56); }");
  await page.getByRole("button", { name: "JS", exact: true }).click();
  await editor(page).fill(`const counter = document.querySelector('#counter');
counter.textContent = 'Count 0';
counter.onclick = () => {
  counter.textContent = 'Count 1';
};`);

  const preview = page.frameLocator('iframe[title="Web preview"]');
  const counter = preview.getByRole("button", { name: "Count 0", exact: true });
  await expect(counter).toHaveCSS("color", "rgb(12, 34, 56)");
  await counter.click();
  await expect(preview.getByRole("button", { name: "Count 1", exact: true })).toBeVisible();
});

test("the React preview renders JSX and updates hook state after a click", async ({ page, context }) => {
  await serveReactRuntime(context);
  await page.goto("/react");
  await editor(page).fill(`import { useState } from 'react';
export default function App() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>React count {count}</button>;
}`);

  const preview = page.frameLocator('iframe[title="React preview"]');
  await preview.getByRole("button", { name: "React count 0", exact: true }).click();
  await expect(preview.getByRole("button", { name: "React count 1", exact: true })).toBeVisible();
});
