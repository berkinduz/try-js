import { signal } from "@preact/signals";
import { useCallback } from "preact/hooks";
import { buildPreviewConsoleBootstrap } from "../../sandbox/preview-console-bootstrap";
import { buildReactDocument } from "../../sandbox/react-document";
import { reactCode, reactCss } from "../../state/editor";
import { PreviewPane, type PreviewConsoleEntry } from "../PreviewPane/PreviewPane";

export const reactConsoleOutput = signal<PreviewConsoleEntry[]>([]);
const reactConsoleOpen = signal(false);
const consoleBootstrap = buildPreviewConsoleBootstrap("react");

export function ReactPreview() {
  const code = reactCode.value;
  const css = reactCss.value;
  const buildDocument = useCallback(
    (generation: number) => buildReactDocument(code, css, generation, consoleBootstrap),
    [code, css],
  );

  return <PreviewPane surface="react" empty={!code.trim()} output={reactConsoleOutput} consoleOpen={reactConsoleOpen} buildDocument={buildDocument} />;
}
