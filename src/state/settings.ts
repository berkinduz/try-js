import { batch, computed, effect, signal } from "@preact/signals";
import { SYNTAX_THEMES, SYNTAX_THEME_KEY, type SyntaxThemeId, type SyntaxThemePreference } from "../data/themes";
import { AUTO_RUN_DELAY, DEFAULT_SPLIT_RATIO } from "../utils/constants";
import { trackEvent } from "../utils/analytics";
import { readLocal, writeLocal } from "../utils/storage";
import { setInterfaceTheme, theme } from "./interface-theme";

export { interfaceTheme, setInterfaceTheme } from "./interface-theme";
export type { InterfaceTheme } from "../data/themes";

export type EditorFontId = "geist-mono" | "fira-code" | "jetbrains-mono";
export type CursorShape = "line" | "block" | "underline";
export type EditorTabSize = 2 | 4;

const defaults = {
  autoRunEnabled: true,
  clearConsoleOnRun: true,
  automaticSuggestions: true,
  editorFont: "geist-mono",
  editorFontSize: 14,
  lineWrapping: false,
  tabSize: 2,
  vimEnabled: false,
  cursorShape: "line",
  cursorBlink: true,
  syntaxTheme: "auto",
  interfaceTheme: "system",
} as const;

export const EDITOR_FONTS: { id: EditorFontId; label: string; fontFamily: string }[] = [
  { id: "geist-mono", label: "Geist Mono", fontFamily: '"Geist Mono", monospace' },
  { id: "fira-code", label: "Fira Code", fontFamily: '"Fira Code", monospace' },
  { id: "jetbrains-mono", label: "JetBrains Mono", fontFamily: '"JetBrains Mono", monospace' },
];

function loadSetting<T>(key: string, fallback: T): T {
  try {
    const stored = readLocal(`jspark:${key}`);
    if (stored === null) return fallback;
    return JSON.parse(stored) as T;
  } catch {
    return fallback;
  }
}

function saveSetting(key: string, value: unknown) {
  writeLocal(`jspark:${key}`, JSON.stringify(value));
}

const validEditorFontIds = new Set(EDITOR_FONTS.map((f) => f.id));
function loadEditorFont(): EditorFontId {
  let stored = readLocal("jspark:editorFont");
  try { stored = JSON.parse(stored ?? "null") ?? stored; } catch { /* Legacy unquoted font IDs. */ }
  if (stored && validEditorFontIds.has(stored as EditorFontId)) return stored as EditorFontId;
  return defaults.editorFont;
}

function loadSyntaxTheme(): SyntaxThemePreference {
  const stored = readLocal(SYNTAX_THEME_KEY);
  return SYNTAX_THEMES.find((option) => option.id === stored)?.id ?? defaults.syntaxTheme;
}

function fontSizePreference(size: number): number {
  return Number.isInteger(size) && size >= 12 && size <= 18 ? size : defaults.editorFontSize;
}

export const autoRunDelay = signal<number>(loadSetting("autoRunDelay", AUTO_RUN_DELAY));
export const autoRunEnabled = signal(loadSetting<boolean>("autoRunEnabled", defaults.autoRunEnabled) !== false);
export const clearConsoleOnRun = signal(loadSetting<boolean>("clearConsoleOnRun", defaults.clearConsoleOnRun) !== false);
export const automaticSuggestions = signal(loadSetting<boolean>("automaticSuggestions", defaults.automaticSuggestions) !== false);
export const splitRatio = signal<number>(loadSetting("splitRatio", DEFAULT_SPLIT_RATIO));
export const editorFont = signal<EditorFontId>(loadEditorFont());
export const editorFontSize = signal(fontSizePreference(loadSetting<number>("editorFontSize", defaults.editorFontSize)));
export const lineWrapping = signal(loadSetting<boolean>("lineWrapping", defaults.lineWrapping) === true);
export const tabSize = signal<EditorTabSize>(loadSetting<number>("tabSize", defaults.tabSize) === 4 ? 4 : defaults.tabSize);
export const vimEnabled = signal(loadSetting<boolean>("vimEnabled", defaults.vimEnabled) === true);
const storedCursor = loadSetting<CursorShape>("cursorShape", defaults.cursorShape);
export const cursorShape = signal<CursorShape>(storedCursor === "block" || storedCursor === "underline" ? storedCursor : defaults.cursorShape);
export const cursorBlink = signal(loadSetting<boolean>("cursorBlink", defaults.cursorBlink) !== false);
export const syntaxThemePreference = signal<SyntaxThemePreference>(loadSyntaxTheme());
export const syntaxTheme = computed<SyntaxThemeId>(() => {
  const preference = syntaxThemePreference.value;
  if (preference !== "auto") return preference;
  return theme.value === "light" ? "one-light" : "one-dark";
});

