import assert from "node:assert/strict";
import { mkdir, readdir, readFile, stat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { marked } from "marked";
import sharp from "sharp";
import { SITE_URL } from "../src/data/route-seo.ts";
import { decodeFromHash } from "../src/utils/share.ts";

const root = resolve(fileURLToPath(new URL("../", import.meta.url)));
const reportOrigin = "http://readme.local";
const siteHostname = new URL(SITE_URL).hostname;
const render = process.argv.includes("--render");
const checkExternal = process.argv.includes("--external");
const screenshots = join(root, "reports", "readme");
const contentWidth = 880;
const shareWidth = 480;
const fullScreenshotHeight = Math.round(1600 * 640 / 1120);
const workspaceScenes = new Set(["javascript", "typescript", "web", "react"]);
const localImageTypes = new Map([
  ["svg", "image/svg+xml"],
  ["gif", "image/gif"],
  ["webp", "image/webp"],
  ["jpeg", "image/jpeg"],
  ["jpg", "image/jpeg"],
  ["png", "image/png"],
]);

const [readme, githubCss, sitemap] = await Promise.all([
  readFile(join(root, "README.md"), "utf8"),
  readFile(new URL(import.meta.resolve("github-markdown-css")), "utf8"),
  readFile(join(root, "dist", "sitemap.xml"), "utf8").catch((error) => {
    throw new Error("Run npm run build to generate dist/sitemap.xml before checking README links.", { cause: error });
  }),
]);
const sitemapUrls = new Set(Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), (match) => match[1]));
const markup = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>TryJS README</title>
  <style>
    ${githubCss}
    body { margin: 0; padding: 32px; min-height: 100vh; box-sizing: border-box; }
    body, article { background-color: #fff; }
    @media (prefers-color-scheme: dark) { body, article { background-color: #0d1117; } }
    article.markdown-body {
      box-sizing: border-box;
      max-width: ${contentWidth + 66}px;
      margin: 0 auto;
      padding: 32px;
      border: 1px solid var(--borderColor-default);
      border-radius: 6px;
    }
  </style>
</head>
<body><article class="markdown-body">${marked.parse(readme, { gfm: true })}</article></body>
</html>`;

function repositoryPath(pathname) {
  const file = resolve(root, `.${decodeURIComponent(pathname)}`);
  assert.ok(file === root || file.startsWith(root + sep), `Path escapes repository: ${pathname}`);
  return file;
}

async function openReport(browser, colorScheme) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, colorScheme });
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== reportOrigin) return route.abort();
    if (url.pathname === "/") {
      return route.fulfill({ body: markup, contentType: "text/html; charset=utf-8" });
    }
    const extension = url.pathname.split(".").at(-1).toLowerCase();
    const contentType = localImageTypes.get(extension);
    const path = repositoryPath(url.pathname);
    if (contentType && (await stat(path).catch(() => null))?.isFile()) {
      return route.fulfill({ path, contentType });
    }
    return route.fulfill({ status: 404 });
  });
  await page.goto(reportOrigin, { waitUntil: "load" });
  return page;
}

async function findReferences(page) {
  return page.locator(".markdown-body").evaluate((article) => {
    const ids = new Set(Array.from(article.querySelectorAll("[id]"), (element) => element.id));
    for (const heading of article.querySelectorAll("h1,h2,h3,h4,h5,h6")) {
      if (heading.id) continue;
      const base = heading.textContent.trim().toLowerCase().replace(/[^\p{L}\p{N}_ -]/gu, "").replaceAll(" ", "-");
      let id = base;
      for (let suffix = 1; ids.has(id); suffix++) id = `${base}-${suffix}`;
      ids.add(id);
      heading.id = id;
    }

    const links = Array.from(article.querySelectorAll("a[href]"), (element) => element.getAttribute("href"));
    const images = Array.from(article.querySelectorAll("img[src]"), (element) => element.getAttribute("src"));
    for (const element of article.querySelectorAll("picture source[srcset], img[srcset]")) {
      images.push(...element.getAttribute("srcset").split(",").map((value) => value.trim().split(/\s+/)[0]));
    }

    const embedLinks = [];
    for (const code of article.querySelectorAll("pre > code.language-html")) {
      const example = new DOMParser().parseFromString(code.textContent, "text/html");
      for (const element of example.querySelectorAll("iframe[src], a[href]")) {
        embedLinks.push(element.getAttribute(element.tagName === "IFRAME" ? "src" : "href"));
      }
    }
    return { ids: [...ids], links, images, embedLinks };
  });
}

async function verifyReferences(browser, { ids, links, images, embedLinks }) {
  const external = new Set();
  const errors = [];

  async function verify(reference, isEmbedExample) {
    assert.ok(reference, "Empty link or image URL");
    const url = new URL(reference, reportOrigin);
    if (reference.startsWith("#")) {
      assert.ok(ids.includes(decodeURIComponent(url.hash.slice(1))), `No heading for ${reference}`);
    } else if (url.origin === reportOrigin) {
      const file = await stat(repositoryPath(url.pathname)).catch(() => null);
      assert.ok(file, `Missing repository path: ${reference}`);
    } else if (url.hostname === siteHostname) {
      if (isEmbedExample && url.pathname === "/embed") {
        // The runnable iframe route deliberately has no sitemap entry.
        const page = await readFile(join(root, "dist", "embed", "index.html"), "utf8");
        assert.match(page, /<meta name="robots" content="noindex\b/, "Expected a built, non-indexable embed page");
        assert.ok(decodeFromHash(url.hash), `Invalid embed payload: ${reference}`);
      } else {
        assert.ok(sitemapUrls.has(url.origin + url.pathname), `Missing TryJS sitemap URL: ${reference}`);
        if (url.hash.startsWith("#v=")) {
          assert.ok(decodeFromHash(url.hash), `Invalid playground payload: ${reference}`);
        }
      }
    } else {
      assert.equal(url.protocol, "https:", `Expected an HTTPS link: ${reference}`);
      external.add(url.href);
    }
  }

  const references = [...new Set([...links, ...images])];
  const examples = [...new Set(embedLinks)];
  for (const [urls, isEmbedExample] of [[references, false], [examples, true]]) {
    for (const url of urls) await verify(url, isEmbedExample).catch((error) => errors.push(error.message));
  }
  assert.ok(!errors.length, errors.join("\n"));

  if (checkExternal) {
    await Promise.all(Array.from(external, async (url) => {
      const page = await browser.newPage({ javaScriptEnabled: false });
      try {
        const response = await page.goto(url, { waitUntil: "commit", timeout: 15_000 });
        assert.ok(response?.ok(), `External URL returned ${response?.status()}: ${url}`);
      } finally {
        await page.close();
      }
    }));
  }
  console.log(`Verified ${references.length - external.size} README URLs and ${examples.length} embed example URLs.`);
  if (external.size) {
    console.log(`${external.size} external URLs ${checkExternal ? "responded successfully" : "can be checked with --external"}.`);
  }
}

async function verifyImageBudget() {
  const directory = join(root, "docs", "images");
  const files = await readdir(directory, { withFileTypes: true, recursive: true });
  let total = 0;
  for (const file of files.filter((entry) => entry.isFile())) {
    const path = join(file.parentPath, file.name);
    const { size } = await stat(path);
    total += size;
    if (/\.(?:jpe?g|webp)$/i.test(file.name)) {
      assert.ok(size <= 300_000, `${file.name} exceeds 300 KB`);
      const { width, height } = await sharp(path).metadata();
      const scene = file.name.replace(/-(?:dark|light)\.[^.]+$/, "");
      assert.equal(width, scene === "share" ? shareWidth : 1600, `${file.name} image width`);
      if (scene === "hero") {
        assert.equal(height, fullScreenshotHeight, `${file.name} image height`);
      }
      if (scene === "share" || workspaceScenes.has(scene)) {
        assert.ok(height < fullScreenshotHeight, `${file.name} must be cropped`);
      }
    }
    if (/\.gif$/i.test(file.name)) {
      assert.ok(size <= 4_000_000, `${file.name} exceeds 4 MB`);
      const { width, pageHeight, pages, delay } = await sharp(path, { animated: true }).metadata();
      const duration = (delay ?? []).reduce((sum, milliseconds) => sum + milliseconds, 0) / 1000;
      const fps = pages / duration;
      assert.equal(width, 960, `${file.name} must be 960 px wide`);
      assert.equal(pageHeight, Math.round(960 * 640 / 1120), `${file.name} frame height`);
      assert.ok(duration >= 6 && duration <= 10, `${file.name} must be 6–10 seconds long`);
      assert.ok(fps >= 12, `${file.name} must be at least 12 fps`);
      console.log(`Verified ${file.name} (${size} bytes, ${duration.toFixed(2)} s, ${fps.toFixed(2)} fps).`);
    }
  }
  const { width, height, format } = await sharp(join(directory, "social-preview.png")).metadata();
  assert.equal(format, "png", "social-preview.png must be a PNG");
  assert.ok(width === 1280 && height === 640, "social-preview.png must be 1280×640");
  assert.ok(total <= 6_000_000, `docs/images exceeds 6 MB (${total} bytes)`);
  console.log(`Verified docs/images budget (${total} bytes).`);
}

async function captureReport(page, colorScheme) {
  const images = await page.locator("img").evaluateAll((elements) => Promise.all(elements.map(async (image) => ({
    decoded: await image.decode().then(() => true, () => false),
    isPicture: Boolean(image.closest("picture")),
    name: new URL(image.currentSrc || image.src).pathname.split("/").at(-1),
    width: image.getBoundingClientRect().width,
  }))));
  for (const { decoded, isPicture, name, width } of images) {
    assert.ok(decoded, `Broken image: ${name}`);
    if (!isPicture) continue;
    assert.match(name, new RegExp(`-${colorScheme}\\.[a-z]+$`, "i"), "Picture theme");
    assert.equal(width, name.startsWith("share-") ? shareWidth : contentWidth, `${name} display width`);
  }
  const path = join(screenshots, `readme-${colorScheme}.png`);
  await page.screenshot({ path, fullPage: true, animations: "disabled" });
  console.log(`Wrote reports/readme/readme-${colorScheme}.png.`);
}

const browser = await chromium.launch();
try {
  const light = await openReport(browser, "light");
  await verifyReferences(browser, await findReferences(light));
  await verifyImageBudget();
  if (render) {
    await mkdir(screenshots, { recursive: true });
    const dark = await openReport(browser, "dark");
    await Promise.all([captureReport(light, "light"), captureReport(dark, "dark")]);
  }
} finally {
  await browser.close();
}
