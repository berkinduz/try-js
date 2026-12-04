import { useCallback, useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import { SYNTAX_THEME_GROUPS, type SyntaxThemePreference } from "../../data/themes";
import { trackSupportClick } from "../../utils/analytics";
import { MOBILE_BREAKPOINT } from "../../utils/constants";
import { modifierLabel } from "../../hooks/useKeyboard";
import { formatShortcutLabel } from "../Editor/formatting";
import { ExternalArrow } from "../Snippets/ExternalArrow";
import {
  automaticSuggestions, autoRunEnabled, clearConsoleOnRun, cursorBlink, cursorShape, editorFont, editorFontSize,
  EDITOR_FONTS, interfaceTheme, lineWrapping, resetSettings, syntaxThemePreference, tabSize,
  setAutomaticSuggestions, setAutoRunEnabled, setCursorBlink, setCursorShape, setEditorFont, setVimEnabled, vimEnabled,
  setClearConsoleOnRun, setEditorFontSize, setInterfaceTheme, setLineWrapping, setSyntaxTheme, setTabSize,
} from "../../state/settings";
import { SettingsSelect } from "./SettingsSelect";
import "./Settings.css";

const panelTitles = { settings: "Settings", help: "Help", shortcuts: "Keyboard shortcuts" } as const;
type PanelView = keyof typeof panelTitles;

export function Settings() {
  const id = useId();
  const titleId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const shortcutsTab = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<PanelView>("settings");
  const title = panelTitles[view];

  const dismiss = useCallback(() => {
    panel.current?.hidePopover();
    trigger.current?.focus();
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    // A focused select handles its own Escape before Escape can close Settings.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || !panel.current?.matches(":popover-open")) return;
      if (event.target instanceof Element && event.target.closest('[role="combobox"][aria-expanded="true"]')) return;
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    };
    document.addEventListener("keydown", escape, true);
    return () => document.removeEventListener("keydown", escape, true);
  }, [open, dismiss]);

  useLayoutEffect(() => {
    if (view !== "shortcuts") return;
    const mobile = window.matchMedia(`(width < ${MOBILE_BREAKPOINT}px)`);
    const hideShortcuts = () => {
      if (mobile.matches) setView("help");
    };
    mobile.addEventListener("change", hideShortcuts);
    return () => mobile.removeEventListener("change", hideShortcuts);
  }, [view]);

  return <>
    <button ref={trigger} type="button" class="ui-button ui-button--quiet toolbar__settings" title="Settings"
      aria-label="Settings" aria-haspopup="dialog" aria-expanded={open} popovertarget={id}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M9.7 4.8 10.5 2h3l.8 2.8 1.8 1 2.8-.7 1.5 2.6-2 2.2v2.2l2 2.2-1.5 2.6-2.8-.7-1.8 1-.8 2.8h-3l-.8-2.8-1.8-1-2.8.7-1.5-2.6 2-2.2V9.9l-2-2.2 1.5-2.6 2.8.7z" transform="translate(0 1)" />
      </svg>
    </button>
    <div ref={panel} id={id} class="settings-panel surface-panel" popover="auto" role="dialog" aria-labelledby={titleId}
      onBeforeToggle={event => {
        const visible = event.newState === "open";
        setOpen(visible);
        if (!visible) setView("settings");
      }}>
      <header class="settings-panel__header">
        <h2 class="surface-panel__title" id={titleId}>{title}</h2>
        <button type="button" class="ui-button ui-button--quiet settings-panel__close"
          onClick={dismiss} title={`Close ${title.toLowerCase()}`} aria-label={`Close ${title.toLowerCase()}`} autoFocus>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </header>
      <nav class="settings-panel__views" aria-label="Settings views">
        <button type="button" class="ui-button ui-button--quiet"
          aria-pressed={view === "settings"} onClick={() => setView("settings")}>Preferences</button>
        <button type="button" class="ui-button ui-button--quiet"
          aria-pressed={view === "help"} onClick={() => setView("help")}>Help</button>
        <button ref={shortcutsTab} type="button" class="ui-button ui-button--quiet settings-panel__desktop"
          aria-label="Keyboard shortcuts" aria-pressed={view === "shortcuts"} onClick={() => setView("shortcuts")}>Shortcuts</button>
      </nav>
      {view === "settings" && <SettingsControls />}
      {view === "help" && <Help openShortcuts={() => {
        setView("shortcuts");
        shortcutsTab.current?.focus();
      }} />}
      {view === "shortcuts" && <Shortcuts />}
    </div>
  </>;
}

