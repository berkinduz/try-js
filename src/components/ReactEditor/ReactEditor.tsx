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
import { FormatButton } from "../Editor/FormatButton";
import "./ReactEditor.css";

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

  // Create JSX editor on mount
  useEffect(() => {
    if (!jsxContainerRef.current) return;

    const view = new EditorView({
      state: EditorState.create({
        doc: reactCode.value,
        extensions: createExtensions(
          "jsx",
          theme.value,
          syntaxTheme.value,
          (newCode) => setReactCode(newCode),
          undefined,
          (before, after) => trackFirstMeaningfulEdit("react", before, after),
        ),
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
        extensions: createExtensions("jsx", theme.value, syntaxTheme.value, setReactCode, undefined,
          (before, after) => trackFirstMeaningfulEdit("react", before, after)),
      }));
    }
  }, [currentJsx]);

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
    <div class="react-editor">
      <div class="react-editor__tabs">
        <button
          type="button"
          class={`react-editor__tab ${activeTab === "jsx" ? "active" : ""}`}
          onClick={() => { reactActiveTab.value = "jsx"; }}
        >
          App.jsx
        </button>
        <button
          type="button"
          class={`react-editor__tab ${activeTab === "css" ? "active" : ""}`}
          onClick={() => { reactActiveTab.value = "css"; }}
        >
          App.css
        </button>
        <FormatButton />
      </div>
      <div class="react-editor__body">
        {currentJsx === "" && !editorFocused && activeTab === "jsx" && (
          <div class="react-editor__placeholder">
            <div class="react-editor__placeholder-inner">
              <span class="react-editor__placeholder-brand">React Playground</span>
              <p class="react-editor__placeholder-hero">Write React components with JSX</p>
              <button
                type="button"
                class="react-editor__placeholder-btn"
                onClick={loadStarter}
              >
                {currentCss === "" ? "Load starter template" : "Load starter App.jsx"}
              </button>
            </div>
          </div>
        )}
        <div
          ref={jsxContainerRef}
          class="react-editor__container"
          style={{ display: activeTab === "jsx" ? "block" : "none" }}
        />
        <div
          ref={cssContainerRef}
          class="react-editor__container"
          style={{ display: activeTab === "css" ? "block" : "none" }}
        />
      </div>
    </div>
  );
}
