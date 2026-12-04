import { useId, useLayoutEffect, useRef, useState } from "preact/hooks";
import { capturePlayground, reactActiveTab, webActiveTab } from "../../state/editor";
import { selectedText } from "../../state/selection";
import { playgroundSurface, type PlaygroundState } from "../../utils/playground";
import { generateEmbedCode, shareToClipboard } from "../../utils/share";
import { downloadText } from "../../utils/download";
import { exportBackup, newSavedPlayground } from "../../utils/library";
import { trackEmbedCopied, trackEvent, trackShareCreated } from "../../utils/analytics";
import { activeEditorContent, activeEditorDialect } from "../Editor/editor-clipboard";
import { openScreenshotModal } from "../Screenshot/screenshot-state";
import { showToast } from "../Toast/Toast";
import "./Playgrounds.css";

function selectionSnapshot(state: PlaygroundState, selection: string): PlaygroundState {
  if (state.mode === "web") {
    const tab = webActiveTab.peek();
    return { ...state, [tab === "js" ? "webJs" : tab]: selection };
  }
  if (state.mode === "react" && reactActiveTab.peek() === "css") return { ...state, css: selection };
  return { ...state, code: selection };
}

export function ShareMenu() {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const optionsRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const selection = selectedText.value;

  useLayoutEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      optionsRef.current?.focus();
    };
    wrapperRef.current?.querySelector<HTMLButtonElement>(".playground-share-menu button:not(:disabled)")?.focus();
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const download = (state: PlaygroundState) => {
    try {
      downloadText(exportBackup([newSavedPlayground("Untitled playground", state)]), "tryjs-playground.json");
      trackEvent("playground_backup_exported", { scope: "current" });
      showToast("Playground download started.");
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : "Could not export this playground.", "error");
    }
  };

  const share = async (scope: "document" | "selection" | "embed") => {
    setOpen(false);
    if (scope !== "document") optionsRef.current?.focus();
    const snapshot = capturePlayground();
    const state = scope === "selection" ? selectionSnapshot(snapshot, selection) : snapshot;
    const surface = playgroundSurface(state);
    try {
      trackEvent("code_share", { method: scope === "embed" ? "embed" : "url" });
      if (scope === "embed") {
        await navigator.clipboard.writeText(generateEmbedCode(state, window.location.origin));
        trackEmbedCopied(surface);
        showToast("Embed code copied");
      } else {
        const result = await shareToClipboard(state);
        trackShareCreated(surface, scope, Boolean(result.warning));
        showToast(result.warning ?? (scope === "selection" ? "Selection link copied" : "Link copied"), result.warning ? "warning" : "success", result.warning ? 5000 : 2500);
      }
    } catch (cause) {
      const message = cause instanceof Error && cause.message.includes("too large") ? cause.message :
        "Clipboard unavailable. You can share a JSON backup.";
      showToast(message, "error", 6500, { label: "Download JSON", onClick: () => download(state) });
    }
  };

  return <div class={`playground-share ${open ? "is-open" : ""}`} ref={wrapperRef}>
    <button type="button" class="ui-button ui-button--quiet pane-action playground-share__copy"
      title="Copy playground link" aria-label="Share" onClick={() => { void share("document"); }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
        <path d="m8.6 13.5 6.8 4m0-11-6.8 4" />
      </svg><span>Share</span>
    </button>
    <button type="button" ref={optionsRef} class="ui-button ui-button--quiet pane-action playground-share__toggle"
      title="Share options" aria-label="Share options" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}>
      <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m4 6 4 4 4-4" />
      </svg>
    </button>
    {open && <div class="playground-share-menu" id={id}>
      <div class="playground-share-menu__group" role="group" aria-labelledby={`${id}-link`}>
        <p id={`${id}-link`}>Link</p>
        {selection && <button type="button" onClick={() => { void share("selection"); }}>Copy selection link</button>}
        <button type="button" onClick={() => { void share("embed"); }}>Copy embed code</button>
      </div>
      <div class="playground-share-menu__group" role="group" aria-labelledby={`${id}-export`}>
        <p id={`${id}-export`}>Export</p>
        <button type="button" onClick={() => {
          setOpen(false);
          trackEvent("screenshot_export");
          openScreenshotModal(selection || activeEditorContent(), optionsRef.current, activeEditorDialect());
        }}>Export as image</button>
      </div>
    </div>}
  </div>;
}
