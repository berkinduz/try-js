import { signal } from "@preact/signals";
import { useCallback } from "preact/hooks";
import { buildPreviewConsoleBootstrap } from "../../sandbox/preview-console-bootstrap";
import { buildWebDocument } from "../../sandbox/web-document";
import { webCss, webHtml, webJs } from "../../state/editor";
import { PreviewPane, type PreviewConsoleEntry } from "../PreviewPane/PreviewPane";

export const webConsoleOutput = signal<PreviewConsoleEntry[]>([]);
const webConsoleOpen = signal(false);
const consoleBootstrap = buildPreviewConsoleBootstrap("web");

export function WebPreview() {
  const html = webHtml.value;
  const css = webCss.value;
  const code = webJs.value;
  const buildDocument = useCallback(
    (generation: number) => buildWebDocument(html, css, code, generation, consoleBootstrap),
    [html, css, code],
  );

  return <PreviewPane surface="web" empty={!(html.trim() || css.trim() || code.trim())} output={webConsoleOutput} consoleOpen={webConsoleOpen} buildDocument={buildDocument} />;
}
