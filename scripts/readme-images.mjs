import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium, expect } from "@playwright/test";
import gifenc from "gifenc";
import sharp from "sharp";
import { serveReactRuntime } from "../tests/browser/react-runtime.ts";
import { writeSocialPreview } from "./readme-social-preview.mjs";

const { GIFEncoder, applyPalette, quantize } = gifenc;
const origin = "http://127.0.0.1:4175";
const viewport = { width: 1440, height: 900 };
const images = new URL("../docs/images/", import.meta.url);
const screenshotStyle = `
  :focus, :focus-visible, .gallery-search .examples-search:focus-within {
    outline: none !important;
  }
  .cm-content ::selection, .cm-content::selection { color: var(--editor-fg) !important; }
  .cm-cursorLayer, .toast-container { visibility: hidden !important; }
`;
const captureOptions = { caret: "hide", style: screenshotStyle };

const coffeeCode = `const bags = 12;
const pricePerBag = 14;

const order = {
  blend: "House roast",
  bags,
  total: bags * pricePerBag,
  inStock: bags <= 20,
};

console.log(order);
console.log(order.total);
console.log(order.inStock ? "Ready to pack" : "Restock needed");`;

const typeCode = `interface InventoryItem {
  name: string;
  stock: number;
}

const coffee: InventoryItem = {
  name: "House roast",
  stock: "12",
};

console.log(coffee.stock);`;

const webHtml = `<main>
  <p class="label">Color study</p>
  <h1>Coastal palette</h1>
  <div class="swatches" aria-label="Color swatches">
    <div data-color="#214E66"><span>Deep sea</span></div>
    <div data-color="#58968C"><span>Sea glass</span></div>
    <div data-color="#F0C081"><span>Warm sand</span></div>
  </div>
  <button type="button">Reverse palette</button>
</main>`;

const webCss = `
  :root { color-scheme: light dark; }
  body {
    margin: 0;
    font: 16px/1.5 system-ui, sans-serif;
    background: light-dark(#eaf1f3, #14242c);
    color: light-dark(#183644, #e8f4f4);
  }
  main {
    width: min(100% - 5rem, 32rem);
    margin: 5rem auto 0;
  }
  .label { text-transform: uppercase; letter-spacing: .18em; font-size: 12px; }
  h1 { font-size: clamp(2rem, 6vw, 3rem); line-height: 1; margin: .4em 0 .7em; }
  .swatches {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    border-radius: 12px;
    overflow: hidden;
  }
  .swatches div { display: grid; align-items: end; min-height: 11rem; }
  .swatches span { padding: .5em 1em; background: #162e3ae8; color: #fff; }
  button {
    font: inherit;
    color: inherit;
    background: transparent;
    border: 1px solid currentColor;
    border-radius: 8px;
    margin-top: 1.5rem;
    padding: .45em .8em;
    cursor: pointer;
  }`;

const webJs = `const palette = document.querySelector(".swatches");
const swatches = [...palette.children];

for (const swatch of swatches) {
  swatch.style.background = swatch.dataset.color;
}

document.querySelector("button").addEventListener("click", () => {
  palette.append(...[...palette.children].reverse());
});`;

const reactCode = `import { useState } from "react";

export default function FocusTimer() {
  const [minutes, setMinutes] = useState(25);

  return (
    <main className="timer">
      <p>Focus session</p>
      <h1>{minutes}:00</h1>
      <p>Set aside a little time for one thing.</p>
      <div className="controls">
        <button onClick={() => setMinutes(minutes - 5)}>
          −5 min
        </button>
        <button onClick={() => setMinutes(minutes + 5)}>
          +5 min
        </button>
      </div>
    </main>
  );
}`;

