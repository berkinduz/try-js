import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags } from "@lezer/highlight";
import type { Extension } from "@codemirror/state";

import { getUiModeForSyntax, type SyntaxThemeId, type UiTheme } from "../../data/themes";
import "./syntax-tokens.css";

function diagnosticUnderline(color: string, style: "wavy" | "dotted" = "wavy") {
  return {
    backgroundImage: "none",
    textDecoration: `underline ${style} ${color}`,
    textDecorationThickness: "1.5px",
    textUnderlineOffset: "3px",
  };
}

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
        fontSize: "var(--editor-font-size)",
        padding: "var(--space-3) 0",
        caretColor: "var(--editor-fg)",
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
      ".cm-lintRange-error": diagnosticUnderline("var(--editor-error)"),
      ".cm-lintRange-warning": diagnosticUnderline("var(--editor-warning)"),
      ".cm-lintRange-info, .cm-lintRange-hint": diagnosticUnderline("var(--editor-gutter-fg)", "dotted"),
      ".cm-lintRange-active": { backgroundColor: "var(--editor-selection)" },
      ".cm-lintPoint-error::after": { borderBottomColor: "var(--editor-error)" },
      ".cm-lintPoint-warning::after": { borderBottomColor: "var(--editor-warning)" },
      ".cm-diagnostic-error": { borderLeftColor: "var(--error)" },
      ".cm-diagnostic-warning": { borderLeftColor: "var(--warning)" },
      ".cm-diagnostic-info, .cm-diagnostic-hint": { borderLeftColor: "var(--text-muted)" },
      ".cm-lint-marker-error, .cm-lint-marker-warning, .cm-lint-marker-info": {
        content: "normal",
        display: "grid",
        placeItems: "center",
      },
      ".cm-lint-marker-error::after, .cm-lint-marker-warning::after, .cm-lint-marker-info::after": {
        content: '""',
        width: "7px",
        height: "7px",
      },
      ".cm-lint-marker-error::after": { background: "var(--editor-error)", borderRadius: "var(--radius-pill)" },
      ".cm-lint-marker-warning::after": { background: "var(--editor-warning)", clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)" },
      ".cm-lint-marker-info::after": { border: "1px solid var(--editor-gutter-fg)", borderRadius: "var(--radius-pill)" },
      ".cm-panel.cm-panel-lint ul [aria-selected], .cm-panel.cm-panel-lint ul:focus [aria-selected]": {
        backgroundColor: "var(--bg-tertiary)",
        color: "var(--text-primary)",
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
      ".cm-selectionMatch": {
        backgroundColor: "var(--editor-selection)",
      },
      ".cm-cursor": {
        borderLeftColor: "var(--editor-fg)",
      },
      "&.cm-focused .cm-matchingBracket": {
        backgroundColor: "var(--editor-bracket-match)",
        outline: "1px solid color-mix(in srgb, var(--editor-fg) 38%, transparent)",
        borderRadius: "2px",
      },
      "&.cm-focused .cm-nonmatchingBracket": {
        backgroundColor: "color-mix(in srgb, var(--editor-error) 16%, transparent)",
      },
      ".cm-searchMatch, .cm-searchMatch-selected": { backgroundColor: "var(--editor-selection)" },
      ".cm-searchMatch-selected": { outline: "1px solid var(--editor-gutter-fg)" },
      ".cm-specialChar": { color: "var(--editor-error)" },
      ".cm-tooltip": {
        backgroundColor: "var(--bg-secondary)",
        border: "1px solid var(--border)",
        color: "var(--text-primary)",
        borderRadius: "var(--radius-control)",
        boxShadow: "var(--shadow-popover)",
      },
      ".cm-tooltip-autocomplete": {
        minWidth: "min(220px, calc(100vw - var(--space-6)))",
        width: "max-content",
        maxWidth: "min(420px, calc(100vw - var(--space-6)))",
      },
      ".cm-tooltip.cm-tooltip-autocomplete > ul": {
        fontFamily: "var(--editor-font)",
        fontSize: "var(--text-ui)",
        minWidth: "0",
        height: "auto",
        maxHeight: "var(--completion-max-height)",
      },
      ".cm-tooltip-autocomplete ul li": {
        padding: "3px 8px",
        display: "flex",
        alignItems: "center",
        gap: "6px",
      },
      ".cm-tooltip-autocomplete ul li[aria-selected]": {
        backgroundColor: "color-mix(in srgb, var(--text-primary) 12%, transparent)",
        color: "var(--text-primary)",
      },
      ".cm-tooltip-autocomplete .cm-completionLabel": {
        flex: "1 1 auto",
        minWidth: "0",
        whiteSpace: "normal",
        overflowWrap: "anywhere",
      },
      ".cm-tooltip-autocomplete .cm-completionDetail": {
        flex: "0 1 auto",
        minWidth: "0",
        fontSize: "var(--text-sm)",
        fontStyle: "italic",
        marginLeft: "auto",
        whiteSpace: "normal",
        overflowWrap: "anywhere",
      },
      ".cm-tooltip-autocomplete > .cm-tooltip.cm-completionInfo": {
        position: "static",
        width: "auto",
        maxWidth: "none",
        maxHeight: "min(10rem, 25vh)",
        overflowY: "auto",
        padding: "var(--space-2) var(--space-3)",
        border: "0",
        borderTop: "1px solid var(--border)",
        borderRadius: "0",
        boxShadow: "none",
        backgroundColor: "transparent",
        fontFamily: "var(--editor-font)",
        fontSize: "var(--text-sm)",
        lineHeight: "var(--leading-body)",
        whiteSpace: "pre-wrap",
        overflowWrap: "anywhere",
      },
      ".cm-completionSignature": {
        display: "block",
        marginBottom: "var(--space-1)",
        font: "inherit",
        color: "var(--text-primary)",
      },
      ".cm-completionDescription": {
        color: "var(--text-secondary)",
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
        color: "var(--text-secondary)",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-function::after, .cm-tooltip-autocomplete .cm-completionIcon-method::after": {
        content: "'ƒ'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-variable::after": {
        content: "'x'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-property::after": {
        content: "'●'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-keyword::after": {
        content: "'K'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-type::after": {
        content: "'T'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-class::after": {
        content: "'C'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-enum::after": {
        content: "'E'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-namespace::after": {
        content: "'N'",
      },
      ".cm-tooltip-autocomplete .cm-completionIcon-text::after": {
        content: "'\"'",
      },
      // Snippet icon (snippet type from @codemirror/autocomplete does not have a default icon)
      ".cm-completion-snippet .cm-completionIcon::after": {
        content: "'⟩'",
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
        color: "var(--text-primary)",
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

function tokenForeground(name: string) {
  // Highlight pseudo-elements inherit this property from the syntax mark itself.
  return {
    "--editor-token-fg": `var(--code-${name}, var(--editor-fg))`,
    color: "var(--editor-token-fg)",
  };
}

const syntaxHighlight = syntaxHighlighting(HighlightStyle.define([
  { tag: tags.keyword, ...tokenForeground("keyword") },
  { tag: tags.comment, ...tokenForeground("comment"), fontStyle: "italic" },
  { tag: tags.string, ...tokenForeground("string") },
  { tag: tags.number, ...tokenForeground("number") },
  { tag: tags.bool, ...tokenForeground("bool") },
  { tag: tags.null, ...tokenForeground("null") },
  { tag: tags.function(tags.variableName), ...tokenForeground("function") },
  { tag: tags.definition(tags.variableName), ...tokenForeground("definition") },
  { tag: tags.typeName, ...tokenForeground("type-name") },
  { tag: tags.propertyName, ...tokenForeground("property-name") },
  { tag: tags.operator, ...tokenForeground("operator") },
  { tag: tags.punctuation, ...tokenForeground("punctuation") },
  { tag: tags.className, ...tokenForeground("class-name") },
  { tag: tags.regexp, ...tokenForeground("regexp") },
  { tag: tags.tagName, ...tokenForeground("tag-name") },
  { tag: tags.attributeName, ...tokenForeground("attribute-name") },
  { tag: tags.variableName, ...tokenForeground("variable-name") },
  { tag: tags.atom, ...tokenForeground("atom") },
  { tag: tags.meta, ...tokenForeground("meta") },
  { tag: tags.self, ...tokenForeground("self") },
]));

const lightEditorTheme = baseEditorTheme(false);
const darkEditorTheme = baseEditorTheme(true);

export function getEditorTheme(uiTheme: UiTheme, syntaxThemeId: SyntaxThemeId): Extension[] {
  return [
    uiTheme === "dark" ? darkEditorTheme : lightEditorTheme,
    EditorView.editorAttributes.of({
      "data-syntax-theme": syntaxThemeId,
      "data-syntax-mode": getUiModeForSyntax(syntaxThemeId),
    }),
    syntaxHighlight,
  ];
}
