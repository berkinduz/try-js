import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const favicon = new URL("../public/favicon.svg", import.meta.url);
const geist = new URL(import.meta.resolve("@fontsource-variable/geist/files/geist-latin-wght-normal.woff2"));

export async function writeSocialPreview(browser, heroPath, outputPath) {
  const [logo, hero, font] = await Promise.all([
    readFile(favicon, "base64"),
    readFile(heroPath, "base64"),
    readFile(geist, "base64"),
  ]);

  const context = await browser.newContext({
    viewport: { width: 1280, height: 640 },
    deviceScaleFactor: 1,
    colorScheme: "dark",
  });
  try {
    const page = await context.newPage();
    await page.setContent(`
      <!doctype html>
      <html lang="en">
      <meta charset="utf-8">
      <title>TryJS social preview</title>
      <style>
        @font-face {
          font-family: Geist;
          src: url(data:font/woff2;base64,${font}) format("woff2");
          font-weight: 100 900;
        }
        * { box-sizing: border-box; }
        body {
          margin: 0;
          height: 100vh;
          overflow: hidden;
          padding: 36px 64px;
          background: radial-gradient(ellipse at top right, #302a17, #181816 63%);
          color: #f5f3ec;
          font-family: Geist, sans-serif;
        }
        .brand {
          display: flex;
          align-items: center;
          gap: 12px;
          font-size: 28px;
          font-weight: 750;
          letter-spacing: -.04em;
        }
        h1 {
          margin: 18px 0 23px;
          font-size: 54px;
          font-weight: 650;
          line-height: 1.07;
          letter-spacing: -.045em;
        }
        h1 span { color: #f2d445; }
        .workspace {
          height: 392px;
          overflow: hidden;
          border: 1px solid #595447;
          border-radius: 12px;
          background: #20201e;
          box-shadow: 0 14px 36px #0006;
        }
        .workspace img {
          display: block;
          width: 100%;
        }
      </style>
      <div class="brand">
        <img src="data:image/svg+xml;base64,${logo}" width="40" height="40" alt="">
        TryJS
      </div>
      <h1>Run JavaScript, TypeScript,<br>HTML/CSS and React <span>in your browser</span></h1>
      <div class="workspace">
        <img src="data:image/webp;base64,${hero}" alt="The TryJS JavaScript editor and console">
      </div>
      </html>
    `);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(Array.from(document.images, (image) => image.decode()));
    });
    await page.screenshot({
      path: outputPath instanceof URL ? fileURLToPath(outputPath) : outputPath,
      type: "png",
    });
  } finally {
    await context.close();
  }
}
