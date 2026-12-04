import { modifierLabel } from "../../hooks/useKeyboard";
import type { PreviewSurface } from "../../sandbox/preview-console-bootstrap";
import { requestPreviewRun } from "../../state/preview-console";
import { autoRunEnabled } from "../../state/settings";
import { embedMode } from "../../state/ui";
import { activeEditorContent, copyActiveCode, didCopyActiveEditor } from "./editor-clipboard";
import "./EditorControls.css";

export function CopyCodeButton() {
  const empty = !activeEditorContent().trim();
  const copied = !empty && didCopyActiveEditor.value;
  const shortcut = modifierLabel === "⌘" ? "⌘⇧C" : "Ctrl+Shift+C";

  return <>
    <button type="button" class="ui-button ui-button--quiet editor-code-copy"
      title={`Copy code  ${shortcut}`} aria-label="Copy code" aria-keyshortcuts="Control+Shift+C Meta+Shift+C"
      data-copied={copied ? "true" : undefined} disabled={empty} onClick={() => void copyActiveCode()}>
      <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25"
        stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        {copied ? <path d="m3.25 8.25 3 3 6.5-6.5" /> : <>
          <rect x="5.25" y="5.25" width="8.5" height="8.5" rx="1.5" />
          <path d="M10.75 4V3.75a1.5 1.5 0 0 0-1.5-1.5h-5.5a1.5 1.5 0 0 0-1.5 1.5v5.5a1.5 1.5 0 0 0 1.5 1.5H4" />
        </>}
      </svg>
    </button>
    <span class="sr-only" role="status">{copied ? "Code copied" : ""}</span>
  </>;
}

export function PreviewRunButton({ surface, empty }: { surface: PreviewSurface; empty: boolean }) {
  if (embedMode.value || autoRunEnabled.value) return null;
  return <button type="button" class="ui-button ui-button--primary editor-run pane-action"
    aria-label="Run code" aria-keyshortcuts="Control+Enter Meta+Enter" title={`Run code (${modifierLabel}+Enter)`}
    disabled={empty} onClick={() => requestPreviewRun(surface)}>
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M4 2.4v11.2l9-5.6z" />
    </svg>
    <span>Run</span>
  </button>;
}
