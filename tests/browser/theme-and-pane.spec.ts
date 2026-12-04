import { expect, type Locator } from "@playwright/test";
import axe from "axe-core";
import { chooseSetting, editor, seedEmptyScriptDraft, test } from "./browser-fixtures";

async function contrast(locator: Locator, property = "color") {
  return locator.evaluate((element, property) => {
    const context = document.createElement("canvas").getContext("2d")!;
    const pixels = (value: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const luminance = (pixels: number[]) => {
      const colors = pixels.slice(0, 3).map((value) => {
        const channel = value / 255;
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * colors[0] + 0.7152 * colors[1] + 0.0722 * colors[2];
    };
    let background = [255, 255, 255, 255];
    let opacity = 1;
    const layers: number[][] = [];
    for (let parent: Element | null = element; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      opacity *= Number(style.opacity);
      layers.unshift(pixels(style.backgroundColor));
    }
    const composite = (source: number[], destination: number[], alpha: number) => destination.map((value, index) => source[index] * alpha + value * (1 - alpha));
    for (const layer of layers) background = composite(layer, background, layer[3] / 255);
    const paint = pixels(getComputedStyle(element).getPropertyValue(property));
    const visible = composite(paint, background, opacity * paint[3] / 255);
    const light = luminance(visible);
    const dark = luminance(background);
    return (Math.max(light, dark) + 0.05) / (Math.min(light, dark) + 0.05);
  }, property);
}

test("a fresh light system uses the light editor background by default", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  const canvas = page.locator(".cm-editor");
  await expect(canvas).toHaveAttribute("data-syntax-theme", "one-light");
  await expect(canvas).toHaveCSS("background-color", "rgb(250, 250, 250)");

  await page.emulateMedia({ colorScheme: "dark" });
  await expect(canvas).toHaveAttribute("data-syntax-theme", "one-dark");
  await expect(canvas).toHaveCSS("background-color", "rgb(21, 21, 21)");
});

test("a legacy syntax palette migrates the interface once and remains independently editable", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await seedEmptyScriptDraft(page);
  await page.addInitScript(() => {
    if (window.top === window && localStorage.getItem("jspark:syntaxTheme") === null) {
      localStorage.setItem("jspark:syntaxTheme", "github-light");
    }
  });
  await page.goto("/");
  const app = page.locator("html");
  const canvas = page.locator(".cm-editor");
  await expect(app).toHaveAttribute("data-theme", "light");
  await expect(canvas).toHaveAttribute("data-syntax-theme", "github-light");
  expect(await page.evaluate(() => localStorage.getItem("jspark:interfaceTheme"))).toBe('"light"');

  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await chooseSetting(page, "Syntax theme", "Monokai");
  await page.reload();
  await expect(app).toHaveAttribute("data-theme", "light");
  await expect(canvas).toHaveAttribute("data-syntax-theme", "monokai");
  await expect(page.locator(".editor-empty__label")).toHaveCSS("color", "rgb(170, 170, 170)");
});

test("editor and console empty-state text retains AA contrast in both interface themes", async ({ page }) => {
  await seedEmptyScriptDraft(page);
  await page.goto("/");
  const settings = page.getByRole("button", { name: "Settings", exact: true });
  await settings.click();
  const text = [
    page.locator(".toolbar__logo--ts"),
    page.locator(".editor-empty__label"),
    page.locator(".console-empty__text"),
  ];
  for (const theme of ["Dark", "Light"]) {
    await chooseSetting(page, "Interface theme", theme);
    for (const locator of text) {
      await expect(locator).toBeVisible();
      await expect.poll(() => contrast(locator), { message: `${theme}: ${(await locator.textContent())?.trim()}` }).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("the active mobile tab has readable text and a high-contrast marker in a light theme", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await chooseSetting(page, "Interface theme", "Light");
  await page.keyboard.press("Escape");
  const tab = page.locator(".mobile-tab.active");
  await expect.poll(() => contrast(tab)).toBeGreaterThanOrEqual(4.5);
  await expect.poll(() => contrast(tab, "border-bottom-color")).toBeGreaterThanOrEqual(3);
});

test("editor syntax stays readable in both dark and light palettes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox").fill('// Readable comment\nconst message = "Hello";\nconsole.log(message, 42, /hello/);');
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  for (const value of ["One Dark", "One Light", "Dracula", "GitHub Light", "Monokai", "Solarized Dark"]) {
    await chooseSetting(page, "Syntax theme", value);
    const tokens = ["// Readable comment", "const", '"Hello"', "42", "/hello/"];
    for (const text of tokens) {
      const token = page.locator(".cm-content").getByText(text, { exact: true });
      await expect.poll(() => contrast(token), { message: `${value}: ${text}` }).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test("axe checks editor language names, empty-state controls and theme contrast", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedEmptyScriptDraft(page);
  await page.goto("/");
  for (const theme of ["one-dark", "github-light"]) {
    await page.evaluate((id) => {
      localStorage.setItem("jspark:syntaxTheme", id);
      localStorage.setItem("jspark:interfaceTheme", JSON.stringify(id === "one-dark" ? "dark" : "light"));
    }, theme);
    for (const path of ["/", "/web", "/react", "/embed"]) {
      await page.goto(path);
      await expect(editor(page)).toBeVisible();
      await page.addScriptTag({ content: axe.source });
      const violations = await page.evaluate(async () => {
        const engine = (window as Window & { axe: typeof axe }).axe;
        const result = await engine.run({
          iframes: false,
          runOnly: ["aria-input-field-name", "aria-hidden-focus", "color-contrast"],
        });
        return result.violations.map(({ id, nodes }) => ({ id, nodes: nodes.map(({ target }) => target) }));
      });
      expect(violations, `${theme} ${path}`).toEqual([]);
    }
  }
});

test("Help offers the Buy Me a Coffee link below Getting started", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  const settings = page.getByRole("dialog", { name: "Settings", exact: true });
  await expect(settings.getByRole("link", { name: "Buy Me a Coffee" })).toHaveCount(0);
  await settings.getByRole("button", { name: "Help", exact: true }).click();
  const help = page.getByRole("dialog", { name: "Help", exact: true });
  await expect(help.getByRole("heading", { name: "Getting started" })).toBeVisible();
  await expect(help.getByRole("listitem")).toHaveCount(3);
  const support = help.getByRole("link", { name: "Buy Me a Coffee" });
  await expect(support).toBeVisible();
  await expect(support).toHaveAttribute("href", "https://buymeacoffee.com/berkinduz");
  await expect(support).toHaveAttribute("target", "_blank");
  await expect(support).toHaveCSS("transition-duration", "0s");
});

test("the active workspace and file tabs share a neutral underline", async ({ page }) => {
  const modes = [
    { name: "JavaScript" },
    { name: "TypeScript" },
    { name: "Web", file: "CSS" },
    { name: "React", file: "App.css" },
  ] as const;
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Playground modes" });
  for (const mode of modes) {
    const tab = navigation.getByRole("link", { name: mode.name, exact: true });
    await tab.click();
    const active = navigation.locator('[aria-current="page"]');
    await expect(active).toHaveCount(1);
    await expect(active).toHaveAccessibleName(mode.name);
    const color = await active.evaluate((element) => {
      const probe = document.createElement("span");
      probe.style.color = "var(--text-primary)";
      element.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    expect(await active.evaluate(element => getComputedStyle(element).boxShadow)).toContain(color);
    for (const other of await navigation.locator('.toolbar__logo:not([aria-current="page"])').all()) {
      await expect(other).toHaveCSS("box-shadow", "none");
    }
    if ("file" in mode) {
      const file = page.getByRole("button", { name: mode.file, exact: true });
      await file.click();
      await expect(file).toHaveAttribute("aria-pressed", "true");
      await expect(file).toHaveCSS("border-bottom-color", color);
    }
  }
});

test("the logo dot identifies the mode in both themes and stays neutral on reading pages", async ({ page }) => {
  const modes = ["JavaScript", "TypeScript", "Web", "React"];
  const palettes = {
    light: ["rgb(184, 154, 0)", "rgb(47, 111, 184)", "rgb(196, 70, 27)", "rgb(15, 127, 156)"],
    dark: ["rgb(240, 208, 0)", "rgb(75, 143, 214)", "rgb(236, 106, 60)", "rgb(88, 196, 220)"],
  } as const;
  for (const colorScheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    const navigation = page.getByRole("navigation", { name: "Playground modes" });
    const dot = page.locator(".toolbar .tryjs-brand__dot");
    await expect(dot).toHaveAttribute("aria-hidden", "true");
    await expect(dot).toHaveCSS("transition-duration", "0s");
    for (const [index, mode] of modes.entries()) {
      await navigation.getByRole("link", { name: mode, exact: true }).click();
      await expect(dot).toHaveCSS("background-color", palettes[colorScheme][index]);
    }
  }
  await page.goto("/features");
  await expect(page.locator(".tryjs-brand__dot")).not.toHaveAttribute("data-mode");
});

test("the separator resizes from the keyboard, clamps both panes and keeps the saved ratio", async ({ page }) => {
  await page.goto("/");
  const separator = page.getByRole("separator", { name: "Editor width" });
  await expect(separator).toHaveAttribute("aria-orientation", "vertical");
  await expect(separator).toHaveAttribute("aria-valuenow", "55");
  await separator.focus();
  await page.keyboard.press("ArrowRight");
  await expect(separator).toHaveAttribute("aria-valuenow", "60");
  await page.keyboard.press("ArrowLeft");
  await expect(separator).toHaveAttribute("aria-valuenow", "55");

  await page.keyboard.press("Home");
  await expect(separator).toHaveAttribute("aria-valuenow", (await separator.getAttribute("aria-valuemin"))!);
  expect((await page.locator(".split-pane__left").boundingBox())?.width).toBeGreaterThanOrEqual(199);
  await page.keyboard.press("End");
  const max = (await separator.getAttribute("aria-valuemax"))!;
  await expect(separator).toHaveAttribute("aria-valuenow", max);
  expect((await page.locator(".split-pane__right").boundingBox())?.width).toBeGreaterThanOrEqual(199);
  await page.keyboard.press("ArrowRight");
  await expect(separator).toHaveAttribute("aria-valuenow", max);
  await page.reload();
  await expect(separator).toHaveAttribute("aria-valuenow", max);
});

test("pointer dragging updates the separator value and restores it on reload", async ({ page }) => {
  await page.goto("/web");
  const separator = page.getByRole("separator", { name: "Editor width" });
  await expect(separator).toHaveAttribute("aria-valuenow", "55");
  const handle = (await separator.boundingBox())!;
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 128, y, { steps: 3 });
  await page.mouse.up();
  const ratio = Number(await separator.getAttribute("aria-valuenow"));
  expect(ratio).toBeGreaterThan(40);
  expect(ratio).toBeLessThan(50);
  await page.reload();
  await expect(separator).toHaveAttribute("aria-valuenow", String(ratio));
  await separator.dblclick();
  await expect(separator).toHaveAttribute("aria-valuenow", "50");
});

test("two quick separator drags keep the new width until a real double-click resets it", async ({ page }) => {
  // The divider occupies 6px, leaving 1000px for both panes.
  await page.setViewportSize({ width: 1006, height: 760 });
  await page.goto("/");
  const separator = page.getByRole("separator", { name: "Editor width" });
  await expect(separator).toHaveAttribute("aria-valuenow", "55");
  const handle = (await separator.boundingBox())!;
  const x = handle.x + handle.width / 2;
  const y = handle.y + handle.height / 2;
  const clicks = await separator.evaluateHandle((element) => {
    const observed = { doubleClick: false };
    element.addEventListener("dblclick", () => { observed.doubleClick = true; }, { once: true });
    return observed;
  });

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 80, y);
  await page.mouse.up();
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.move(x + 140, y);
  await page.mouse.up({ clickCount: 2 });

  // Some engines suppress a native double-click after a pressed pointer has moved.
  if (!await clicks.evaluate((observed) => observed.doubleClick)) {
    await separator.dispatchEvent("dblclick", { button: 0, detail: 2, clientX: x + 140, clientY: y });
  }
  await clicks.dispose();
  await expect(separator).toHaveAttribute("aria-valuenow", "69");
  await separator.dblclick();
  await expect(separator).toHaveAttribute("aria-valuenow", "50");
});