export function setAutoRunEnabled(enabled: boolean) {
  autoRunEnabled.value = enabled;
  saveSetting("autoRunEnabled", enabled);
}

export function setClearConsoleOnRun(enabled: boolean) {
  clearConsoleOnRun.value = enabled;
  saveSetting("clearConsoleOnRun", enabled);
}

export function setAutomaticSuggestions(enabled: boolean) {
  automaticSuggestions.value = enabled;
  saveSetting("automaticSuggestions", enabled);
}

export function setCursorShape(shape: CursorShape) {
  cursorShape.value = shape;
  saveSetting("cursorShape", shape);
}

export function setCursorBlink(enabled: boolean) {
  cursorBlink.value = enabled;
  saveSetting("cursorBlink", enabled);
}

export function setVimEnabled(enabled: boolean) {
  vimEnabled.value = enabled;
  saveSetting("vimEnabled", enabled);
  trackEvent("editor_keymap_change", { keymap: enabled ? "vim" : "standard" });
}

export function setEditorFontSize(size: number) {
  editorFontSize.value = fontSizePreference(size);
  saveSetting("editorFontSize", editorFontSize.value);
}

export function setLineWrapping(enabled: boolean) {
  lineWrapping.value = enabled;
  saveSetting("lineWrapping", enabled);
}

export function setTabSize(size: EditorTabSize) {
  tabSize.value = size;
  saveSetting("tabSize", size);
}

export function setSyntaxTheme(preference: SyntaxThemePreference) {
  trackEvent("theme_change", { theme: preference });
  syntaxThemePreference.value = preference;
  writeLocal(SYNTAX_THEME_KEY, preference);
}

if (typeof document !== "undefined") {
  effect(() => {
    const { dataset, style } = document.documentElement;
    const font = EDITOR_FONTS.find((option) => option.id === editorFont.value);
    if (font) style.setProperty("--editor-font", font.fontFamily);
    style.setProperty("--editor-font-size", `${editorFontSize.value}px`);
    dataset.cursorShape = cursorShape.value;
    dataset.cursorBlink = cursorBlink.value ? "on" : "off";
  });
}

export function setSplitRatio(val: number) {
  splitRatio.value = val;
  saveSetting("splitRatio", val);
}

export function setEditorFont(id: EditorFontId) {
  trackEvent("font_change", { font: id });
  editorFont.value = id;
  writeLocal("jspark:editorFont", id);
}

export function resetSettings() {
  batch(() => {
    setInterfaceTheme(defaults.interfaceTheme);
    setSyntaxTheme(defaults.syntaxTheme);
    setEditorFont(defaults.editorFont);
    setEditorFontSize(defaults.editorFontSize);
    setCursorShape(defaults.cursorShape);
    setCursorBlink(defaults.cursorBlink);
    setLineWrapping(defaults.lineWrapping);
    setTabSize(defaults.tabSize);
    setVimEnabled(defaults.vimEnabled);
    setAutomaticSuggestions(defaults.automaticSuggestions);
    setAutoRunEnabled(defaults.autoRunEnabled);
    setClearConsoleOnRun(defaults.clearConsoleOnRun);
  });
}
