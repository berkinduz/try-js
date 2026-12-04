import { signal } from "@preact/signals";
import { useCallback } from "preact/hooks";
import type { UiTheme } from "../../data/themes";
import { buildPreviewConsoleBootstrap } from "../../sandbox/preview-console-bootstrap";
import { prepareWebPreview } from "../../sandbox/web-document";
import type { SourceLocation } from "../../sandbox/source-location";
import { setWebActiveTab, webCss, webHtml } from "../../state/editor";
import { previewConsoles, previewNavigation, previewSources } from "../../state/preview-console";
import { PreviewPane } from "../PreviewPane/PreviewPane";

export const webConsoleOutput = previewConsoles.web;
const webConsoleOpen = signal(false);
const consoleBootstrap = buildPreviewConsoleBootstrap("web");

function navigate(location: SourceLocation) {
  setWebActiveTab("js");
  previewNavigation.web.value = { ...location };
}

export function WebPreview() {
  const html = webHtml.value;
  const css = webCss.value;
  const source = previewSources.web.value;
  const buildDocument = useCallback(
    (generation: number, scheme: UiTheme) => prepareWebPreview(html, css, source.code, generation, consoleBootstrap, scheme),
    [html, css, source],
  );

  return <PreviewPane surface="web" empty={!(html.trim() || css.trim() || source.code.trim())} output={webConsoleOutput}
    consoleOpen={webConsoleOpen} source={source} onNavigate={navigate} buildDocument={buildDocument} />;
}
