import { access, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import vercel from "../vercel.json" with { type: "json" };

const host = "127.0.0.1";
const port = 4175;
const origin = `http://${host}:${port}`;
const dist = fileURLToPath(new URL("../dist", import.meta.url));
const notFound = resolve(dist, "404.html");
const headers = new Map(vercel.headers.map(({ source, headers }) => [source, headers]));
const mediaTypes = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "text/xml; charset=utf-8",
};

await Promise.all([access(resolve(dist, "index.html")), access(notFound)]).catch(() => {
  throw new Error("Run npm run build before serving dist.");
});

// Match the clean URLs and frame policy that the smoke tests use in production.
createServer(async (request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }

  try {
    const url = new URL(request.url, origin);
    const canonical = url.pathname.replace(/\/+$/, "").replace(/\/index\.html$/, "") || "/";
    const cleanPath = canonical === "/404.html" ? "/404" : canonical;
    const redirect = vercel.redirects.find(({ source, has }) => {
      if (has) return false;
      if (source.endsWith("/:slug*")) return cleanPath.startsWith(source.slice(0, -":slug*".length));
      return source === cleanPath;
    });
    if (redirect) {
      const location = new URL(redirect.destination, origin);
      location.search = url.search;
      response.writeHead(redirect.permanent ? 308 : 307, { Location: location.href }).end();
      return;
    }
    if (cleanPath !== url.pathname) {
      const location = new URL(origin);
      location.pathname = cleanPath;
      location.search = url.search;
      response.writeHead(308, { Location: location.href }).end();
      return;
    }

    const pathname = decodeURIComponent(cleanPath);
    const target = resolve(dist, `.${pathname}`);
    let file = extname(pathname) ? target : resolve(target, "index.html");
    let body;
    if (pathname !== "/404" && file.startsWith(`${dist}${sep}`)) {
      body = await readFile(file).catch((error) => {
        if (error.code !== "ENOENT" && error.code !== "ENOTDIR" && error.code !== "EISDIR") throw error;
      });
    }
    const status = body ? 200 : 404;
    if (!body) {
      file = notFound;
      body = await readFile(file);
    }

    const rules = pathname === "/embed" ? ["/embed"] : ["/((?!embed$).*)"];
    if (pathname.startsWith("/assets/")) rules.push("/assets/(.*)");
    if (status === 404) rules.push("/404");
    for (const rule of rules) {
      for (const { key, value } of headers.get(rule) ?? []) response.setHeader(key, value);
    }
    response.setHeader("Content-Type", mediaTypes[extname(file)] ?? "application/octet-stream");
    response.setHeader("Content-Length", body.length);
    response.writeHead(status).end(request.method === "GET" ? body : undefined);
  } catch (error) {
    if (error instanceof URIError) {
      response.writeHead(400).end();
      return;
    }
    console.error(error);
    response.writeHead(500).end();
  }
}).listen(port, host, () => console.log(`Serving dist at ${origin}`));
