import { batch } from "@preact/signals";
import { useRef, useEffect, useState } from "preact/hooks";
import { EditorView } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import {
  createExtensions,
  themeCompartment,
  getThemeExtension,
} from "../Editor/extensions";
import type { EditorDialect } from "../Editor/extensions";
import {
  theme,
  syntaxTheme,
  webActiveTab,
  webHtml,
  webCss,
  webJs,
  setWebCode,
  setWebActiveTab,
  getWebCode,
} from "../../state/editor";
import type { WebTab } from "../../state/editor";
import { trackFirstMeaningfulEdit } from "../../utils/analytics";
import { embedMode } from "../../state/ui";
import { ShareMenu } from "../Playgrounds/ShareMenu";
import { FormatButton } from "../Editor/FormatButton";
import { EditorEmptyState } from "../Editor/EditorEmptyState";
import { CopyCodeButton, PreviewRunButton } from "../Editor/EditorControls";
import { updateEditorSelection } from "../Editor/editor-clipboard";
import { clearSelection } from "../../state/selection";
import { previewConsoles, previewNavigation, previewSources } from "../../state/preview-console";
import { isCurrentLocation } from "../../sandbox/source-location";
import { revealSource, sourceHighlight } from "../Editor/source-navigation";
import { updateEditorDiagnostics } from "../Editor/diagnostics";
import { DEFAULT_WEB_HTML, DEFAULT_WEB_CSS, DEFAULT_WEB_JS } from "../../utils/constants";
import "../PreviewPane/PreviewEditor.css";

const TAB_LANGUAGE_MAP: Record<WebTab, EditorDialect> = {
  html: { language: "html", syntax: html() },
  css: { language: "css", syntax: css() },
  js: "javascript",
};

const TABS: { id: WebTab; label: string }[] = [
  { id: "html", label: "HTML" },
  { id: "css", label: "CSS" },
  { id: "js", label: "JS" },
];

export function WebEditor() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const activeTabRef = useRef<WebTab>(webActiveTab.value);
  const activeTab = webActiveTab.value;
  const activeContent = getWebCode(activeTab);
  const mountedTabRef = useRef<WebTab>(activeTab);
  const [editorFocused, setEditorFocused] = useState(false);
  const entries = previewConsoles.web.value;
  const source = previewSources.web.value;
  const navigation = previewNavigation.web.value;

  // Keep ref in sync so the onChange callback always targets the correct tab
  activeTabRef.current = activeTab;

  // Create editor on mount
  useEffect(() => {
    if (!containerRef.current) return;

    const lang = TAB_LANGUAGE_MAP[webActiveTab.value];
    const view = new EditorView({
      state: EditorState.create({
        doc: getWebCode(webActiveTab.value),
        extensions: [sourceHighlight, ...createExtensions(
          lang,
          theme.value,
          syntaxTheme.value,
          (newCode) => setWebCode(activeTabRef.current, newCode),
          updateEditorSelection,
          (before, after) => trackFirstMeaningfulEdit("web", before, after),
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

  // Sync tab changes: switch language and content
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;

    const lang = TAB_LANGUAGE_MAP[activeTab];
    const newContent = getWebCode(activeTab);
    const currentDoc = view.state.doc.toString();

    if (mountedTabRef.current !== activeTab || currentDoc !== newContent) {
      clearSelection();
      view.setState(EditorState.create({
        doc: newContent,
        extensions: [sourceHighlight, ...createExtensions(lang, theme.value, syntaxTheme.value,
          (newCode) => setWebCode(activeTabRef.current, newCode), updateEditorSelection,
          (before, after) => trackFirstMeaningfulEdit("web", before, after))],
      }));
      mountedTabRef.current = activeTab;
    }
  }, [activeTab, activeContent]);

  useEffect(() => {
    const view = viewRef.current;
    if (view && activeTab === "js") updateEditorDiagnostics(view, entries, source);
  }, [activeTab, entries, source]);

  useEffect(() => {
    if (activeTab !== "js" || !navigation || !isCurrentLocation(navigation, source)) return;
    const frame = requestAnimationFrame(() => {
      if (viewRef.current && previewNavigation.web.peek() === navigation) {
        revealSource(viewRef.current, navigation);
        previewNavigation.web.value = null;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [activeTab, navigation, source]);

  // Sync theme
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: themeCompartment.reconfigure(
        getThemeExtension(theme.value, syntaxTheme.value),
      ),
    });
  }, [theme.value, syntaxTheme.value]);

  const allEmpty = [webHtml.value, webCss.value, webJs.value].every(value => !value.trim());
  const showPlaceholder = allEmpty && !editorFocused;

  const loadStarter = () => {
    batch(() => {
      setWebCode("html", DEFAULT_WEB_HTML);
      setWebCode("css", DEFAULT_WEB_CSS);
      setWebCode("js", DEFAULT_WEB_JS);
      setWebActiveTab("html");
    });
    viewRef.current?.focus();
  };

  const handleTabClick = (tab: WebTab) => {
    if (tab === activeTab) return;
    // Save current editor content before switching
    const view = viewRef.current;
    if (view) {
      setWebCode(activeTab, view.state.doc.toString());
    }
    setWebActiveTab(tab);
  };

  return (
    <div class="preview-editor">
      <div class="workspace-pane-bar preview-editor__tabs">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            class="preview-editor__tab"
            aria-pressed={activeTab === tab.id}
            onClick={() => handleTabClick(tab.id)}
          >
            {tab.label}
          </button>
        ))}
        <FormatButton />
        {!embedMode.value && <ShareMenu />}
        <PreviewRunButton surface="web" empty={allEmpty} />
      </div>
      <div class="preview-editor__body">
        {showPlaceholder && <EditorEmptyState surface="web" onLoad={loadStarter} />}
        <div ref={containerRef} class="preview-editor__container" />
        <CopyCodeButton />
      </div>
    </div>
  );
}
