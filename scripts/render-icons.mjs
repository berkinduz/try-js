// Renders the TryJS app icons in public/ from one design: "JS" in Geist with the brand dot.
// Run with `node scripts/render-icons.mjs` after changing the design.
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const font = await readFile(new URL(import.meta.resolve("@fontsource-variable/geist/files/geist-latin-wght-normal.woff2")), "base64");
const publicDir = new URL("../public/", import.meta.url);

// iOS masks apple-touch-icon itself, so it gets square corners; the others are rounded.
const icons = [
  { file: "icon-512.png", size: 512, rounded: true },
  { file: "icon-192.png", size: 192, rounded: true },
  { file: "favicon-32.png", size: 32, rounded: true },
  { file: "apple-touch-icon.png", size: 180, rounded: false },
];

function iconHtml(rounded) {
  return `<!doctype html><html><head><style>
    @font-face { font-family: Geist; src: url(data:font/woff2;base64,${font}) format("woff2"); font-weight: 100 900; }
    html, body { margin: 0; background: transparent; }
    .icon { width: 512px; height: 512px; border-radius: ${rounded ? 112 : 0}px; background: #111;
      display: flex; align-items: center; justify-content: center; gap: 16px; }
    .letters { font: 700 232px/1 Geist; letter-spacing: -10px; color: #f4f4f4; }
    .dot { width: 52px; height: 52px; border-radius: 50%; background: #f0d000; margin-top: 118px; }
  </style></head><body><div class="icon"><span class="letters">JS</span><span class="dot"></span></div></body></html>`;
}

const browser = await chromium.launch();
try {
  for (const { file, size, rounded } of icons) {
    const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: size / 512 });
    await page.setContent(iconHtml(rounded));
    await page.evaluate(() => document.fonts.ready);
    if (!(await page.evaluate(() => document.fonts.check("700 40px Geist")))) throw new Error("Geist did not load");
    await page.screenshot({ path: fileURLToPath(new URL(file, publicDir)), omitBackground: rounded, clip: { x: 0, y: 0, width: 512, height: 512 } });
    await page.close();
    console.log(`✓ public/${file} (${size}×${size})`);
  }
} finally {
  await browser.close();
}
