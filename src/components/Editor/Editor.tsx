import { useState, useRef, useEffect, useLayoutEffect, useId } from "preact/hooks";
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
  setLanguage,
  navigatePlayground,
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
import { openGallery } from "../Gallery/gallery-state";
import { clearGalleryExample } from "../../utils/example-context";
import "./Editor.css";

const QUICK_EXAMPLE = "const number = 2;\nconsole.log(number * 3);";

const PLACEHOLDER_EXAMPLES = [
  {
    label: "npm imports",
    icon: "package",
    desc: "Try browser-ready npm packages",
    code: `import dayjs from "dayjs";
import _ from "lodash";

const now = dayjs().format("HH:mm:ss");
console.log(\`It's \${now}\`);

const nums = _.shuffle([1, 2, 3, 4, 5]);
console.log("Shuffled:", nums);`,
  },
  {
    label: "Examples",
    icon: "grid",
    desc: "Browse ready-to-run examples",
    action: "gallery" as const,
  },
  {
    label: "TypeScript",
    icon: "type",
    desc: "Run TypeScript with type checking",
    code: `type Result<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

function divide(a: number, b: number): Result<number> {
  if (b === 0) return { ok: false, error: "Division by zero" };
  return { ok: true, value: a / b };
}

console.log(divide(10, 3));
console.log(divide(10, 0));`,
    lang: "typescript" as const,
  },
  {
    label: "Web playground",
    icon: "globe",
    desc: "Build with HTML, CSS & JS",
    action: "web" as const,
  },
] as const;

export function Editor({ navigation, onRun, onStop, showRun }: {
  navigation?: SourceLocation | null;
  onRun: () => void;
  onStop: () => void;
  showRun: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const quickExampleRef = useRef<HTMLButtonElement>(null);
  const quickExampleLabelId = useId();
  const quickExampleHintId = useId();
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
    const from = QUICK_EXAMPLE.indexOf("2");
    // A programmatic load must not claim the user's first meaningful edit.
    view.dispatch({
      changes: { from: 0, to: view.state.doc.length, insert: QUICK_EXAMPLE },
      selection: { anchor: from, head: from + 1 },
      scrollIntoView: true,
      annotations: Transaction.addToHistory.of(false),
    });
    view.focus();
    trackQuickExampleLoaded(language.value);
    showToast("Try changing the selected number.");
  };

  const handleExampleClick = (
    example: (typeof PLACEHOLDER_EXAMPLES)[number],
    trigger: HTMLButtonElement,
  ) => {
    if ("action" in example && example.action === "gallery") {
      openGallery(trigger);
      return;
    }
    if ("action" in example && example.action === "web") {
      navigatePlayground("web");
      return;
    }
    if ("code" in example) {
      if ("lang" in example) setLanguage(example.lang);
      if (!code.value.trim()) {
        clearGalleryExample();
        setCode(example.code);
      }
      viewRef.current?.focus();
    }
  };

  return (
    <div class="editor-wrapper">
      {showPlaceholder && (
        <div class="editor-placeholder">
          <div class="editor-placeholder__inner">
            <span class="editor-placeholder__brand" aria-hidden="true">TryJS</span>
            <h2 class="editor-placeholder__intro">
              {showRun ? "Type or paste code, then choose Run" : "Start typing to run code"}
            </h2>
            <button
              ref={quickExampleRef}
              type="button"
              class="editor-placeholder__sample"
              aria-labelledby={quickExampleLabelId}
              aria-describedby={quickExampleHintId}
              onClick={loadQuickExample}
            >
              <span id={quickExampleLabelId} class="editor-placeholder__sample-label">Try a quick example</span>
              <code>{QUICK_EXAMPLE}</code>
              <span id={quickExampleHintId} class="editor-placeholder__sample-hint">
                Change the selected number. {showRun ? "Choose Run to see the output." : "Results update automatically."}
              </span>
            </button>

            <p class="editor-placeholder__divider">or explore more</p>
            <div class="editor-placeholder__grid">
              {PLACEHOLDER_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  class="editor-placeholder__card"
                  aria-haspopup={ex.icon === "grid" ? "dialog" : undefined}
                  onClick={(event) => handleExampleClick(ex, event.currentTarget)}
                >
                  <span class="editor-placeholder__card-icon">
                    {ex.icon === "package" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M16.5 9.4l-9-5.19" />
                        <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
                        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                        <line x1="12" y1="22.08" x2="12" y2="12" />
                      </svg>
                    )}
                    {ex.icon === "grid" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <rect x="3" y="3" width="7" height="7" />
                        <rect x="14" y="3" width="7" height="7" />
                        <rect x="3" y="14" width="7" height="7" />
                        <rect x="14" y="14" width="7" height="7" />
                      </svg>
                    )}
                    {ex.icon === "type" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <polyline points="4 7 4 4 20 4 20 7" />
                        <line x1="9" y1="20" x2="15" y2="20" />
                        <line x1="12" y1="4" x2="12" y2="20" />
                      </svg>
                    )}
                    {ex.icon === "globe" && (
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <line x1="2" y1="12" x2="22" y2="12" />
                        <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
                      </svg>
                    )}
                  </span>
                  <span class="editor-placeholder__card-label">{ex.label}</span>
                  <span class="editor-placeholder__card-desc">{ex.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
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
