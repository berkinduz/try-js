import { StateEffect, StateField } from "@codemirror/state";
import { forceLinting, lintGutter, linter, type Diagnostic } from "@codemirror/lint";
import type { EditorView } from "@codemirror/view";
import { isCurrentLocation, sourceOffset, type SourceSnapshot } from "../../sandbox/source-location";
import type { OutputEntry } from "../../state/console";

const setRunDiagnostics = StateEffect.define<Diagnostic[]>();
const runDiagnostics = StateField.define<Diagnostic[]>({
  create: () => [],
  update(diagnostics, transaction) {
    return transaction.effects.find((effect) => effect.is(setRunDiagnostics))?.value ??
      (transaction.docChanged ? [] : diagnostics);
  },
});

export const diagnosticExtensions = [
  runDiagnostics,
  lintGutter(),
  linter((view) => view.state.field(runDiagnostics), {
    needsRefresh: (update) => update.startState.field(runDiagnostics) !== update.state.field(runDiagnostics),
  }),
];

export function updateEditorDiagnostics(view: EditorView, entries: readonly OutputEntry[], source: SourceSnapshot) {
  const code = view.state.doc.toString();
  const diagnostics: Diagnostic[] = [];
  if (code === source.code.replace(/\r\n?/g, "\n")) {
    for (const entry of entries) {
      if (entry.kind !== "error" || entry.previous || !entry.location || !isCurrentLocation(entry.location, source)) continue;
      const offset = sourceOffset(code, entry.location);
      if (offset === null) continue;
      const line = view.state.doc.lineAt(offset);
      const word = view.state.wordAt(offset);
      const from = word?.from ?? (offset === line.to && offset > line.from ? offset - 1 : offset);
      const to = word?.to ?? Math.min(from + 1, line.to);
      diagnostics.push({ from, to, severity: entry.severity ?? "error", message: entry.message });
    }
  }
  const previous = view.state.field(runDiagnostics, false);
  if (!previous || (!previous.length && !diagnostics.length)) return;
  view.dispatch({ effects: setRunDiagnostics.of(diagnostics) });
  forceLinting(view);
}