const reactCss = `
  :root { color-scheme: light dark; }
  body {
    margin: 0;
    font: 16px/1.5 system-ui, sans-serif;
    background: light-dark(#eeedf5, #201a2d);
    color: light-dark(#312452, #f3eafe);
  }
  .timer {
    text-align: center;
    width: min(100% - 5rem, 27rem);
    margin: 5rem auto 0;
    padding: 2.5rem 0;
    background: light-dark(#fff, #2c233d);
    border: 1px solid light-dark(#d8cce9, #534362);
    border-radius: 20px;
  }
  .timer p { margin: .6rem 1rem; }
  .timer p:first-child { text-transform: uppercase; letter-spacing: .16em; font-size: 12px; }
  h1 { font-size: clamp(3rem, 13vw, 5rem); line-height: 1; margin: .2em 0; }
  .controls { display: flex; gap: .5rem; justify-content: center; padding-top: .7rem; }
  button {
    font: inherit;
    color: #2d2045;
    background: #dac4ff;
    border: 0;
    border-radius: 7px;
    padding: .45em .75em;
    cursor: pointer;
  }`;

const imagePath = (name) => fileURLToPath(new URL(name, images));
const editor = (page) => page.locator(".cm-content:visible");
const output = (page) => page.locator(".console-list");
const button = (page, name) => page.getByRole("button", { name, exact: true });

async function startServer() {
  const server = spawn(
    process.execPath,
    [fileURLToPath(new URL("./serve-built.mjs", import.meta.url))],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(([code]) => { throw new Error(`Built-site server exited with code ${code}.`); }),
  ]);
  server.stdout.resume();
  return server;
}

async function openPlayground(page, path, theme) {
  await page.goto(new URL(path, origin).href);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
  await expect(editor(page)).toBeVisible();
}

async function writeScreenshot(page, scene, theme) {
  await page.evaluate(() => document.fonts.ready);
  const screenshot = await page.screenshot({ animations: "disabled", ...captureOptions });
  const webp = await sharp(screenshot).resize({ width: 1600 }).webp({ quality: 90 }).toBuffer();
  const name = `${scene}-${theme}.webp`;
  if (webp.length > 300_000) throw new Error(`${name} exceeds 300 KB.`);
  await writeFile(imagePath(name), webp);
}

async function prepareHero(page, theme) {
  await openPlayground(page, "/", theme);
  await editor(page).fill(coffeeCode);
  await expect(output(page).getByText("168", { exact: true })).toBeVisible();
  await button(page, "Expand object").click();
  await expect(output(page).getByText("true", { exact: true })).toBeVisible();
  await button(page, "Collapse object").blur();
  await page.mouse.move(1, 1);
}

async function selectBagCount(page) {
  await editor(page).locator(".cm-line").first().click();
  await page.keyboard.press("End");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
  await page.keyboard.press("Shift+ArrowLeft");
}

