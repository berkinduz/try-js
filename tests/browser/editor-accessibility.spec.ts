import { expect, type Page } from "@playwright/test";
import { editor, test } from "./browser-fixtures";

async function openBlankReactWorkspace(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem("jspark:react:code", "");
    localStorage.setItem("jspark:react:css", "");
  });
  await page.goto("/react");
}

test("the mode picker names include the visible language labels", async ({ page }) => {
  await page.goto("/");
  const javascript = page.getByRole("link", { name: "JavaScript", exact: true });
  const typescript = page.getByRole("link", { name: "TypeScript", exact: true });

  await expect(javascript.getByText("JavaScript", { exact: true })).toBeVisible();
  await expect(typescript.getByText("TypeScript", { exact: true })).toBeVisible();
  await typescript.click();
  await expect(typescript).toHaveAttribute("aria-current", "page");
  await expect(javascript).not.toHaveAttribute("aria-current", "page");
});

test("the script editor is named for the selected language", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("textbox", { name: "JavaScript code editor" })).toBeVisible();

  await page.getByRole("link", { name: "TypeScript", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "TypeScript code editor" })).toBeVisible();

  await page.getByRole("link", { name: "JavaScript", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "JavaScript code editor" })).toBeVisible();
});

test("the embedded playground exposes a named code editor", async ({ page }) => {
  await page.goto("/embed");
  await expect(page.getByRole("textbox", { name: "JavaScript code editor" })).toBeVisible();
});

test("the Web editor name follows the selected file", async ({ page }) => {
  await page.goto("/web");
  await expect(page.getByRole("textbox", { name: "HTML code editor" })).toBeVisible();

  await page.getByRole("button", { name: "CSS", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "CSS code editor" })).toBeVisible();

  await page.getByRole("button", { name: "JS", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "JavaScript code editor" })).toBeVisible();
});

test("the React editor is named for the visible file", async ({ page }) => {
  await page.goto("/react");
  await expect(page.getByRole("textbox", { name: "App.jsx code editor" })).toBeVisible();

  await page.getByRole("button", { name: "App.css", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "App.css code editor" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "App.jsx code editor" })).toHaveCount(0);
});

test("keyboard users can load the Web starter and begin editing", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("jspark:web:html", "");
    localStorage.setItem("jspark:web:css", "");
    localStorage.setItem("jspark:web:js", "");
  });
  await page.goto("/web");
  const starter = page.getByRole("button", { name: "Hello, Web", exact: true });
  await expect(starter).toBeVisible();
  await starter.press("Enter");

  await expect(editor(page)).toBeFocused();
  await expect(editor(page)).toContainText("<h1>Hello, Web</h1>");
  await expect(page.frameLocator('iframe[title="Web preview"]').getByRole("heading", { name: "Hello, Web" })).toBeVisible();
});

test("the React starter fills App.jsx and App.css in a blank workspace", async ({ page }) => {
  await openBlankReactWorkspace(page);
  const starter = page.getByRole("button", { name: "Counter component", exact: true });
  await expect(starter).toBeVisible();
  await starter.press("Enter");

  await expect(editor(page)).toBeFocused();
  await expect(editor(page)).toContainText("export default Counter;");
  await page.getByRole("button", { name: "App.css", exact: true }).click();
  await expect(editor(page)).toContainText(".container {");
});

test("the React starter preserves App.css when only App.jsx is blank", async ({ page }) => {
  const css = "body { color: rebeccapurple; }";
  await openBlankReactWorkspace(page);
  await page.getByRole("button", { name: "App.css", exact: true }).click();
  await editor(page).fill(css);
  await page.getByRole("button", { name: "App.jsx", exact: true }).click();

  await page.getByRole("button", { name: "Counter component", exact: true }).click();
  await expect(editor(page)).toContainText("export default Counter;");
  await page.getByRole("button", { name: "App.css", exact: true }).click();
  await expect(editor(page)).toHaveText(css);
});

for (const css of ["", "body { color: rebeccapurple; }"]) {
  test(`the React starter stays hidden with existing JSX and ${css ? "CSS" : "blank CSS"}`, async ({ page }) => {
    const jsx = "export default () => <p>My existing JSX</p>;";
    await openBlankReactWorkspace(page);
    await editor(page).fill(jsx);
    await page.getByRole("button", { name: "App.css", exact: true }).click();
    if (css) await editor(page).fill(css);
    await page.getByRole("button", { name: "App.jsx", exact: true }).click();

    await expect(page.getByRole("button", { name: "Counter component", exact: true })).toHaveCount(0);
    await expect(editor(page)).toHaveText(jsx);
    await page.getByRole("button", { name: "App.css", exact: true }).click();
    await expect(editor(page)).toHaveText(css);
  });
}
