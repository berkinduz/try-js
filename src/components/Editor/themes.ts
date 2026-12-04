import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import type { Extension } from "@codemirror/state";

import type { SyntaxThemeId, UiTheme } from "../../data/themes";

// ============================================
// Shared editor base styles (used by both UI themes)
// ============================================
function baseEditorTheme(isDark: boolean) {
  return EditorView.theme(
    {
      "&": {
        backgroundColor: "var(--editor-bg)",
        color: "var(--editor-fg)",
        height: "100%",
      },
      ".cm-content": {
        fontFamily: "var(--editor-font)",
        fontSize: "var(--font-size)",
        padding: "var(--space-3) 0",
        caretColor: "var(--accent-ink)",
      },
      ".cm-gutters": {
        backgroundColor: "var(--editor-gutter-bg)",
        color: "var(--editor-gutter-fg)",
        border: "none",
        paddingRight: "var(--space-1)",
      },
      ".cm-foldGutter, .cm-foldGutter span": { color: "var(--editor-gutter-fg)" },
      ".cm-activeLineGutter": {
        backgroundColor: "var(--editor-active-line)",
        color: "var(--editor-fg)",
      },
      ".cm-activeLine": {
        backgroundColor: "var(--editor-active-line)",
      },
      ".cm-lintRange-info": {
        backgroundImage: "none",
        color: "var(--editor-fg)",
        textDecoration: "underline dotted var(--accent-ink)",
        textDecorationThickness: "1.5px",
        textUnderlineOffset: "3px",
      },
      ".cm-selectionLayer .cm-selectionBackground": {
        backgroundColor: "var(--editor-selection) !important",
      },
      ".cm-selectionBackground": {
        backgroundColor: "var(--editor-selection) !important",
      },
      "&.cm-focused .cm-selectionBackground": {
        backgroundColor: "var(--editor-selection) !important",
      },
      "&.cm-focused .cm-selectionLayer .cm-selectionBackground": {
        backgroundColor: "var(--editor-selection) !important",
      },
      ".cm-content ::selection": {
        backgroundColor: "var(--editor-selection)",
      },
      ".cm-line::selection, .cm-line > span::selection": {
        backgroundColor: "var(--editor-selection)",
      },
      ".cm-selectionMatch": {
        backgroundColor: "var(--editor-selection)",
      },
      ".cm-cursor": {
        borderLeftColor: "var(--accent-ink)",
      },
      ".cm-matchingBracket": {
        backgroundColor: "var(--editor-bracket-match)",
        outline: "1px solid color-mix(in srgb, var(--accent) 50%, transparent)",
        borderRadius: "2px",
      },
      ".cm-tooltip": {
        backgroundColor: "var(--bg-secondary)",
        border: "1px solid var(--border)",
        color: "var(--text-primary)",
        borderRadius: "var(--radius-control)",
        boxShadow: "var(--shadow-popover)",
      },
      ".cm-tooltip-autocomplete": {
        minWidth: "220px",
        maxWidth: "420px",
      },
      ".cm-tooltip.cm-tooltip-autocomplete > ul": {
        fontFamily: "var(--editor-font)",
        fontSize: "var(--text-ui)",
        maxHeight: "var(--completion-max-height)",
      },
      ".cm-tooltip-autocomplete ul li": {
        padding: "3px 8px",
        display: "flex",
        alignItems: "center",
        gap: "6px",
      },
      ".cm-tooltip-autocomplete ul li[aria-selected]": {
        backgroundColor: "var(--accent)",
        color: "var(--on-accent)",
      },
      ".cm-tooltip-autocomplete .cm-completionLabel": {
        flex: "1",
      },
      ".cm-tooltip-autocomplete .cm-completionDetail": {
        fontSize: "var(--text-sm)",
        fontStyle: "italic",
        marginLeft: "auto",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        maxWidth: "200px",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon": {
        width: "16px",
        height: "16px",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: "var(--text-sm)",
        borderRadius: "var(--radius-sm)",
        flexShrink: "0",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-function::after": {
        content: "'ƒ'",
        color: "var(--info)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-method::after": {
        content: "'ƒ'",
        color: "var(--info)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-variable::after": {
        content: "'x'",
        color: "var(--error)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-property::after": {
        content: "'●'",
        color: "var(--warning)",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-keyword::after": {
        content: "'K'",
        color: "var(--syntax-function)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-type::after": {
        content: "'T'",
        color: "var(--react-ink)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-class::after": {
        content: "'C'",
        color: "var(--warning)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-enum::after": {
        content: "'E'",
        color: "var(--success)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-namespace::after": {
        content: "'N'",
        color: "var(--react-ink)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-text::after": {
        content: "'\"'",
        color: "var(--success)",
      },
      // Snippet icon (snippet type from @codemirror/autocomplete does not have a default icon)
      ".cm-completion-snippet .cm-completionIcon::after": {
        content: "'⟩'",
        color: "var(--syntax-function)",
        fontWeight: "bold",
      },
      ".cm-tooltip-autocomplete li[aria-selected] .cm-completionIcon::after": {
        color: "var(--on-accent)",
      },
      // Hover tooltip
      ".cm-hover-tooltip": {
        padding: "6px 10px",
        maxWidth: "500px",
        lineHeight: "var(--leading-body)",
      },
      ".cm-hover-sig": {
        fontFamily: "var(--editor-font)",
        fontSize: "var(--text-ui)",
        color: "var(--info)",
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
      },
      ".cm-hover-doc": {
        marginTop: "4px",
        fontSize: "var(--text-sm)",
        color: "var(--text-muted)",
        whiteSpace: "pre-wrap",
      },
      ".cm-panels": {
        backgroundColor: "var(--bg-secondary)",
        color: "var(--text-primary)",
      },
      ".cm-search label": {
        color: "var(--text-primary)",
      },
      ".cm-textfield": {
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
        border: "1px solid var(--border)",
      },
      ".cm-button": {
        backgroundColor: "var(--bg-primary)",
        color: "var(--text-primary)",
        border: "1px solid var(--border)",
      },
      ".cm-foldPlaceholder": {
        backgroundColor: "var(--bg-tertiary)",
        border: "1px solid var(--border)",
        color: "var(--text-muted)",
      },
    },
    { dark: isDark },
  );
}

// ============================================
// Syntax highlight styles (editor only; UI theme = light/dark)
// ============================================

// One Dark (Atom)
const oneDarkHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#c678dd" },
  { tag: tags.comment, color: "#8993a2", fontStyle: "italic" },
  { tag: tags.string, color: "#98c379" },
  { tag: tags.number, color: "#d19a66" },
  { tag: tags.bool, color: "#d19a66" },
  { tag: tags.null, color: "#d19a66" },
  { tag: tags.function(tags.variableName), color: "#61afef" },
  { tag: tags.definition(tags.variableName), color: "#e06c75" },
  { tag: tags.typeName, color: "#e5c07b" },
  { tag: tags.propertyName, color: "#e06c75" },
  { tag: tags.operator, color: "#56b6c2" },
  { tag: tags.punctuation, color: "#abb2bf" },
  { tag: tags.className, color: "#e5c07b" },
  { tag: tags.regexp, color: "#98c379" },
  { tag: tags.tagName, color: "#e06c75" },
  { tag: tags.attributeName, color: "#d19a66" },
  { tag: tags.variableName, color: "#abb2bf" },
  { tag: tags.atom, color: "#d19a66" },
  { tag: tags.meta, color: "#abb2bf" },
  { tag: tags.self, color: "#e06c75" },
]);

// One Light (Atom)
const oneLightHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#a626a4" },
  { tag: tags.comment, color: "#686b78", fontStyle: "italic" },
  { tag: tags.string, color: "#327331" },
  { tag: tags.number, color: "#875b00" },
  { tag: tags.bool, color: "#875b00" },
  { tag: tags.null, color: "#875b00" },
  { tag: tags.function(tags.variableName), color: "#235bbb" },
  { tag: tags.definition(tags.variableName), color: "#b83d36" },
  { tag: tags.typeName, color: "#006b96" },
  { tag: tags.propertyName, color: "#b83d36" },
  { tag: tags.operator, color: "#006b96" },
  { tag: tags.punctuation, color: "#383a42" },
  { tag: tags.className, color: "#805b00" },
  { tag: tags.regexp, color: "#327331" },
  { tag: tags.tagName, color: "#b83d36" },
  { tag: tags.attributeName, color: "#875b00" },
  { tag: tags.variableName, color: "#383a42" },
  { tag: tags.atom, color: "#875b00" },
  { tag: tags.meta, color: "#383a42" },
  { tag: tags.self, color: "#b83d36" },
]);

// Dracula
const draculaHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#ff79c6" },
  { tag: tags.comment, color: "#939fc6", fontStyle: "italic" },
  { tag: tags.string, color: "#f1fa8c" },
  { tag: tags.number, color: "#bd93f9" },
  { tag: tags.bool, color: "#bd93f9" },
  { tag: tags.null, color: "#bd93f9" },
  { tag: tags.function(tags.variableName), color: "#50fa7b" },
  { tag: tags.definition(tags.variableName), color: "#ff79c6" },
  { tag: tags.typeName, color: "#8be9fd" },
  { tag: tags.propertyName, color: "#50fa7b" },
  { tag: tags.operator, color: "#ff79c6" },
  { tag: tags.punctuation, color: "#f8f8f2" },
  { tag: tags.className, color: "#8be9fd" },
  { tag: tags.regexp, color: "#f1fa8c" },
  { tag: tags.tagName, color: "#ff79c6" },
  { tag: tags.attributeName, color: "#50fa7b" },
  { tag: tags.variableName, color: "#f8f8f2" },
  { tag: tags.atom, color: "#bd93f9" },
  { tag: tags.meta, color: "#f8f8f2" },
  { tag: tags.self, color: "#ff79c6" },
]);

// GitHub Light
const githubLightHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#b42337" },
  { tag: tags.comment, color: "#626b75", fontStyle: "italic" },
  { tag: tags.string, color: "#032f62" },
  { tag: tags.number, color: "#005cc5" },
  { tag: tags.bool, color: "#005cc5" },
  { tag: tags.null, color: "#005cc5" },
  { tag: tags.function(tags.variableName), color: "#6f42c1" },
  { tag: tags.definition(tags.variableName), color: "#24292e" },
  { tag: tags.typeName, color: "#176a2b" },
  { tag: tags.propertyName, color: "#005cc5" },
  { tag: tags.operator, color: "#b42337" },
  { tag: tags.punctuation, color: "#24292e" },
  { tag: tags.className, color: "#6f42c1" },
  { tag: tags.regexp, color: "#032f62" },
  { tag: tags.tagName, color: "#176a2b" },
  { tag: tags.attributeName, color: "#6f42c1" },
]);

