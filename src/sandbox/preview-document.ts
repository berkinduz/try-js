import type { UiTheme } from "../data/themes.ts";
import type { ExecutionError } from "./execution-source.ts";
import type { SourcePosition } from "./source-location.ts";

export interface PreviewDocument {
  html: string;
  locate(error: ExecutionError, category: "syntax" | "runtime"): SourcePosition | undefined | Promise<SourcePosition | undefined>;
}

export const PREVIEW_SCHEME_MESSAGE = "tryjs-preview-color-scheme";

export function previewSchemeMeta(scheme: UiTheme): string {
  return `<meta name="color-scheme" content="${scheme}" data-tryjs-preview-scheme>`;
}

export function positionAt(code: string, offset: number): SourcePosition {
  const before = code.slice(0, offset);
  return { line: before.split("\n").length, column: offset - before.lastIndexOf("\n") };
}

export function beforeRewrites(offset: number, changes: readonly { from: number; to: number; replacement: string }[]): number | undefined {
  let delta = 0;
  for (const change of changes) {
    const from = change.from + delta;
    if (offset < from) break;
    if (offset < from + change.replacement.length) return;
    delta += change.replacement.length - (change.to - change.from);
  }
  return offset - delta;
}

export function namedScriptPosition(error: ExecutionError, filename: string, map: (position: SourcePosition) => SourcePosition | undefined): SourcePosition | undefined {
  const pattern = new RegExp(`(?:^|[\\s(@])${filename.replace(/\./g, "\\.")}:(\\d+):(\\d+)(?=[\\s)]|$)`, "g");
  for (const frame of (error.stack ?? "").split("\n")) {
    if (!/^\s*at\s|@/.test(frame)) continue;
    for (const match of frame.matchAll(pattern)) {
      const position = map({ line: Number(match[1]), column: Number(match[2]) });
      if (position) return position;
    }
  }
  if (error.filename === filename && error.lineno && error.colno) {
    return map({ line: error.lineno, column: error.colno });
  }
}
