import { useRef, useEffect, useState } from "preact/hooks";
import { batch } from "@preact/signals";
import { EditorView } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { css } from "@codemirror/lang-css";
import {
  createExtensions,
  themeCompartment,
  getThemeExtension,
} from "../Editor/extensions";
import { theme, syntaxTheme, reactCode, reactCss, reactActiveTab, setReactCode, setReactCss } from "../../state/editor";
import { DEFAULT_REACT_CODE, DEFAULT_REACT_CSS } from "../../utils/constants";
import { trackFirstMeaningfulEdit } from "../../utils/analytics";
import { embedMode } from "../../state/ui";
import { ShareMenu } from "../Playgrounds/ShareMenu";
import { FormatButton } from "../Editor/FormatButton";
import { previewConsoles, previewNavigation, previewSources } from "../../state/preview-console";
import { isCurrentLocation } from "../../sandbox/source-location";
import { revealSource, sourceHighlight } from "../Editor/source-navigation";
import { updateEditorDiagnostics } from "../Editor/diagnostics";
import "../PreviewPane/PreviewEditor.css";

const cssLanguage = { language: "css", syntax: css(), label: "App.css code editor" } as const;

export function ReactEditor() {
  const jsxContainerRef = useRef<HTMLDivElement>(null);
  const cssContainerRef = useRef<HTMLDivElement>(null);
  const jsxViewRef = useRef<EditorView | null>(null);
  const cssViewRef = useRef<EditorView | null>(null);
  const [editorFocused, setEditorFocused] = useState(false);
  const currentJsx = reactCode.value;
  const currentCss = reactCss.value;
  const activeTab = reactActiveTab.value;
  const entries = previewConsoles.react.value;
  const source = previewSources.react.value;
  const navigation = previewNavigation.react.value;

  // Create JSX editor on mount
  useEffect(() => {
    if (!jsxContainerRef.current) return;

    const view = new EditorView({
      state: EditorState.create({
        doc: reactCode.value,
        extensions: [sourceHighlight, ...createExtensions(
          "jsx",
          theme.value,
          syntaxTheme.value,
          (newCode) => setReactCode(newCode),
          undefined,
          (before, after) => trackFirstMeaningfulEdit("react", before, after),
        )],
      }),
      parent: jsxContainerRef.current,
    });

    jsxViewRef.current = view;

    const onFocus = () => setEditorFocused(true);
    const onBlur = () => setEditorFocused(false);
    view.contentDOM.addEventListener("focus", onFocus);
    view.contentDOM.addEventListener("blur", onBlur);

    return () => {
      view.contentDOM.removeEventListener("focus", onFocus);
      view.contentDOM.removeEventListener("blur", onBlur);
      view.destroy();
      jsxViewRef.current = null;
    };
  }, []);

  // Create CSS editor on mount
  useEffect(() => {
    if (!cssContainerRef.current) return;

    const view = new EditorView({
      state: EditorState.create({
        doc: reactCss.value,
        extensions: createExtensions(
          cssLanguage,
          theme.value,
          syntaxTheme.value,
          (newCode) => setReactCss(newCode),
          undefined,
          (before, after) => trackFirstMeaningfulEdit("react", before, after),
        ),
      }),
      parent: cssContainerRef.current,
    });

    cssViewRef.current = view;

    return () => {
      view.destroy();
      cssViewRef.current = null;
    };
  }, []);

  useEffect(() => {
    const view = jsxViewRef.current;
    if (view && view.state.doc.toString() !== currentJsx) {
      view.setState(EditorState.create({
        doc: currentJsx,
        extensions: [sourceHighlight, ...createExtensions("jsx", theme.value, syntaxTheme.value, setReactCode, undefined,
          (before, after) => trackFirstMeaningfulEdit("react", before, after))],
      }));
    }
  }, [currentJsx]);

  useEffect(() => {
    if (jsxViewRef.current) updateEditorDiagnostics(jsxViewRef.current, entries, source);
  }, [entries, source]);

  useEffect(() => {
    if (activeTab !== "jsx" || !navigation || !isCurrentLocation(navigation, source)) return;
    const frame = requestAnimationFrame(() => {
      if (jsxViewRef.current && previewNavigation.react.peek() === navigation) {
        revealSource(jsxViewRef.current, navigation);
        previewNavigation.react.value = null;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab, navigation, source]);

  useEffect(() => {
    const view = cssViewRef.current;
    if (view && view.state.doc.toString() !== currentCss) {
      view.setState(EditorState.create({
        doc: currentCss,
        extensions: createExtensions(cssLanguage, theme.value, syntaxTheme.value, setReactCss, undefined,
          (before, after) => trackFirstMeaningfulEdit("react", before, after)),
      }));
    }
  }, [currentCss]);

  // Sync theme for both editors
  useEffect(() => {
    const effects = themeCompartment.reconfigure(
      getThemeExtension(theme.value, syntaxTheme.value),
    );
    jsxViewRef.current?.dispatch({ effects });
    cssViewRef.current?.dispatch({ effects });
  }, [theme.value, syntaxTheme.value]);

  const loadStarter = () => {
    if (reactCode.value !== "") return;
    batch(() => {
      setReactCode(DEFAULT_REACT_CODE);
      if (reactCss.value === "") setReactCss(DEFAULT_REACT_CSS);
    });
    jsxViewRef.current?.focus();
  };

  return (
    <div class="preview-editor">
      <div class="workspace-pane-bar preview-editor__tabs">
        <button
          type="button"
          class="preview-editor__tab"
          aria-pressed={activeTab === "jsx"}
          onClick={() => { reactActiveTab.value = "jsx"; }}
        >
          App.jsx
        </button>
        <button
          type="button"
          class="preview-editor__tab"
          aria-pressed={activeTab === "css"}
          onClick={() => { reactActiveTab.value = "css"; }}
        >
          App.css
        </button>
        <FormatButton />
        {!embedMode.value && <ShareMenu />}
      </div>
      <div class="preview-editor__body">
        {currentJsx === "" && !editorFocused && activeTab === "jsx" && (
          <div class="preview-editor__placeholder">
            <div class="preview-editor__placeholder-inner">
              <h2 class="preview-editor__placeholder-brand">Start a React component</h2>
              <p class="preview-editor__placeholder-hero">Export a component from App.jsx to see it in the preview.</p>
              <button
                type="button"
                class="ui-button ui-button--primary preview-editor__placeholder-btn"
                onClick={loadStarter}
              >
                {currentCss === "" ? "Load starter template" : "Load starter App.jsx"}
              </button>
            </div>
          </div>
        )}
        <div
          ref={jsxContainerRef}
          class="preview-editor__container"
          style={{ display: activeTab === "jsx" ? "block" : "none" }}
        />
        <div
          ref={cssContainerRef}
          class="preview-editor__container"
          style={{ display: activeTab === "css" ? "block" : "none" }}
        />
      </div>
    </div>
  );
}