// Monokai
const monokaiHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#ff4d87" },
  { tag: tags.comment, color: "#a6a18c", fontStyle: "italic" },
  { tag: tags.string, color: "#e6db74" },
  { tag: tags.number, color: "#ae81ff" },
  { tag: tags.bool, color: "#ae81ff" },
  { tag: tags.null, color: "#ae81ff" },
  { tag: tags.function(tags.variableName), color: "#a6e22e" },
  { tag: tags.definition(tags.variableName), color: "#ff4d87" },
  { tag: tags.typeName, color: "#a6e22e" },
  { tag: tags.propertyName, color: "#a6e22e" },
  { tag: tags.operator, color: "#ff4d87" },
  { tag: tags.punctuation, color: "#f8f8f2" },
  { tag: tags.className, color: "#a6e22e" },
  { tag: tags.regexp, color: "#e6db74" },
  { tag: tags.tagName, color: "#ff4d87" },
  { tag: tags.attributeName, color: "#a6e22e" },
  { tag: tags.variableName, color: "#f8f8f2" },
  { tag: tags.atom, color: "#ae81ff" },
  { tag: tags.meta, color: "#f8f8f2" },
  { tag: tags.self, color: "#ff4d87" },
]);

// Solarized Dark
const solarizedDarkHighlight = HighlightStyle.define([
  { tag: tags.keyword, color: "#859900" },
  { tag: tags.comment, color: "#8c9fa6", fontStyle: "italic" },
  { tag: tags.string, color: "#2aa198" },
  { tag: tags.number, color: "#e86ca5" },
  { tag: tags.bool, color: "#e86ca5" },
  { tag: tags.null, color: "#e86ca5" },
  { tag: tags.function(tags.variableName), color: "#419de2" },
  { tag: tags.definition(tags.variableName), color: "#e5794a" },
  { tag: tags.typeName, color: "#b58900" },
  { tag: tags.propertyName, color: "#419de2" },
  { tag: tags.operator, color: "#859900" },
  { tag: tags.punctuation, color: "#839496" },
  { tag: tags.className, color: "#b58900" },
  { tag: tags.regexp, color: "#f36461" },
  { tag: tags.tagName, color: "#419de2" },
  { tag: tags.attributeName, color: "#b58900" },
  { tag: tags.variableName, color: "#839496" },
  { tag: tags.atom, color: "#e86ca5" },
  { tag: tags.meta, color: "#839496" },
  { tag: tags.self, color: "#e5794a" },
]);

const syntaxHighlightById: Record<
  SyntaxThemeId,
  ReturnType<typeof HighlightStyle.define>
> = {
  "one-dark": oneDarkHighlight,
  "one-light": oneLightHighlight,
  dracula: draculaHighlight,
  "github-light": githubLightHighlight,
  monokai: monokaiHighlight,
  "solarized-dark": solarizedDarkHighlight,
};

/** Full editor theme: UI (light/dark) + syntax highlighting. */
export function getEditorTheme(
  uiTheme: UiTheme,
  syntaxThemeId: SyntaxThemeId,
): Extension[] {
  const isDark = uiTheme === "dark";
  const highlight = syntaxHighlightById[syntaxThemeId];
  return [baseEditorTheme(isDark), syntaxHighlighting(highlight)];
}
