import { useLayoutEffect, useId, useRef, useState } from "preact/hooks";
import { executionTime, isRunning } from "../../state/console";
import { syntaxTheme, setSyntaxTheme, mode } from "../../state/editor";
import { editorFont, setEditorFont, EDITOR_FONTS, vimEnabled, setVimEnabled } from "../../state/settings";
import type { EditorFontId } from "../../state/settings";
import { SYNTAX_THEMES, type SyntaxThemeId } from "../../data/themes";
import { openGallery } from "../Gallery/gallery-state";
import { formatShortcutLabel } from "../Editor/formatting";
import { modifierLabel } from "../../hooks/useKeyboard";
import { UsageFeedback } from "./UsageFeedback";
import "./StatusBar.css";

export function StatusBar() {
  const [panel, setPanel] = useState<"help" | "shortcuts" | null>(null);
  const helpId = useId();
  const shortcutsId = useId();
  const helpRef = useRef<HTMLButtonElement>(null);
  const shortcutsRef = useRef<HTMLButtonElement>(null);
  const isScript = mode.value === "js";
  const time = executionTime.value;
  const elapsed = isScript && !isRunning.value && time !== null
    ? time < 1 ? "<1 ms" : `${Math.round(time)} ms` : "";
  const shortcuts = [
    ...(isScript ? [[`${modifierLabel}+Enter`, "Run code"]] : []),
    [`${modifierLabel}+L`, "Clear console"],
    [`${modifierLabel}+S`, "Save playground"],
    [formatShortcutLabel, "Format code"],
    ["Esc, then Tab", "Leave editor"],
  ];

  useLayoutEffect(() => {
    if (!panel) return;
    const trigger = panel === "help" ? helpRef.current : shortcutsRef.current;
    const outside = (event: PointerEvent | FocusEvent) => {
      if (!trigger?.parentElement?.contains(event.target as Node)) setPanel(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setPanel(null);
      trigger?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);

  return <footer class="statusbar" aria-label="Workspace settings">
    <div class="statusbar__left">
      <div class="statusbar__disclosure">
        <button type="button" ref={helpRef} class="statusbar__control statusbar__help-btn"
          aria-expanded={panel === "help"} aria-controls={panel === "help" ? helpId : undefined}
          onClick={() => setPanel(panel === "help" ? null : "help")}>Help</button>
        {panel === "help" && <section id={helpId} class="statusbar__panel" aria-label="Quick guide">
          <strong>Quick guide</strong>
          <ul>
            <li>Type or paste code. The console or preview updates automatically.</li>
            <li>Press Escape, then Tab to move focus out of the editor.</li>
            <li>Use a package name in an import to try a browser-compatible npm package.</li>
            <li><b>My playgrounds</b> stores named copies in this browser. Use JSON to keep a backup.</li>
            <li><b>Share</b> copies a link, embed code, or downloads the current playground.</li>
          </ul>
          <a href="/features">Explore all features →</a>
        </section>}
      </div>
      <div class="statusbar__disclosure">
        <button type="button" ref={shortcutsRef} class="statusbar__control statusbar__shortcut-btn"
          aria-label="Keyboard shortcuts" aria-expanded={panel === "shortcuts"}
          aria-controls={panel === "shortcuts" ? shortcutsId : undefined}
          onClick={() => setPanel(panel === "shortcuts" ? null : "shortcuts")}>Shortcuts</button>
        {panel === "shortcuts" && <section id={shortcutsId} class="statusbar__panel" aria-label="Keyboard shortcuts">
          <dl>
            {shortcuts.map(([keys, action]) => <div key={action}>
              <dt>{action}</dt>
              <dd><kbd>{keys}</kbd></dd>
            </div>)}
          </dl>
        </section>}
      </div>
      <button type="button" class="statusbar__control statusbar__mobile-examples"
        aria-label="Browse examples" aria-haspopup="dialog" onClick={openGallery}>Examples</button>
      <UsageFeedback />
    </div>
    <div class="statusbar__right">
      {isScript && <span class="statusbar__elapsed" aria-label={elapsed ? `Execution time ${elapsed}` : undefined}>{elapsed}</span>}
      <div class="statusbar__appearance">
        <button type="button" class="statusbar__control statusbar__vim-btn"
          aria-label="Vim mode" aria-pressed={vimEnabled.value}
          title={vimEnabled.value ? "Vim is on. Press i to edit, Escape for normal mode." : "Use Vim keybindings"}
          onClick={() => setVimEnabled(!vimEnabled.value)}>Vim</button>
        <label class="statusbar__setting"><span>Font</span>
          <select class="statusbar__select" value={editorFont.value} title="Editor font" aria-label="Editor font"
            onChange={event => setEditorFont(event.currentTarget.value as EditorFontId)}>
            {EDITOR_FONTS.map(font => <option key={font.id} value={font.id}>{font.label}</option>)}
          </select>
        </label>
        <label class="statusbar__setting"><span>Theme</span>
          <select class="statusbar__select" value={syntaxTheme.value} title="Syntax theme" aria-label="Syntax theme"
            onChange={event => setSyntaxTheme(event.currentTarget.value as SyntaxThemeId)}>
            {(["light", "dark"] as const).map(uiMode => <optgroup key={uiMode} label={uiMode === "light" ? "Light" : "Dark"}>
              {SYNTAX_THEMES.filter(theme => theme.mode === uiMode).map(theme =>
                <option key={theme.id} value={theme.id}>{theme.label}</option>
              )}
            </optgroup>)}
          </select>
        </label>
      </div>
    </div>
  </footer>;
}
