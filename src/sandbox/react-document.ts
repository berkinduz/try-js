import { TraceMap, originalPositionFor } from "@jridgewell/trace-mapping";
import type { UiTheme } from "../data/themes.ts";
import { REACT_VERSION, rewriteImportsWithMapping, type ImportRewrite } from "./module-imports.ts";
import { transpileJsx } from "./transpiler.ts";
import { resolveReactImportsWithMapping } from "./react-loader.ts";
import { beforeRewrites, namedScriptPosition, positionAt, previewSchemeMeta, type PreviewDocument } from "./preview-document.ts";
import { sourceOffset, type SourcePosition } from "./source-location.ts";

const REACT_RUNTIME_TIMEOUT = 8000;

// The isolated frame cannot inherit custom properties from the workspace.
const previewNoticeStyles = `
.tryjs-preview-notice {
  --preview-notice-bg: Canvas;
  --preview-notice-ink: CanvasText;
  --preview-error-ink: light-dark(#ad262d, #ff888e);
  --preview-error-bg: color-mix(in srgb, var(--preview-error-ink) 10%, var(--preview-notice-bg));
  padding: 1rem;
  background: var(--preview-notice-bg);
  color: var(--preview-notice-ink);
  font: 14px/1.5 system-ui, sans-serif;
}
.tryjs-preview-error {
  background: var(--preview-error-bg);
  color: var(--preview-error-ink);
  font-family: monospace;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
`;

export function buildReactDocument(code: string, css: string, generation: number, consoleBootstrap: string): string | Promise<string> {
  const document = prepareReactPreview(code, css, generation, consoleBootstrap);
  return document instanceof Promise ? document.then(({ html }) => html) : document.html;
}

/** Keep user source inside a module, so static imports and default exports retain normal ESM semantics. */
export function prepareReactPreview(code: string, css: string, generation: number, consoleBootstrap: string, scheme: UiTheme = "light"): PreviewDocument | Promise<PreviewDocument> {
  const bootstrap = consoleBootstrap.replace(/__TRYJS_GENERATION__/g, String(generation)).replace(/<\/script/gi, "<\\/script");
  const renderError = (error: unknown, category: "syntax" | "runtime" = "runtime", position?: SourcePosition): PreviewDocument => {
    const message = error instanceof Error ? error.message : String(error);
    const safeMessage = JSON.stringify(message).replace(/</g, "\\u003c");
    return {
      html: `<!doctype html><html><head><meta charset="utf-8">${previewSchemeMeta(scheme)}<style>${previewNoticeStyles}</style><script>${bootstrap}</script></head><body><pre id="error" role="alert" class="tryjs-preview-notice tryjs-preview-error"></pre><script>document.getElementById("error").textContent=${safeMessage};window.__tryjsReportPreviewError(new Error(${safeMessage}), "${category}");</script></body></html>`,
      locate: () => position,
    };
  };
  const compiled = transpileJsx(code);
  if (compiled.error !== null) return renderError(compiled.error, "syntax", compiled.location);

  try {
    const rewritten = rewriteImportsWithMapping(compiled.code, true);
    const resolved = resolveReactImportsWithMapping(rewritten.code);
    const filename = `tryjs-react-${generation}.jsx`;
    const tracer = compiled.sourceMap ? new TraceMap({ ...compiled.sourceMap, version: 3 }) : null;
    const render = (source: { code: string; changes: ImportRewrite[] }): PreviewDocument => ({
      html: renderReactDocument(`${source.code}\n//# sourceURL=${filename}`, css, generation, bootstrap, scheme),
      locate: (error) => namedScriptPosition(error, filename, (position) => {
        if (!tracer) return;
        const offset = sourceOffset(source.code, position);
        const rewrittenOffset = offset === null ? undefined : beforeRewrites(offset, source.changes);
        const compiledOffset = rewrittenOffset === undefined ? undefined : beforeRewrites(rewrittenOffset, rewritten.changes);
        if (compiledOffset === undefined) return;
        const generated = positionAt(compiled.code, compiledOffset);
        const original = originalPositionFor(tracer, { line: generated.line, column: generated.column - 1 });
        if (original.line !== null && original.column !== null) return { line: original.line, column: original.column + 1 };
      }),
    });
    return resolved instanceof Promise ? resolved.then(render).catch(renderError) : render(resolved);
  } catch (error) {
    return renderError(error);
  }
}

function renderReactDocument(code: string, css: string, generation: number, bootstrap: string, scheme: UiTheme): string {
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
  return `<!doctype html><html><head><meta charset="utf-8">${previewSchemeMeta(scheme)}<meta name="viewport" content="width=device-width, initial-scale=1"><style>${previewNoticeStyles}${safeCss}</style><script>${bootstrap}</script><script type="importmap">${imports}</script></head><body><div id="root"><p role="status" class="tryjs-preview-notice">Loading preview…</p></div><script type="module">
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
  window.__tryjsReportPreviewError(error);
  const panel = document.createElement("div");
  panel.className = "tryjs-preview-notice";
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
  window.__tryjsReportPreviewError(error);
  const pre = document.createElement("pre");
  pre.setAttribute("role", "alert");
  pre.className = "tryjs-preview-notice tryjs-preview-error";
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
      render() {
        return this.state.error
          ? React.createElement("pre", { role: "alert", className: "tryjs-preview-notice tryjs-preview-error" }, String(this.state.error.message || this.state.error))
          : this.props.children;
      }
    }
    function ReportReady() {
      React.useEffect(() => { window.__tryjsReportReactSuccess(); }, []);
      return null;
    }
    createRoot(document.getElementById("root"), { onUncaughtError: showError, onCaughtError: error => window.__tryjsReportPreviewError(error) }).render(
      React.createElement(ErrorBoundary, null, React.createElement(Component), React.createElement(ReportReady))
    );
  } catch (error) { showError(error); }
  finally { if (moduleUrl) URL.revokeObjectURL(moduleUrl); }
}
const runtime = await loadReactRuntime().catch(showRuntimeError);
if (runtime) await renderPreview(runtime[0], runtime[1].createRoot);
</script></body></html>`;
}
