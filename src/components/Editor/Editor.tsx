import { useState, useRef, useEffect, useLayoutEffect } from "preact/hooks";
import { EditorView } from "@codemirror/view";
import { EditorState, Transaction } from "@codemirror/state";
import {
  createExtensions,
  languageCompartment,
  themeCompartment,
  getLanguageExtension,
  getThemeExtension,
} from "./extensions";
import {
  code,
  language,
  theme,
  syntaxTheme,
  setCode,
  takeScratchStarterSelection,
  playgroundVersion,
} from "../../state/editor";
import { isCurrentLocation } from "../../sandbox/source-location";
import type { SourceLocation } from "../../sandbox/source-location";
import { highlightSource, sourceHighlight, revealSource } from "./source-navigation";
import {
  trackFirstMeaningfulEdit,
  trackQuickExampleLoaded,
} from "../../utils/analytics";
import { editorErrors, isLoadingModules, isRunning } from "../../state/console";
import { updateEditorDiagnostics } from "./diagnostics";
import { showToast } from "../Toast/Toast";
import { modifierLabel } from "../../hooks/useKeyboard";
import { EditorActionGroup } from "./EditorActionGroup";
import { clearSelection } from "../../state/selection";
import { updateEditorSelection } from "./editor-clipboard";
import { EditorEmptyState } from "./EditorEmptyState";
import type { EditorStarter } from "./editor-starters";
import { clearGalleryExample } from "../../utils/example-context";
import "./Editor.css";

function createScriptEditorState(selectStarter: boolean) {
  const doc = code.peek();
  return EditorState.create({
    doc,
    selection: selectStarter ? { anchor: 0, head: doc.length } : undefined,
    extensions: [sourceHighlight, ...createExtensions(
      language.peek(), theme.peek(), syntaxTheme.peek(), setCode,
      updateEditorSelection,
      (before, after) => trackFirstMeaningfulEdit(language.peek(), before, after),
    )],
  });
}

function focusScratchStarter(view: EditorView, selectStarter: boolean) {
  if (!selectStarter) return;
  view.focus();
  updateEditorSelection(view);
}

export function Editor({ navigation, onRun, onStop, showRun }: {
  navigation?: SourceLocation | null;
  onRun: () => void;
  onStop: () => void;
  showRun: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const [runningNotice, setRunningNotice] = useState(false);

  // Create editor on mount
  useLayoutEffect(() => {
    if (!containerRef.current) return;

    const selectStarter = takeScratchStarterSelection();
    const view = new EditorView({
      state: createScriptEditorState(selectStarter),
      parent: containerRef.current,
    });

    viewRef.current = view;
    focusScratchStarter(view, selectStarter);

    return () => {
      view.destroy();
      viewRef.current = null;
      clearSelection();
    };
  }, []);

  // Sync language compartment
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const lang = language.value;
    view.dispatch({
      effects: languageCompartment.reconfigure(getLanguageExtension(lang)),
    });
  }, [language.value]);

  // Sync theme compartment (UI theme + syntax theme)
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    view.dispatch({
      effects: themeCompartment.reconfigure(
        getThemeExtension(theme.value, syntaxTheme.value),
      ),
    });
  }, [theme.value, syntaxTheme.value]);

  // Sync external code changes (e.g. language switch restoring saved code)
  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const currentDoc = view.state.doc.toString();
    if (currentDoc !== code.value) {
      clearSelection();
      const selectStarter = takeScratchStarterSelection();
      view.setState(createScriptEditorState(selectStarter));
      focusScratchStarter(view, selectStarter);
    }
  }, [code.value]);

  const diagnostics = editorErrors.value;
  useLayoutEffect(() => {
    const view = viewRef.current;
    if (view) updateEditorDiagnostics(view, diagnostics, {
      code: code.value, language: language.value, version: playgroundVersion.value,
    });
  }, [diagnostics, code.value, language.value]);

  useLayoutEffect(() => {
    if (!navigation) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Mobile switches the visible pane in this render. Measure/focus after it is visible.
    const frame = requestAnimationFrame(() => {
      const view = viewRef.current;
      const current = { code: code.value, language: language.value, version: playgroundVersion.value };
      if (!view || !isCurrentLocation(navigation, current) ||
          view.state.doc.toString() !== current.code.replace(/\r\n?/g, "\n")) return;
      if (revealSource(view, navigation)) {
        timer = setTimeout(() => view.dispatch({ effects: highlightSource.of(null) }), 1500);
      }
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      viewRef.current?.dispatch({ effects: highlightSource.of(null) });
    };
  }, [navigation]);

  const running = isRunning.value;
  const showPlaceholder = code.value.length === 0;
  const showExecutionControl = showRun || (running && (isLoadingModules.value || runningNotice));

  useEffect(() => {
    if (!running) {
      setRunningNotice(false);
      return;
    }
    const timer = setTimeout(() => setRunningNotice(true), 350);
    return () => clearTimeout(timer);
  }, [running]);

  const loadQuickExample = (example: EditorStarter) => {
    const view = viewRef.current;
    if (!view || view.state.doc.length) return;
    clearGalleryExample();
    const selectedText = example.select ?? "";
    const from = selectedText ? example.code.indexOf(selectedText) : -1;
    // A starter load should not be counted as the first manual edit.
    view.dispatch({
      changes: { from: 0, insert: example.code },
      selection: from < 0 ? { anchor: 0 } : { anchor: from, head: from + selectedText.length },
      scrollIntoView: true,
      annotations: Transaction.addToHistory.of(false),
    });
    view.focus();
    trackQuickExampleLoaded(language.value);
    if (from >= 0) showToast("Try changing the selected number.");
  };

  return (
    <section class="editor-wrapper" aria-label={language.value === "typescript" ? "TypeScript editor" : "JavaScript editor"}>
      <div class="workspace-pane-bar editor-actions">
        {showExecutionControl && <button type="button" class={`ui-button editor-run pane-action ${running ? "" : "ui-button--primary"}`}
          onClick={running ? onStop : onRun} disabled={!running && !code.value.trim()}
          aria-label={running ? "Stop run" : "Run code"} aria-keyshortcuts={running ? undefined : "Control+Enter Meta+Enter"}
          title={running ? "Stop run" : `Run code (${modifierLabel}+Enter)`}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={running ? "M3 3h10v10H3z" : "M4 2.4v11.2l9-5.6z"} />
          </svg>
          <span>{running ? "Stop" : "Run"}</span>
        </button>}
        <EditorActionGroup />
      </div>
      <div class="editor-body">
        <div ref={containerRef} class="editor-container" />
        {showPlaceholder && <EditorEmptyState surface={language.value} editor={viewRef} onLoad={loadQuickExample} />}
      </div>
    </section>
  );
}
