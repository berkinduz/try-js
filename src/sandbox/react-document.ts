import { REACT_VERSION, rewriteImports } from "./module-imports.ts";
import { transpileJsx } from "./transpiler.ts";
import { resolveReactImports } from "./react-loader.ts";

const REACT_RUNTIME_TIMEOUT = 8000;

// Preview messages live inside a sandbox and need their own palette.
const previewNotice = "font:14px/1.5 system-ui;color:#514e45;background:#fcfaf3;padding:1rem";
const previewError = "font:14px/1.5 monospace;color:#8c2922;background:#ffebe9;padding:1rem;white-space:pre-wrap;overflow-wrap:anywhere";

/** Keep user source inside a module, so static imports and default exports retain normal ESM semantics. */
export function buildReactDocument(code: string, css: string, generation: number, consoleBootstrap: string): string | Promise<string> {
  const bootstrap = consoleBootstrap.replace(/__TRYJS_GENERATION__/g, String(generation)).replace(/<\/script/gi, "<\\/script");
  const renderError = (error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    const safeMessage = JSON.stringify(message).replace(/</g, "\\u003c");
    return `<!doctype html><html><head><meta charset="utf-8"><script>${bootstrap}</script></head><body><pre id="error" role="alert" style="${previewError}"></pre><script>document.getElementById("error").textContent=${safeMessage};console.error(${safeMessage});</script></body></html>`;
  };
  let moduleCode: string | Promise<string>;
  try {
    const result = transpileJsx(code);
    if (result.error !== null) throw new Error(result.error);
    moduleCode = resolveReactImports(rewriteImports(result.code, true));
  } catch (error) {
    return renderError(error);
  }
  const render = (source: string) => renderReactDocument(source, css, generation, bootstrap);
  return typeof moduleCode === "string" ? render(moduleCode) : moduleCode.then(render).catch(renderError);
}

function renderReactDocument(code: string, css: string, generation: number, bootstrap: string): string {
  const source = JSON.stringify(code).replace(/</g, "\\u003c");
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  const react = `https://esm.sh/react@${REACT_VERSION}`;
  const reactDom = `https://esm.sh/react-dom@${REACT_VERSION}`;
  const imports = JSON.stringify({ imports: {
    react,
    "react/": `${react}/`,
    "react-dom": `${reactDom}?external=react`,
    "react-dom/client": `${reactDom}/client?external=react`,
    "react-dom/": `${reactDom}/`,
  } });
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${safeCss}</style><script>${bootstrap}</script><script type="importmap">${imports}</script></head><body><div id="root"><p role="status" style="${previewNotice}">Loading preview…</p></div><script type="module">
async function loadReactRuntime() {
  let timeout;
  try {
    return await Promise.race([
      Promise.all([import("react"), import("react-dom/client")]),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(new Error("React runtime load timed out.")), ${REACT_RUNTIME_TIMEOUT});
      })
    ]);
  } finally {
    clearTimeout(timeout);
  }
}
function showRuntimeError(error) {
  console.error(error && error.message || String(error));
  const panel = document.createElement("div");
  panel.style.cssText = "${previewNotice}";
  const message = document.createElement("p");
  message.setAttribute("role", "alert");
  message.textContent = "Could not load React. Check your connection and retry the preview.";
  const retry = document.createElement("button");
  retry.type = "button";
  retry.textContent = "Retry preview";
  retry.addEventListener("click", () => {
    parent.postMessage({ source: "tryjs-react", generation: ${generation}, type: "preview-retry" }, "*");
  }, { once: true });
  panel.append(message, retry);
  document.getElementById("root").replaceChildren(panel);
}
function showError(error) {
  console.error(error && error.message || String(error));
  const pre = document.createElement("pre");
  pre.setAttribute("role", "alert");
  pre.style.cssText = "${previewError}";
  const message = error && error.message || String(error);
  pre.textContent = /Failed to fetch dynamically imported module/.test(message)
    ? "Could not load a module. Check the package name, version, or connection, then edit or reload to retry."
    : message;
  document.getElementById("root").replaceChildren(pre);
}
async function renderPreview(React, createRoot) {
  let moduleUrl;
  try {
    moduleUrl = URL.createObjectURL(new Blob([${source}], { type: "text/javascript" }));
    const { default: Component } = await import(moduleUrl);
    if (!Component) throw new Error("Export a React component as the default export.");
    class ErrorBoundary extends React.Component {
      state = { error: null };
      static getDerivedStateFromError(error) { return { error }; }
      componentDidCatch(error) { console.error(error && error.message || String(error)); }
      render() {
        return this.state.error
          ? React.createElement("pre", { role: "alert", style: { color: "#8c2922", background: "#ffebe9", padding: "1rem", whiteSpace: "pre-wrap", overflowWrap: "anywhere" } }, String(this.state.error.message || this.state.error))
          : this.props.children;
      }
    }
    function ReportReady() {
      React.useEffect(() => { window.__tryjsReportReactSuccess(); }, []);
      return null;
    }
    createRoot(document.getElementById("root"), { onUncaughtError: showError }).render(
      React.createElement(ErrorBoundary, null, React.createElement(Component), React.createElement(ReportReady))
    );
  } catch (error) { showError(error); }
  finally { if (moduleUrl) URL.revokeObjectURL(moduleUrl); }
}
const runtime = await loadReactRuntime().catch(showRuntimeError);
if (runtime) await renderPreview(runtime[0], runtime[1].createRoot);
</script></body></html>`;
}
