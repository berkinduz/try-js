import { expect } from "@playwright/test";
import { editor, output, shortcut, test } from "./browser-fixtures";
import { serveReactRuntime } from "./react-runtime";

test("the first JavaScript example runs and updates after editing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /try a quick example/i }).click();
  await expect(output(page).getByText("6", { exact: true })).toBeVisible();

  await editor(page).fill("const numbers = [2, 4];\nnumbers.map((number) => number * 10).join(', ')");
  await page.keyboard.press(`${shortcut}+Enter`);
  await expect(output(page)).toContainText("20, 40");
});

test("the TypeScript editor runs code with a type annotation", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "TS (TypeScript)", exact: true }).click();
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
