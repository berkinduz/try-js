import { expect } from "@playwright/test";
import { SYNTAX_THEMES } from "../../src/data/themes";
import { output, test } from "./browser-fixtures";

const script = 'console.log("Selection test", 42);';
const markup = '<button type="button">Selection test</button>';

for (const colorScheme of ["dark", "light"] as const) {
  test(`the first ${colorScheme} starter selection shows through the active line`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/");
    const activeLine = page.locator(".cm-content .cm-activeLine");
    await expect(activeLine).toHaveText("console.log(number * 3);");
    await expect.poll(() => activeLine.evaluate((line) => {
      const active = line.getBoundingClientRect();
      const selections = line.closest(".cm-editor")!.querySelectorAll(".cm-selectionBackground");
      return Array.from(selections).some((element) => {
        const selected = element.getBoundingClientRect();
        return selected.left < active.right && selected.right > active.left &&
          selected.top < active.bottom && selected.bottom > active.top;
      });
    })).toBe(true);

    const activeLineAlpha = await activeLine.evaluate((line) => {
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d")!;
      context.fillStyle = getComputedStyle(line).backgroundColor;
      context.fillRect(0, 0, 1, 1);
      return context.getImageData(0, 0, 1, 1).data[3];
    });
    expect(activeLineAlpha).toBeGreaterThan(0);
    expect(activeLineAlpha).toBeLessThan(255);
    const activeLineColor = await activeLine.evaluate((line) => getComputedStyle(line).backgroundColor);
    await expect(page.locator(".cm-lineNumbers .cm-activeLineGutter")).toHaveCSS("background-color", activeLineColor);
  });
}

for (const { id, mode } of SYNTAX_THEMES) {
  test(`mouse selection keeps JavaScript and Web syntax colors in ${id}`, async ({ page }) => {
    await page.addInitScript(({ id, mode, script, markup }) => {
      if (window.top !== window) return;
      localStorage.setItem("jspark:syntaxTheme", id);
      localStorage.setItem("jspark:interfaceTheme", JSON.stringify(mode));
      localStorage.setItem("jspark:code:javascript", script);
      localStorage.setItem("jspark:web:html", markup);
    }, { id, mode, script, markup });

    for (const [path, source] of [
      ["/", script],
      ["/web", markup],
    ]) {
      await test.step(path, async () => {
        await page.goto(path);
        const canvas = page.locator(".cm-editor");
        await expect(canvas).toHaveAttribute("data-syntax-theme", id);
        const line = canvas.locator(".cm-line");
        const { start, end, y } = await line.evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const { left, right, top, height } = range.getBoundingClientRect();
          return { start: left + 0.25, end: right + 1, y: top + height / 2 };
        });
        await page.mouse.move(start, y);
        await page.mouse.down();
        await page.mouse.move(end, y, { steps: 5 });
        await page.mouse.up();
        await expect.poll(() => page.evaluate(() => getSelection()?.toString())).toBe(source);

        const tokens = await line.locator("span").evaluateAll((spans) => spans.map((span) => {
          const nativeSelection = getComputedStyle(span, "::selection");
          return {
            text: span.textContent,
            normal: getComputedStyle(span).color,
            selected: nativeSelection.color,
            nativeBackground: nativeSelection.backgroundColor,
          };
        }));
        expect(new Set(tokens.map(({ normal }) => normal)).size).toBeGreaterThan(1);
        expect(tokens.filter(({ normal, selected }) => normal !== selected)).toEqual([]);
        expect(new Set(tokens.map(({ nativeBackground }) => nativeBackground))).toEqual(new Set(["rgba(0, 0, 0, 0)"]));
        const selection = canvas.locator(".cm-selectionBackground");
        await expect(selection).toBeVisible();
        const activeLineColor = await line.evaluate((element) => getComputedStyle(element).backgroundColor);
        await expect(selection).not.toHaveCSS("background-color", activeLineColor);
        await expect(selection).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      });

      if (path === "/") {
        const logged = output(page).getByText("Selection test", { exact: true });
        await expect(logged).toBeVisible();
        const consoleStillUsesPageSelection = await logged.evaluate((element) => {
          const selected = getComputedStyle(element, "::selection");
          const page = getComputedStyle(document.body);
          return selected.color === page.backgroundColor && selected.backgroundColor === page.color;
        });
        expect(consoleStillUsesPageSelection).toBe(true);
      }
    }
  });
}
