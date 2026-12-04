import { useCallback, useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import { SYNTAX_THEMES, type SyntaxThemeId } from "../../data/themes";
import { mode, setSyntaxTheme, syntaxTheme } from "../../state/editor";
import { trackSupportClick } from "../../utils/analytics";
import { MOBILE_BREAKPOINT } from "../../utils/constants";
import { modifierLabel } from "../../hooks/useKeyboard";
import { formatShortcutLabel } from "../Editor/formatting";
import { ExternalArrow } from "../Snippets/ExternalArrow";
import {
  automaticSuggestions, autoRunEnabled, clearConsoleOnRun, cursorBlink, cursorShape, editorFont, EDITOR_FONTS,
  setAutomaticSuggestions, setAutoRunEnabled, setCursorBlink, setCursorShape, setEditorFont, setVimEnabled, vimEnabled,
  setClearConsoleOnRun,
  type CursorShape, type EditorFontId,
} from "../../state/settings";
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
    // WebKit can leave focus on the document after a checkbox is clicked.
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || !panel.current?.matches(":popover-open")) return;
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
    <div ref={panel} id={id} class="settings-panel" popover="auto" role="dialog" aria-labelledby={titleId}
      onToggle={event => {
        const visible = event.newState === "open";
        setOpen(visible);
        if (!visible) setView("settings");
      }}>
      <header class="settings-panel__header">
        <h2 id={titleId}>{title}</h2>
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

function SettingsControls() {
  return <>
    <fieldset>
      <legend>Appearance</legend>
      <label class="settings-panel__row"><span>Syntax theme</span>
        <select value={syntaxTheme.value} onChange={event => setSyntaxTheme(event.currentTarget.value as SyntaxThemeId)}>
          {(["light", "dark"] as const).map(uiMode => <optgroup key={uiMode} label={uiMode === "light" ? "Light" : "Dark"}>
            {SYNTAX_THEMES.filter(theme => theme.mode === uiMode).map(theme => <option key={theme.id} value={theme.id}>{theme.label}</option>)}
          </optgroup>)}
        </select>
      </label>
      <label class="settings-panel__row"><span>Editor font</span>
        <select value={editorFont.value} onChange={event => setEditorFont(event.currentTarget.value as EditorFontId)}>
          {EDITOR_FONTS.map(font => <option key={font.id} value={font.id}>{font.label}</option>)}
        </select>
      </label>
      <label class="settings-panel__row">
        <span>Cursor shape{vimEnabled.value && <small>Vim uses its own cursor shape.</small>}</span>
        <select aria-label="Cursor shape" value={cursorShape.value} disabled={vimEnabled.value}
          onChange={event => setCursorShape(event.currentTarget.value as CursorShape)}>
          <option value="line">Line</option>
          <option value="block">Block</option>
          <option value="underline">Underline</option>
        </select>
      </label>
      <label class="settings-panel__row"><span>Blink cursor</span>
        <input type="checkbox" checked={cursorBlink.value} onChange={event => setCursorBlink(event.currentTarget.checked)} />
      </label>
    </fieldset>
    <fieldset>
      <legend>Editing</legend>
      <label class="settings-panel__row"><span>Automatic suggestions</span>
        <input type="checkbox" checked={automaticSuggestions.value} onChange={event => setAutomaticSuggestions(event.currentTarget.checked)} />
      </label>
      <label class="settings-panel__row"><span>Vim keybindings</span>
        <input type="checkbox" checked={vimEnabled.value} onChange={event => setVimEnabled(event.currentTarget.checked)} />
      </label>
      {mode.value === "js" && <label class="settings-panel__row"><span>Run automatically</span>
        <input type="checkbox" checked={autoRunEnabled.value} onChange={event => setAutoRunEnabled(event.currentTarget.checked)} />
      </label>}
    </fieldset>
    <fieldset>
      <legend>Console</legend>
      <label class="settings-panel__row"><span>Clear console on run</span>
        <input type="checkbox" checked={clearConsoleOnRun.value} onChange={event => setClearConsoleOnRun(event.currentTarget.checked)} />
      </label>
    </fieldset>
  </>;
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
