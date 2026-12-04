import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { syntaxTheme } from "../../state/editor";
import { editorFont, EDITOR_FONTS } from "../../state/settings";
import { SYNTAX_THEME_GROUPS } from "../../data/themes";
import type { SyntaxThemeId } from "../../data/themes";
import {
  renderScreenshot,
  SCREENSHOT_BACKGROUND_OPTIONS,
} from "../../utils/screenshot";
import type {
  ScreenshotPadding,
  ScreenshotFrame,
  ScreenshotBackground,
} from "../../utils/screenshot";
import { trackEvent } from "../../utils/analytics";
import { downloadBlob } from "../../utils/download";
import { screenshot } from "./screenshot-state";
import "./ScreenshotModal.css";

export function ScreenshotModal() {
  const session = screenshot.value;
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const [previewTheme, setPreviewTheme] = useState<SyntaxThemeId>(
    syntaxTheme.value,
  );
  const [padding, setPadding] = useState<ScreenshotPadding>("normal");
  const [frame, setFrame] = useState<ScreenshotFrame>("safari");
  const [background, setBackground] = useState<ScreenshotBackground>("sunset");
  const [feedback, setFeedback] = useState("");
  const [pending, setPending] = useState(false);
  const fontFamily = EDITOR_FONTS.find((font) => font.id === editorFont.value)?.fontFamily ?? '"Geist Mono", monospace';
  const options = useMemo(() => ({ themeId: previewTheme, padding, frame, background, fontFamily, fontSize: 14 }), [previewTheme, padding, frame, background, fontFamily]);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!session || !dialog) return;
    setPreviewTheme(syntaxTheme.value);
    setFeedback("");
    setPending(false);
    dialog.showModal();
    closeRef.current?.focus();
  }, [session]);

  useEffect(() => {
    const preview = previewRef.current;
    if (!session || !preview) return;
    let current = true;
    void document.fonts.ready.then(() => {
      if (!current) return;
      const canvas = renderScreenshot(session.code, options, session.language);
      canvas.style.width = "auto";
      canvas.style.height = "auto";
      preview.replaceChildren(canvas);
    }).catch(() => {
      if (!current) return;
      preview.replaceChildren();
      setFeedback("Could not show the image preview. Try exporting a smaller selection.");
    });
    return () => { current = false; };
  }, [session, options]);

  if (!session) return null;

  const report = (message: string) => {
    if (screenshot.value === session) setFeedback(message);
  };

  const createPng = () => new Promise<Blob>((resolve, reject) => {
    renderScreenshot(session.code, options, session.language).toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode screenshot"));
    }, "image/png");
  });

  const handleDownload = async () => {
    if (pending) return;
    setPending(true);
    report("Preparing PNG…");
    trackEvent("screenshot_download", { theme: previewTheme, background });
    try {
      const png = await createPng();
      if (screenshot.value !== session) return;
      downloadBlob(png, "tryjs-snippet.png");
      trackEvent("screenshot_export_completed", { method: "download" });
      report("Image download started.");
    } catch {
      report("Could not save the image. Try exporting a smaller selection.");
    } finally {
      if (screenshot.value === session) setPending(false);
    }
  };

  const handleCopy = async () => {
    if (pending) return;
    setPending(true);
    report("Preparing PNG…");
    trackEvent("screenshot_copy", { theme: previewTheme, background });
    try {
      if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) throw new Error("Image clipboard unavailable");
      // Pass the image promise immediately so the write retains the click's user activation.
      const png = createPng();
      await Promise.all([navigator.clipboard.write([new ClipboardItem({ "image/png": png })]), png]);
      trackEvent("screenshot_export_completed", { method: "clipboard" });
      report("Image copied to clipboard.");
    } catch {
      report("Could not copy the image. Use Download PNG or try a smaller selection.");
    } finally {
      if (screenshot.value === session) setPending(false);
    }
  };

  return (
    <dialog
      class="screenshot-modal"
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        screenshot.value = null;
        if (session.trigger?.isConnected) session.trigger.focus({ preventScroll: true });
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          event.currentTarget.close();
        }
      }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        if (event.shiftKey && event.target === closeRef.current) {
          event.preventDefault();
          copyRef.current?.focus();
        } else if (!event.shiftKey && event.target === copyRef.current) {
          event.preventDefault();
          closeRef.current?.focus();
        }
      }}
    >
      <div class="screenshot-content">
        <div class="screenshot-header">
          <h2 class="screenshot-title" id={titleId}>Export as image</h2>
          <button
            type="button"
            class="screenshot-close"
            ref={closeRef}
            onClick={() => dialogRef.current?.close()}
            aria-label="Close"
          >
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div class="screenshot-body">
          <div
            class={`screenshot-preview ${background === "transparent" ? "screenshot-preview--transparent" : ""}`}
            ref={previewRef}
          />
        </div>

        <div class="screenshot-footer">
          <div class="screenshot-controls">
            <label class="screenshot-control">
              <span class="screenshot-label">Theme</span>
              <select
                class="screenshot-select"
                value={previewTheme}
                onChange={(e) =>
                  setPreviewTheme(
                    (e.target as HTMLSelectElement).value as SyntaxThemeId,
                  )
                }
              >
                {SYNTAX_THEME_GROUPS.map(({ label, themes }) => (
                  <optgroup key={label} label={label}>
                    {themes.map(theme => <option key={theme.id} value={theme.id}>{theme.label}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>

            <label class="screenshot-control">
              <span class="screenshot-label">Padding</span>
              <select
                class="screenshot-select"
                value={padding}
                onChange={(e) =>
                  setPadding(
                    (e.target as HTMLSelectElement).value as ScreenshotPadding,
                  )
                }
              >
                <option value="compact">Compact</option>
                <option value="normal">Normal</option>
                <option value="wide">Wide</option>
              </select>
            </label>

            <label class="screenshot-control">
              <span class="screenshot-label">Frame</span>
              <select
                class="screenshot-select"
                value={frame}
                onChange={(e) =>
                  setFrame(
                    (e.target as HTMLSelectElement).value as ScreenshotFrame,
                  )
                }
              >
                <option value="safari">Safari</option>
                <option value="minimal">Minimal</option>
                <option value="none">None</option>
              </select>
            </label>

            <label class="screenshot-control">
              <span class="screenshot-label">Background</span>
              <select
                class="screenshot-select"
                value={background}
                onChange={(e) =>
                  setBackground(
                    (e.target as HTMLSelectElement)
                      .value as ScreenshotBackground,
                  )
                }
              >
                {SCREENSHOT_BACKGROUND_OPTIONS.map((bg) => (
                  <option key={bg.id} value={bg.id}>
                    {bg.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div class="screenshot-actions" aria-busy={pending}>
            <button
              type="button"
              class="ui-button ui-button--primary screenshot-btn"
              aria-disabled={pending}
              onClick={handleDownload}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Download PNG
            </button>
            <button type="button" class="ui-button screenshot-btn" ref={copyRef} aria-disabled={pending} onClick={handleCopy}>
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" />
                <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
              </svg>
              Copy to clipboard
            </button>
          </div>
          <p class="screenshot-feedback" role="status">{feedback}</p>
        </div>
      </div>
    </dialog>
  );
}