async function writeGif(page, context) {
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  await prepareHero(page, "dark");

  const width = 960;
  const height = 600;
  const steps = new Map([
    [19, () => selectBagCount(page)],
    [25, () => page.keyboard.insertText("2")],
    [27, () => page.keyboard.insertText("4")],
    [41, async () => {
      await expect(editor(page)).toContainText("const bags = 24;");
      await expect(output(page).getByText("336", { exact: true })).toBeVisible();
    }],
    [56, () => button(page, "Share").hover()],
    [61, () => button(page, "Share").click()],
    [72, () => button(page, "Copy link").hover()],
    [84, () => button(page, "Copy link").click()],
  ]);

  const frames = [];
  for (let index = 0; index < 100; index++) {
    await steps.get(index)?.();
    const screenshot = await page.screenshot(captureOptions);
    frames.push(await sharp(screenshot).resize(width, height).ensureAlpha().raw().toBuffer());
  }

  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toMatch(/^http:\/\/127\.0\.0\.1:4175\/#v=2&code=/);
  await page.goto(clipboard);
  await expect(output(page).getByText("336", { exact: true })).toBeVisible();

  // Use one palette to keep matching pixels stable. Transparent pixels carry over from the preceding frame.
  const palette = quantize(Buffer.concat([frames[0], frames[52], frames[76]]), 255);
  const transparentIndex = palette.length;
  const gif = GIFEncoder();
  const delay = 80;
  let previous;
  for (const frame of frames) {
    const indexed = applyPalette(frame, palette);
    if (!previous) {
      gif.writeFrame(indexed, width, height, { palette: [...palette, [0, 0, 0]], delay, dispose: 1 });
    } else {
      const delta = indexed.map((color, position) => color === previous[position] ? transparentIndex : color);
      gif.writeFrame(delta, width, height, { delay, transparent: true, transparentIndex, dispose: 1 });
    }
    previous = indexed;
  }
  gif.finish();

  const data = gif.bytesView();
  if (data.length > 4_000_000) throw new Error("Hero demo exceeds 4 MB.");
  await writeFile(imagePath("hero-demo-dark.gif"), data);
}

async function captureTheme(browser, theme) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: "reduce" });
  try {
    await context.addInitScript(() => {
      if (window.top !== window) return;
      localStorage.setItem("jspark:editorFontSize", "18");
      sessionStorage.setItem("tryjs:usage-feedback:shown", "true");
    });
    await context.route("https://**/*", (route) => route.abort());
    const page = await context.newPage();

    await prepareHero(page, theme);
    await writeScreenshot(page, "hero", theme);

    await selectBagCount(page);
    await button(page, "Share").click();
    await expect(button(page, "Copy selection link")).toBeVisible();
    await page.mouse.move(1, 1);
    await writeScreenshot(page, "share", theme);
    await page.keyboard.press("Escape");

    await button(page, "Browse examples").click();
    const examples = page.getByRole("dialog", { name: "Examples", exact: true });
    await expect(examples).toBeVisible();
    await button(examples, "All").click();
    await page.mouse.move(1, 1);
    await writeScreenshot(page, "examples", theme);

    await openPlayground(page, "/typescript", theme);
    await editor(page).fill(typeCode);
    await expect(output(page)).toContainText("Type 'string' is not assignable to type 'number'.");
    await page.locator(".cm-lintRange-error").first().hover();
    await expect(page.locator(".cm-tooltip-lint")).toContainText("Type 'string' is not assignable to type 'number'.");
    await writeScreenshot(page, "typescript", theme);

    await openPlayground(page, "/web", theme);
    await editor(page).fill(webHtml);
    await button(page, "CSS").click();
    await editor(page).fill(webCss.trim());
    await button(page, "JS").click();
    await editor(page).fill(webJs);
    await button(page, "HTML").click();
    const web = page.frameLocator('iframe[title="Web preview"]');
    await expect(web.getByRole("heading", { name: "Coastal palette" })).toBeVisible();
    await web.getByRole("button", { name: "Reverse palette" }).click();
    await expect(web.locator(".swatches span").first()).toHaveText("Warm sand");
    await page.mouse.move(1, 1);
    await writeScreenshot(page, "web", theme);

    // Reuse the browser tests' real React runtime through a deterministic local CDN fixture.
    await serveReactRuntime(context);
    await openPlayground(page, "/react", theme);
    await editor(page).fill(reactCode);
    await button(page, "App.css").click();
    await editor(page).fill(reactCss.trim());
    await button(page, "App.jsx").click();
    const react = page.frameLocator('iframe[title="React preview"]');
    await expect(react.getByRole("heading", { name: "25:00" })).toBeVisible();
    await react.getByRole("button", { name: "+5 min" }).click();
    await expect(react.getByRole("heading", { name: "30:00" })).toBeVisible();
    await page.mouse.move(1, 1);
    await writeScreenshot(page, "react", theme);

    if (theme === "dark") {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await writeGif(page, context);
    }
  } finally {
    await context.close();
  }
}

await mkdir(images, { recursive: true });
const server = await startServer();
let browser;
try {
  browser = await chromium.launch();
  for (const theme of ["light", "dark"]) await captureTheme(browser, theme);
  await writeSocialPreview(browser, imagePath("hero-dark.webp"), imagePath("social-preview.png"));
  console.log("Wrote README screenshots, demo and social preview.");
} finally {
  await browser?.close();
  server.kill();
}