const interfaceThemes = [{ options: [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
] }] as const;
const syntaxThemes = [
  { options: [{ value: "auto" as const, label: "Auto" }] },
  ...SYNTAX_THEME_GROUPS.map(({ label, themes }) => (
    { label, options: themes.map(({ id, label }) => ({ value: id, label })) }
  )),
];
const editorFonts = [{ options: EDITOR_FONTS.map(({ id, label }) => ({ value: id, label })) }];
const fontSizes = [{ options: Array.from({ length: 7 }, (_, index) => {
  const size = 12 + index;
  return { value: size, label: `${size} px` };
}) }];
const cursorShapes = [{ options: [
  { value: "line", label: "Line" },
  { value: "block", label: "Block" },
  { value: "underline", label: "Underline" },
] }] as const;
const tabSizes = [{ options: [
  { value: 2, label: "2 spaces" },
  { value: 4, label: "4 spaces" },
] }] as const;

function SettingsControls() {
  return <>
    <fieldset>
      <legend>Appearance</legend>
      <SettingsSelect label="Interface theme" value={interfaceTheme.value} choices={interfaceThemes} onChange={setInterfaceTheme} />
      <SettingsSelect<SyntaxThemePreference> label="Syntax theme" value={syntaxThemePreference.value} choices={syntaxThemes} onChange={setSyntaxTheme} />
      <SettingsSelect label="Editor font" value={editorFont.value} choices={editorFonts} onChange={setEditorFont} />
      <SettingsSelect label="Editor font size" value={editorFontSize.value} choices={fontSizes} onChange={setEditorFontSize} />
      <SettingsSelect label="Cursor shape" value={cursorShape.value} choices={cursorShapes} onChange={setCursorShape}
        disabled={vimEnabled.value} description={vimEnabled.value ? "Vim uses its own cursor shape." : undefined} />
      <SettingSwitch label="Blink cursor" checked={cursorBlink.value} onChange={setCursorBlink} />
    </fieldset>
    <fieldset>
      <legend>Editing</legend>
      <SettingSwitch label="Line wrapping" checked={lineWrapping.value} onChange={setLineWrapping} />
      <SettingsSelect label="Tab size" value={tabSize.value} choices={tabSizes} onChange={setTabSize} />
      <SettingSwitch label="Automatic suggestions" checked={automaticSuggestions.value} onChange={setAutomaticSuggestions} />
      <SettingSwitch label="Vim keybindings" checked={vimEnabled.value} onChange={setVimEnabled} />
      <SettingSwitch label="Run automatically" checked={autoRunEnabled.value} onChange={setAutoRunEnabled} />
    </fieldset>
    <fieldset>
      <legend>Console</legend>
      <SettingSwitch label="Clear console on run" checked={clearConsoleOnRun.value} onChange={setClearConsoleOnRun} />
    </fieldset>
    <button class="settings-panel__reset" type="button" onClick={resetSettings}>Reset to defaults</button>
  </>;
}

function SettingSwitch({ label, checked, onChange }: {
  label: string; checked: boolean; onChange: (checked: boolean) => void;
}) {
  return <label class="settings-panel__row settings-panel__switch-row">
    <span>{label}</span>
    <input class="ui-switch" type="checkbox" role="switch" checked={checked}
      onChange={event => onChange(event.currentTarget.checked)} />
  </label>;
}

function Help({ openShortcuts }: { openShortcuts: () => void }) {
  return <section class="settings-help">
    <h3>Getting started</h3>
    <ol>
      <li>Choose a mode, then write code or load an example.</li>
      <li>See what happens in the console or preview as you edit.</li>
      <li>Use My playgrounds to keep a copy, or Share to send a link.</li>
    </ol>
    <nav class="settings-help__links" aria-label="TryJS resources">
      <a href="/snippets">Examples</a>
      <a href="/features">Features</a>
      <a href="https://github.com/berkinduz/try-js" target="_blank" rel="noopener noreferrer">GitHub <ExternalArrow /></a>
      <button class="settings-panel__desktop" type="button" onClick={openShortcuts}>Shortcuts</button>
      <a href="https://buymeacoffee.com/berkinduz" target="_blank" rel="noopener noreferrer"
        onClick={() => trackSupportClick("help")}>Buy Me a Coffee <ExternalArrow /></a>
    </nav>
  </section>;
}

function Shortcuts() {
  const shortcuts = [
    [`${modifierLabel}+Enter`, "Run code"],
    [`${modifierLabel}+L`, "Clear console"],
    [`${modifierLabel}+S`, "Save playground"],
    [`${modifierLabel}+Shift+C`, "Copy code"],
    [formatShortcutLabel, "Format code"],
    ["Ctrl+Space", "Show suggestions"],
    ["Tab", "Accept a suggestion"],
    ["Esc, then Tab", "Leave editor"],
  ];
  return <dl class="settings-shortcuts">
    {shortcuts.map(([keys, action]) => <div key={action}>
      <dt>{action}</dt>
      <dd><kbd>{keys}</kbd></dd>
    </div>)}
  </dl>;
}
