import { useLayoutEffect, useId, useRef, useState } from "preact/hooks";
import { executionTime, isRunning } from "../../state/console";
import { mode } from "../../state/editor";
import { autoRunEnabled } from "../../state/settings";
import { trackSupportClick } from "../../utils/analytics";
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
  const automatic = autoRunEnabled.value;
  const time = executionTime.value;
  const elapsed = isScript && !isRunning.value && time !== null
    ? time < 1 ? "<1 ms" : `${Math.round(time)} ms` : "";
  const shortcuts = [
    ...(isScript ? [[`${modifierLabel}+Enter`, "Run code"]] : []),
    [`${modifierLabel}+L`, "Clear console"],
    [`${modifierLabel}+S`, "Save playground"],
    [formatShortcutLabel, "Format code"],
    ["Ctrl+Space", "Show suggestions"],
    ["Tab", "Accept a suggestion"],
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

  return <footer class="statusbar" aria-label="Workspace status and help">
    <div class="statusbar__left">
      <div class="statusbar__disclosure">
        <button type="button" ref={helpRef} class="statusbar__control statusbar__help-btn"
          aria-expanded={panel === "help"} aria-controls={panel === "help" ? helpId : undefined}
          onClick={() => setPanel(panel === "help" ? null : "help")}>Help</button>
        {panel === "help" && <section id={helpId} class="statusbar__panel" aria-label="Quick guide">
          <strong>Quick guide</strong>
          <ul>
            <li>{isScript && !automatic ? "Choose Run or use the run shortcut to execute your code." : "Type or paste code. The console or preview updates automatically."}</li>
            <li>Press Escape, then Tab to move focus out of the editor.</li>
            <li>Use a package name in an import to try a browser-compatible npm package.</li>
            <li><b>My playgrounds</b> stores named copies in this browser. Use JSON to keep a backup.</li>
            <li><b>Share</b> copies a link, embed code, or downloads the current playground.</li>
          </ul>
          <nav class="statusbar__help-links" aria-label="TryJS resources">
            <a href="/features">Features</a>
            <a href="/snippets">Example library</a>
            <a href="https://github.com/berkinduz/try-js" target="_blank" rel="noopener noreferrer">GitHub repository</a>
            <a href="https://buymeacoffee.com/berkinduz" target="_blank" rel="noopener noreferrer"
              onClick={() => trackSupportClick("toolbar")}>Buy Me a Coffee</a>
          </nav>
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
      <UsageFeedback />
    </div>
    {isScript && <div class="statusbar__right">
      <span>{automatic ? "Auto-run" : "Manual run"}</span>
      {elapsed && <span class="statusbar__elapsed" aria-label={`Execution time ${elapsed}`}>{elapsed}</span>}
    </div>}
  </footer>;
}
