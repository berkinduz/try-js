import { useCallback, useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import { SYNTAX_THEMES, type SyntaxThemeId } from "../../data/themes";
import { mode, setSyntaxTheme, syntaxTheme } from "../../state/editor";
import { trackSupportClick } from "../../utils/analytics";
import { ExternalArrow } from "../Snippets/ExternalArrow";
import {
  automaticSuggestions, autoRunEnabled, clearConsoleOnRun, cursorBlink, cursorShape, editorFont, EDITOR_FONTS,
  setAutomaticSuggestions, setAutoRunEnabled, setCursorBlink, setCursorShape, setEditorFont, setVimEnabled, vimEnabled,
  setClearConsoleOnRun,
  type CursorShape, type EditorFontId,
} from "../../state/settings";
import "./Settings.css";

export function Settings() {
  const id = useId();
  const titleId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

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

  return <>
    <button ref={trigger} type="button" class="ui-button ui-button--quiet toolbar__settings" title="Settings"
      aria-label="Settings" aria-haspopup="dialog" aria-expanded={open} popovertarget={id}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M9.7 4.8 10.5 2h3l.8 2.8 1.8 1 2.8-.7 1.5 2.6-2 2.2v2.2l2 2.2-1.5 2.6-2.8-.7-1.8 1-.8 2.8h-3l-.8-2.8-1.8-1-2.8.7-1.5-2.6 2-2.2V9.9l-2-2.2 1.5-2.6 2.8.7z" transform="translate(0 1)" />
      </svg>
    </button>
    <div ref={panel} id={id} class="settings-panel" popover="auto" role="dialog" aria-labelledby={titleId}
      onToggle={event => setOpen(event.newState === "open")}>
      <header class="settings-panel__header">
        <h2 id={titleId}>Settings</h2>
        <button type="button" class="ui-button ui-button--quiet settings-panel__close"
          onClick={dismiss} title="Close settings" aria-label="Close settings" autoFocus>
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
            <path d="m4 4 8 8m0-8-8 8" />
          </svg>
        </button>
      </header>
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
      <footer class="settings-panel__footer">
        <a class="settings-panel__support" href="https://buymeacoffee.com/berkinduz" target="_blank"
          rel="noopener noreferrer" onClick={() => trackSupportClick("settings")}>
          <span class="settings-panel__coffee" aria-hidden="true">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 8h1a3 3 0 0 1 0 6h-1M3 8h15v7a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM7 2v3m4-3v3m4-3v3" />
            </svg>
          </span>
          <span>Buy Me a Coffee</span>
          <ExternalArrow />
        </a>
      </footer>
    </div>
  </>;
}
