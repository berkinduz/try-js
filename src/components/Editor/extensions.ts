import { Compartment, EditorState } from "@codemirror/state";
import type { Extension } from "@codemirror/state";
import { javascript } from "@codemirror/lang-javascript";
import {
  autocompletion,
  acceptCompletion,
  closeBrackets,
  closeBracketsKeymap,
} from "@codemirror/autocomplete";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
} from "@codemirror/commands";
import {
  bracketMatching,
  foldGutter,
  foldKeymap,
  indentOnInput,
} from "@codemirror/language";
import { lintKeymap, lintGutter } from "@codemirror/lint";
import { highlightSelectionMatches, searchKeymap } from "@codemirror/search";
import {
  crosshairCursor,
  drawSelection,
  dropCursor,
  highlightActiveLine,
  highlightActiveLineGutter,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection,
  EditorView,
  ViewPlugin,
} from "@codemirror/view";
import type { ViewUpdate } from "@codemirror/view";
import type { Language } from "../../utils/playground";
import type { SyntaxThemeId, UiTheme } from "../../data/themes";
import { getEditorTheme } from "./themes";
import { getCompletionSources } from "./completions";
import { tsCompletionSource } from "../../sandbox/ts-completions";
import { tsHoverTooltip } from "./hover";
import { importQuickFixLinter } from "./import-quick-fixes";
import { optionalVim } from "./vim";
import { formatLanguage, formattingExtensions } from "./formatting";

type ScriptLanguage = Language | "jsx";
type MarkupLanguage = { language: "html" | "css"; syntax: Extension; label?: string };
export type EditorDialect = ScriptLanguage | MarkupLanguage;

export const languageCompartment = new Compartment();
export const themeCompartment = new Compartment();

const EDITOR_LABELS: Record<ScriptLanguage | MarkupLanguage["language"], string> = {
  javascript: "JavaScript code editor",
  typescript: "TypeScript code editor",
  html: "HTML code editor",
  css: "CSS code editor",
  jsx: "App.jsx code editor",
};

export function getLanguageExtension(dialect: EditorDialect): Extension {
  const language = typeof dialect === "string" ? dialect : dialect.language;
  const label = (typeof dialect === "object" ? dialect.label : undefined) ?? EDITOR_LABELS[language];
  const languageAttributes = [
    formatLanguage.of(language),
    EditorView.contentAttributes.of({ "aria-label": label }),
  ];
  if (typeof dialect === "object") return [...languageAttributes, dialect.syntax];
  const sources = [...getCompletionSources(dialect),
    (context: Parameters<typeof tsCompletionSource>[0]) => tsCompletionSource(context, dialect === "jsx"),
  ];
  return [
    ...languageAttributes,
    javascript({ typescript: dialect === "typescript", jsx: dialect === "jsx" }),
    ...sources.map((source) => EditorState.languageData.of(() => [{ autocomplete: source }])),
    tsHoverTooltip(dialect === "jsx"), importQuickFixLinter, lintGutter(),
  ];
}

export function getThemeExtension(uiTheme: UiTheme, syntaxThemeId: SyntaxThemeId): Extension[] {
  return getEditorTheme(uiTheme, syntaxThemeId);
}

// Safari needs its own keyboard stop on overflowing code regions in embedded editors.
const keyboardScroll = ViewPlugin.define(view => {
  const measure = {
    read({ scrollDOM }: EditorView) {
      return scrollDOM.scrollHeight > scrollDOM.clientHeight + 1 || scrollDOM.scrollWidth > scrollDOM.clientWidth + 1;
    },
    write(scrollable: boolean, { scrollDOM }: EditorView) {
      scrollDOM.tabIndex = scrollable ? 0 : -1;
    },
  };
  const update = () => view.requestMeasure(measure);
  const observer = new ResizeObserver(update);
  observer.observe(view.scrollDOM);
  observer.observe(view.contentDOM);
  update();
  return {
    update(change: ViewUpdate) {
      if (change.docChanged || change.geometryChanged) update();
    },
    destroy() { observer.disconnect(); },
  };
});

export function createExtensions(
  dialect: EditorDialect,
  uiTheme: UiTheme,
  syntaxThemeId: SyntaxThemeId,
  onChange: (code: string) => void,
  onSelectionChange?: (update: ViewUpdate) => void,
  onUserEdit?: (before: string, after: string) => void,
): Extension[] {
  return [
    ...formattingExtensions,
    // Vim must precede the normal keymaps; disabled mode adds no downloaded code.
    ...optionalVim(),
    // Language
    languageCompartment.of(getLanguageExtension(dialect)),
    // Theme (UI + syntax)
    themeCompartment.of(getThemeExtension(uiTheme, syntaxThemeId)),
    // Core
    keyboardScroll,
    lineNumbers(),
    highlightActiveLineGutter(),
    highlightSpecialChars(),
    history(),
    foldGutter({
      markerDOM(open) {
        const marker = document.createElement("span");
        marker.className = `editor-fold-marker${open ? "" : " is-folded"}`;
        marker.title = open ? "Fold line" : "Unfold line";
        return marker;
      },
    }),
    drawSelection(),
    dropCursor(),
    indentOnInput(),
    bracketMatching(),
    closeBrackets(),
    autocompletion({
      activateOnTyping: true,
      maxRenderedOptions: 9,
      icons: true,
      defaultKeymap: true,
      optionClass: (completion: { type?: string }) => {
        if (completion.type === "snippet") return "cm-completion-snippet";
        if (completion.type === "function" || completion.type === "method")
          return "cm-completion-function";
        if (completion.type === "keyword") return "cm-completion-keyword";
        if (completion.type === "type" || completion.type === "class")
          return "cm-completion-type";
        if (completion.type === "property") return "cm-completion-property";
        return "";
      },
    }),
    rectangularSelection(),
    crosshairCursor(),
    highlightActiveLine(),
    highlightSelectionMatches(),
    // Keymaps
    keymap.of([
      // Accept completion on Tab (before indentWithTab so it takes priority)
      { key: "Tab", run: acceptCompletion },
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...searchKeymap,
      ...historyKeymap,
      ...foldKeymap,
      ...lintKeymap,
      indentWithTab,
    ]),
    // Update listener
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        const before = update.startState.doc.toString();
        const after = update.state.doc.toString();
        onChange(after);
        if (
          onUserEdit &&
          update.transactions.some((transaction) =>
            transaction.isUserEvent("input") ||
            transaction.isUserEvent("delete"),
          )
        ) {
          onUserEdit(before, after);
        }
      }
      if (onSelectionChange && (update.selectionSet || update.docChanged)) {
        onSelectionChange(update);
      }
    }),
  ];
}
