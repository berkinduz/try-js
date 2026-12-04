import { getRouteSeo } from "../../data/route-seo";
import { reloadEditor } from "../../utils/reload-editor";
import { playgroundSurfaceForPath } from "../../utils/playground";

export function PlaygroundLoadFailure({ hidden = false }: { hidden?: boolean }) {
  return <section id="startup-error" class="startup__error" role="alert" hidden={hidden}>
    <h2>The editor could not load</h2>
    <p>Check your connection and reload the page to try again.</p>
    <button id="startup-reload" type="button" onClick={hidden ? undefined : (event) => void reloadEditor(event.currentTarget)}>
      Reload editor
    </button>
  </section>;
}

/** Initial editor geometry; no user code or temporary marketing screen. */
export function PlaygroundLoading({ path, failed = false, preview = path === "/web" || path === "/react" }: {
  path: string;
  failed?: boolean;
  preview?: boolean;
}) {
  const seo = getRouteSeo(path);
  const embed = path === "/embed";
  const filename = path === "/react" ? "App.jsx" : path === "/web" ? "index.html" : null;
  return (
    <main
      class="startup"
      data-startup-embed={embed ? "true" : undefined}
      aria-label={seo.heading}
      aria-busy={!failed}
    >
      <h1 class="sr-only">{seo.heading}</h1>
      <p id="startup-status" class="sr-only" role="status" hidden={failed}>
        Loading editor…
      </p>
      <div id="startup-skeleton" class="startup__skeleton" aria-hidden="true" hidden={failed}>
        {!embed && (
          <header class="startup__toolbar">
            <div class="startup__modes">
              <strong class="tryjs-brand">TryJS<span class="tryjs-brand__dot" data-mode={playgroundSurfaceForPath(path)} aria-hidden="true" /></strong>
              <span class="startup__mode" data-active={path === "/"}>
                <span class="startup__long-label">JavaScript</span><span class="startup__short-label">JS</span>
              </span>
              <span class="startup__mode" data-active={path === "/typescript"}>
                <span class="startup__long-label">TypeScript</span><span class="startup__short-label">TS</span>
              </span>
              <span class="startup__mode" data-active={path === "/web"}>Web</span>
              <span class="startup__mode" data-active={path === "/react"}>React</span>
            </div>
            <div class="startup__tools">
              <i />
              <i />
              <i />
            </div>
          </header>
        )}
        {!embed && (
          <div class="startup__mobile-tabs">
            <span>Editor</span>
            <span>{preview ? "Preview" : "Console"}</span>
          </div>
        )}
        <div class="startup__panes">
          <section class="startup__editor">
            <div class="startup__pane-head">
              {filename && <span>{filename}</span>}
              <i />
            </div>
            <div class="startup__lines">
              {[48, 32, 62, 42, 55].map((width, index) => (
                <div
                  key={index}
                  class="startup__line"
                  style={{ width: `${width}%` }}
                />
              ))}
            </div>
          </section>
          <section class="startup__output">
            <div class="startup__pane-head">
              <span>{preview ? "Preview" : "Console"}</span>
            </div>
          </section>
        </div>
        <footer class="startup__footer">
          <i />
          <i />
          <i />
        </footer>
      </div>
      <PlaygroundLoadFailure hidden={!failed} />
      <noscript>
        <style>{"#startup-skeleton, #startup-status { display: none; }"}</style>
        <section class="startup__noscript">
          <h2>Enable JavaScript to use the playground</h2>
          <p>{seo.description}</p>
          <p>
            JavaScript is required to edit and run code. You can still read
            about TryJS or browse the examples.
          </p>
          <nav aria-label="TryJS pages">
            <a href="/">JavaScript</a>
            <a href="/typescript">TypeScript</a>
            <a href="/web">Web</a>
            <a href="/react">React</a>
            <a href="/features">Features</a>
            <a href="/snippets">Examples</a>
          </nav>
        </section>
      </noscript>
    </main>
  );
}
