import { fileURLToPath } from "node:url";
import type { BrowserContext } from "@playwright/test";
import { build } from "vite";

const react = "https://esm.sh/react@19.3.1";
const reactDomClient = "https://esm.sh/react-dom@19.3.1/client?external=react";
const jsxRuntime = `${react}/jsx-runtime`;

export async function serveReactRuntime(context: BrowserContext) {
  // Keep the real React renderer and one shared runtime instance. Only the CDN transport is replaced.
  const result = await build({
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: {
      write: false,
      lib: {
        entry: fileURLToPath(new URL("./fixtures/react-runtime-entry.ts", import.meta.url)),
        formats: ["es"],
      },
    },
  });
  const bundle = Array.isArray(result) && result[0].output[0];
  if (!bundle || bundle.type !== "chunk") throw new Error("Could not build the React smoke fixture.");

  const scripts = new Map([
    [react, bundle.code],
    [reactDomClient, `export { createRoot } from "${react}";`],
    [jsxRuntime, `export { Fragment, jsx, jsxs } from "${react}";`],
  ]);
  await context.route((url) => scripts.has(url.href), (route) => route.fulfill({
    contentType: "text/javascript",
    headers: { "access-control-allow-origin": "*" },
    body: scripts.get(route.request().url()),
  }));
}
