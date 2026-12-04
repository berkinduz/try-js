import { formatActiveEditor, formatting, formatShortcutLabel } from "./formatting";
import "./FormatButton.css";

export function FormatButton() {
  const isFormatting = formatting.value;

  return (
    <button
      type="button"
      class="ui-button ui-button--quiet pane-action format-code-button"
      onClick={formatActiveEditor}
      disabled={isFormatting}
      aria-label="Format code"
      aria-busy={isFormatting}
      aria-keyshortcuts="Alt+Shift+F"
      title={`Format code  ${formatShortcutLabel}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 6h16M8 12h12M4 18h16" />
      </svg>
    </button>
  );
}
