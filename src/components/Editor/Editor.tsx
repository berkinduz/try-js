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
  playgroundVersion,
} from "../../state/editor";
import { isCurrentLocation } from "../../sandbox/source-location";
import type { SourceLocation } from "../../sandbox/source-location";
import { highlightSource, sourceHighlight, revealSource } from "./source-navigation";
import {
  trackEmptyEditorViewed,
  trackFirstMeaningfulEdit,
  trackQuickExampleLoaded,
} from "../../utils/analytics";
import { editorErrors, isLoadingModules, isRunning } from "../../state/console";
import { updateEditorDiagnostics } from "./diagnostics";
import { showToast } from "../Toast/Toast";
import { modifierLabel } from "../../hooks/useKeyboard";
import { ShareMenu } from "../Playgrounds/ShareMenu";
import { FormatButton } from "./FormatButton";
import { setSelection, clearSelection } from "../../state/selection";
import { EditorEmptyState } from "./EditorEmptyState";
import { clearGalleryExample } from "../../utils/example-context";
import "./Editor.css";

export function Editor({ navigation, onRun, onStop, showRun }: {
  navigation?: SourceLocation | null;
  onRun: () => void;
  onStop: () => void;
  showRun: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const quickExampleRef = useRef<HTMLButtonElement>(null);
  const [editorFocused, setEditorFocused] = useState(false);
  const [runningNotice, setRunningNotice] = useState(false);

  const handleSelectionChange = (update: { state: EditorState }) => {
    const { from, to } = update.state.selection.main;
    if (from === to) {
      clearSelection();
      return;
    }
    const text = update.state.sliceDoc(from, to);
    setSelection(text, null);
  };

  // Create editor on mount
  useLayoutEffect(() => {
    if (!containerRef.current) return;

    const view = new EditorView({
      state: EditorState.create({
        doc: code.value,
        extensions: [sourceHighlight, ...createExtensions(
          language.value,
          theme.value,
          syntaxTheme.value,
          (newCode) => setCode(newCode),
          handleSelectionChange,
          (before, after) =>
            trackFirstMeaningfulEdit(language.value, before, after),
        )],
      }),
      parent: containerRef.current,
    });

    viewRef.current = view;

    const onFocus = () => setEditorFocused(true);
    const onBlur = () => setEditorFocused(false);
    view.contentDOM.addEventListener("focus", onFocus);
    view.contentDOM.addEventListener("blur", onBlur);

    return () => {
      view.contentDOM.removeEventListener("focus", onFocus);
      view.contentDOM.removeEventListener("blur", onBlur);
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
      view.setState(EditorState.create({
        doc: code.value,
        extensions: [sourceHighlight, ...createExtensions(language.value, theme.value, syntaxTheme.value, setCode,
          handleSelectionChange, (before, after) => trackFirstMeaningfulEdit(language.value, before, after))],
      }));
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
  const showPlaceholder = !code.value.trim() && !editorFocused;
  const showExecutionControl = showRun || (running && (isLoadingModules.value || runningNotice));

  useEffect(() => {
    if (!running) {
      setRunningNotice(false);
      return;
    }
    const timer = setTimeout(() => setRunningNotice(true), 350);
    return () => clearTimeout(timer);
  }, [running]);

  useEffect(() => {
    const button = quickExampleRef.current;
    if (!showPlaceholder || !button) return;
    const surface = language.value;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      trackEmptyEditorViewed(surface);
      observer.disconnect();
    });
    observer.observe(button);
    return () => observer.disconnect();
  }, [showPlaceholder, language.value]);

  const loadQuickExample = () => {
    clearGalleryExample();
    const view = viewRef.current;
    if (!view || view.state.doc.toString().trim()) return;
    const declaration = language.value === "typescript" ? "const number: number" : "const number";
    const example = declaration + " = 2;\nconsole.log(number * 3);";
    const from = example.indexOf("2");
    // A programmatic load must not claim the user's first meaningful edit.
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: example },
      selection: { anchor: from, head: from + 1 },
      scrollIntoView: true,
      annotations: Transaction.addToHistory.of(false),
    });
    view.focus();
    trackQuickExampleLoaded(language.value);
    showToast("Try changing the selected number.");
  };

  return (
    <div class="editor-wrapper">
      {showPlaceholder && <EditorEmptyState surface={language.value} onLoad={loadQuickExample} loadRef={quickExampleRef} />}
      <div class="workspace-pane-bar editor-actions">
        <span class="editor-actions__title">{language.value === "typescript" ? "TypeScript" : "JavaScript"}</span>
        <FormatButton />
        <ShareMenu />
        {showExecutionControl && <button type="button" class={`ui-button editor-run ${running ? "" : "ui-button--primary"}`}
          onClick={running ? onStop : onRun} disabled={!running && !code.value.trim()}
          aria-label={running ? "Stop run" : "Run code"} aria-keyshortcuts={running ? undefined : "Control+Enter Meta+Enter"}
          title={running ? "Stop run" : `Run code (${modifierLabel}+Enter)`}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
            <path d={running ? "M3 3h10v10H3z" : "M4 2.4v11.2l9-5.6z"} />
          </svg>
          {running ? "Stop" : "Run"}
        </button>}
      </div>
      <div ref={containerRef} class="editor-container" />
    </div>
  );
}
