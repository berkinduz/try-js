import { expect } from "@playwright/test";
import { editor, output, shortcut, test } from "./browser-fixtures";
import { serveReactRuntime } from "./react-runtime";

test("clicking the quick example card runs the first JavaScript example", async ({ page }) => {
  await page.goto("/");
  const example = page.locator(".editor-placeholder__sample");
  const point = await example.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  });
  await page.mouse.click(point.x, point.y);
  await expect(output(page).getByText("6", { exact: true })).toBeVisible();

  await editor(page).fill("const numbers = [2, 4];\nnumbers.map((number) => number * 10).join(', ')");
  await page.keyboard.press(`${shortcut}+Enter`);
  await expect(output(page)).toContainText("20, 40");
});

test("the starter panel previews code and opens its example destinations", async ({ page }) => {
  await page.goto("/");
  const starter = page.locator(".editor-placeholder");
  await expect(starter.getByRole("heading", { name: "Start typing to run code" })).toBeVisible();
  await expect(starter.getByText("const number = 2;", { exact: false })).toBeVisible();

  const examples = starter.getByRole("button", { name: /^Examples/ });
  await examples.click();
  await expect(page.getByRole("dialog", { name: "Examples" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(examples).toBeFocused();

  await starter.getByRole("button", { name: /^Web playground/ }).click();
  await expect(page).toHaveURL(/\/web$/);
});

test("the npm starter puts its package imports in the editor", async ({ page }) => {
  await page.goto("/");
  const examples = page.locator(".editor-placeholder");
  await examples.getByRole("button", { name: /^npm imports/ }).click();
  await expect(editor(page)).toContainText('import dayjs from "dayjs"');
  await expect(editor(page)).toContainText('import _ from "lodash"');
});

test("the starter hint lets a click reach the editor without loading an example", async ({ page }) => {
  await page.goto("/");
  const hint = page.getByRole("heading", { name: "Start typing to run code" });
  const box = await hint.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(editor(page)).toBeFocused();
  await page.keyboard.insertText('console.log("typed directly");');
  await expect(output(page)).toContainText("typed directly");
});

test("the TypeScript starter opens the language without replacing a draft", async ({ page }) => {
  await page.goto("/");
  const starter = page.locator(".editor-placeholder").getByRole("button", { name: /^TypeScript/ });
  await expect(starter).toBeVisible();
  await starter.click();
  await expect(output(page)).toContainText("Object { ok, error }");

  const draft = 'const draft: string = "keep this";';
  await editor(page).fill(draft);
  await page.getByRole("button", { name: "JavaScript", exact: true }).click();
  await starter.click();
  await expect(editor(page)).toHaveText(draft);
});

test("the TypeScript editor runs code with a type annotation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "TypeScript", exact: true }).click();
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
