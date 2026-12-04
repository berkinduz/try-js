import { signal } from "@preact/signals";
import { useCallback } from "preact/hooks";
import type { UiTheme } from "../../data/themes";
import { buildPreviewConsoleBootstrap } from "../../sandbox/preview-console-bootstrap";
import type { SourceLocation } from "../../sandbox/source-location";
import { reactActiveTab, reactCss } from "../../state/editor";
import { previewConsoles, previewNavigation, previewSources } from "../../state/preview-console";
import { PreviewPane } from "../PreviewPane/PreviewPane";

export const reactConsoleOutput = previewConsoles.react;
const reactConsoleOpen = signal(false);
const consoleBootstrap = buildPreviewConsoleBootstrap("react");

function navigate(location: SourceLocation) {
  reactActiveTab.value = "jsx";
  previewNavigation.react.value = { ...location };
}

export function ReactPreview() {
  const source = previewSources.react.value;
  const css = reactCss.value;
  const buildDocument = useCallback(
    async (generation: number, scheme: UiTheme) => {
      const { prepareReactPreview } = await import("../../sandbox/react-document");
      return prepareReactPreview(source.code, css, generation, consoleBootstrap, scheme);
    },
    [source, css],
  );

  return <PreviewPane surface="react" empty={!source.code.trim()} output={reactConsoleOutput} consoleOpen={reactConsoleOpen}
    source={source} onNavigate={navigate} buildDocument={buildDocument} />;
}
