import { batch, type Signal } from "@preact/signals";
import { useCallback, useEffect, useId, useRef, useState } from "preact/hooks";
import type { UiTheme } from "../../data/themes";
import type { PreviewSurface } from "../../sandbox/preview-console-bootstrap";
import { PREVIEW_SCHEME_MESSAGE, type PreviewDocument } from "../../sandbox/preview-document";
import { readPreviewMessage } from "../../sandbox/preview-messages";
import { sourceLocation, type SourceLocation, type SourcePosition, type SourceSnapshot } from "../../sandbox/source-location";
import { prepareConsoleOutput, type OutputEntry } from "../../state/console";
import { theme } from "../../state/editor";
import { previewRunRequests, previewRunStatus } from "../../state/preview-console";
import { embedMode } from "../../state/ui";
import { autoRunDelay, autoRunEnabled } from "../../state/settings";
import { isSuccessfulRunEligible, trackSuccessfulRun, trackEvent, type RunTrigger } from "../../utils/analytics";
import { Console } from "../Console/Console";
import { noteWorkspaceRun } from "../StatusBar/UsageFeedback";
import "./PreviewPane.css";

interface PreviewPaneProps {
  surface: PreviewSurface;
  empty: boolean;
  output: Signal<OutputEntry[]>;
  consoleOpen: Signal<boolean>;
  source: SourceSnapshot;
  onNavigate: (location: SourceLocation) => void;
  buildDocument: (generation: number, scheme: UiTheme) => PreviewDocument | Promise<PreviewDocument>;
}

const DEFAULT_CONSOLE_HEIGHT = 35;
const MIN_CONSOLE_HEIGHT = 18;
const MAX_CONSOLE_HEIGHT = 80;
let entryId = 0;

function constrainHeight(height: number) {
  return Math.min(MAX_CONSOLE_HEIGHT, Math.max(MIN_CONSOLE_HEIGHT, height));
}

export function PreviewPane({ surface, empty, output, consoleOpen, source, onNavigate, buildDocument }: PreviewPaneProps) {
  const [retryCount, setRetryCount] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const [hasPreview, setHasPreview] = useState(false);
  const [finished, setFinished] = useState(false);
  const [consoleHeight, setConsoleHeight] = useState(DEFAULT_CONSOLE_HEIGHT);
  const [resizing, setResizing] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<UiTheme | null>(null);
  const interfaceTheme = theme.value;
  const scheme = previewTheme ?? interfaceTheme;
  const schemeRef = useRef(scheme);
  schemeRef.current = scheme;
  const bodyRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const generationRef = useRef(0);
  const transitionOutput = useRef<(() => void) | null>(null);
  const request = previewRunRequests[surface].value;
  const handledRequests = useRef({ request, retryCount });
  const automatic = embedMode.value || autoRunEnabled.value;
  const startedAt = useRef<number | null>(null);
  const eligibleGenerationRef = useRef<number | null>(null);
  const documentRef = useRef<{ preview: PreviewDocument; source: SourceSnapshot; trigger: RunTrigger } | null>(null);
  const drag = useRef<{ pointerId: number; y: number; height: number } | null>(null);
  const consoleId = useId();
  const headingId = useId();
  const entries = output.value;
  const isOpen = consoleOpen.value;

  const syncScheme = useCallback(() => {
    // An opaque srcdoc frame has no targetable origin. It validates the parent sender.
    iframeRef.current?.contentWindow?.postMessage({ type: PREVIEW_SCHEME_MESSAGE, scheme: schemeRef.current }, "*");
  }, []);

  useEffect(syncScheme, [scheme, syncScheme]);

  const finishRun = useCallback(() => {
    const started = startedAt.current;
    if (started === null) return;
    startedAt.current = null;
    previewRunStatus[surface].value = { running: false, duration: performance.now() - started };
  }, [surface]);

  useEffect(() => () => {
    generationRef.current++;
    previewRunStatus[surface].value = { running: false, duration: null };
  }, [surface]);

  const publishOutput = useCallback((entry?: OutputEntry) => {
    const transition = transitionOutput.current;
    transitionOutput.current = null;
    batch(() => {
      transition?.();
      if (entry) output.value = [...output.peek(), entry].slice(-500);
    });
  }, [output]);

  useEffect(() => {
    let mounted = true;

    const receive = (event: MessageEvent<unknown>) => {
      const generation = generationRef.current;
      const activeDocument = documentRef.current;
      const message = readPreviewMessage(event, iframeRef.current?.contentWindow, surface, generation);
      if (!message || !activeDocument) return;
      if (message.type === "preview-retry") {
        trackEvent("preview_retry_requested", { surface });
        setRetryCount((count) => count + 1);
      } else if (message.type === "preview-success") {
        const eligible = eligibleGenerationRef.current === generation;
        eligibleGenerationRef.current = null;
        trackSuccessfulRun(surface, activeDocument.trigger, eligible);
        setFinished(true);
        publishOutput();
        finishRun();
      } else if (message.type === "error") {
        const id = ++entryId;
        const timestamp = Date.now();
        const report = (position?: SourcePosition) => {
          if (!mounted || generation !== generationRef.current || documentRef.current !== activeDocument) return;
          const location = sourceLocation(activeDocument.source, position);
          publishOutput({ kind: "error", id, timestamp, errorType: message.errorType,
            category: message.category, message: message.message, location });
          setFinished(true);
          finishRun();
        };
        void Promise.resolve().then(() => activeDocument.preview.locate(message.error, message.category)).then(report, () => report());
      } else {
        publishOutput({ id: ++entryId, kind: "console", method: message.method,
          args: message.args.map(value => ({ type: "string", value })), timestamp: Date.now() });
      }
    };
    window.addEventListener("message", receive);
    return () => {
      mounted = false;
      window.removeEventListener("message", receive);
    };
  }, [surface, publishOutput, finishRun]);

  useEffect(() => {
    const manual = request !== handledRequests.current.request;
    const retry = retryCount !== handledRequests.current.retryCount;
    handledRequests.current = { request, retryCount };
    if (!automatic && !manual && !retry) return;

    const trigger = manual ? "manual" : "auto";
    const run = () => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      const generation = ++generationRef.current;
      documentRef.current = null;
      startedAt.current = empty ? null : performance.now();
      previewRunStatus[surface].value = { running: !empty, duration: null };
      if (!empty && !embedMode.peek()) noteWorkspaceRun();
      eligibleGenerationRef.current = isSuccessfulRunEligible(trigger) ? generation : null;
      transitionOutput.current = prepareConsoleOutput(output);
      if (empty) {
        setFinished(false);
        publishOutput();
        iframe.srcdoc = "";
        setHasPreview(false);
        setPreparing(false);
        return;
      }
      const showDocument = (preview: PreviewDocument) => {
        if (generation !== generationRef.current) return;
        documentRef.current = { preview, source, trigger };
        iframe.srcdoc = preview.html;
        setHasPreview(true);
        setPreparing(false);
      };
      const reportFailure = (error: unknown) => {
        if (generation !== generationRef.current) return;
        const message = error instanceof Error ? error.message : "Could not prepare the preview.";
        publishOutput({ id: ++entryId, kind: "error", errorType: "error",
          category: "runtime", message, timestamp: Date.now() });
        setFinished(true);
        setPreparing(false);
        finishRun();
      };
      try {
        const result = buildDocument(generation, schemeRef.current);
        if (result instanceof Promise) {
          setPreparing(true);
          void result.then(showDocument, reportFailure);
        } else {
          showDocument(result);
        }
      } catch (error) {
        reportFailure(error);
      }
    };
    if (manual || retry) {
      run();
      return;
    }
    const timeout = setTimeout(() => {
      if (previewRunRequests[surface].peek() === request && (embedMode.peek() || autoRunEnabled.peek())) run();
    }, autoRunDelay.peek());
    return () => clearTimeout(timeout);
  }, [output, buildDocument, source, empty, request, retryCount, automatic, surface, finishRun, publishOutput]);

  function startResize(event: PointerEvent & { currentTarget: HTMLDivElement }) {
    if (event.button !== 0 || drag.current) return;
    drag.current = { pointerId: event.pointerId, y: event.clientY, height: consoleHeight };
    event.currentTarget.setPointerCapture(event.pointerId);
    setResizing(true);
  }

  function moveResize(event: PointerEvent) {
    const current = drag.current;
    const availableHeight = bodyRef.current?.clientHeight;
    if (!current || current.pointerId !== event.pointerId || !availableHeight) return;
    setConsoleHeight(constrainHeight(current.height + (current.y - event.clientY) * 100 / availableHeight));
  }

  function endResize(event: PointerEvent) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setResizing(false);
  }

  function resizeWithKeyboard(event: KeyboardEvent) {
    let height: number;
    switch (event.key) {
      case "ArrowUp": height = consoleHeight + 5; break;
      case "ArrowDown": height = consoleHeight - 5; break;
      case "Home": height = MIN_CONSOLE_HEIGHT; break;
      case "End": height = MAX_CONSOLE_HEIGHT; break;
      default: return;
    }
    event.preventDefault();
    setConsoleHeight(constrainHeight(height));
  }

  return (
    <section class="preview-pane" aria-labelledby={headingId}>
      <div class="workspace-pane-bar preview-pane__header">
        <h2 class="preview-pane__title" id={headingId}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style={{ opacity: 0.5 }} aria-hidden="true">
            <path d="M0 2.5A1.5 1.5 0 011.5 1h13A1.5 1.5 0 0116 2.5v11a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 010 13.5v-11zM1.5 2a.5.5 0 00-.5.5v11a.5.5 0 00.5.5h13a.5.5 0 00.5-.5v-11a.5.5 0 00-.5-.5h-13z" />
            <path d="M3 4h2v1H3V4zm4 0h6v1H7V4z" />
          </svg>
          Preview
        </h2>
        <span class="preview-pane__activity" role="status">
          {preparing ? "Preparing preview…" : automatic ? "Updates as you edit" : "Manual run"}
        </span>
        <button type="button" class="ui-button ui-button--quiet preview-pane__theme"
          role="switch" aria-label="Dark preview" aria-checked={scheme === "dark"}
          title={scheme === "dark" ? "Use light preview" : "Use dark preview"}
          onClick={() => {
            const next = scheme === "dark" ? "light" : "dark";
            setPreviewTheme(next === interfaceTheme ? null : next);
          }}>
          <svg class="preview-pane__theme-light" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.6" stroke-linecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3.5" />
            <path d="M12 4v2m0 12v2m8-8h-2M6 12H4m13.7-5.7-1.4 1.4m-8.6 8.6-1.4 1.4m0-11.4 1.4 1.4m8.6 8.6 1.4 1.4" />
          </svg>
          <svg class="preview-pane__theme-dark" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M19.4 15.1A7.8 7.8 0 0 1 8.9 4.6a7.8 7.8 0 1 0 10.5 10.5Z" />
          </svg>
        </button>
      </div>
      <div class={`preview-pane__body${resizing ? " preview-pane__body--resizing" : ""}`} ref={bodyRef}>
        {!hasPreview && <div class="preview-pane__empty">
          <strong>No preview yet</strong>
          <p>{!automatic && !empty ? "Choose Run to update the preview." :
            surface === "react" ? "Write a component in App.jsx or load the starter." : "Add HTML or load the starter to see a page here."}</p>
        </div>}
        <iframe
          ref={iframeRef}
          class="preview-pane__iframe"
          hidden={!hasPreview}
          sandbox="allow-scripts allow-forms"
          style={{ colorScheme: scheme }}
          onLoad={() => {
            syncScheme();
            if (surface === "web" && documentRef.current) finishRun();
          }}
          title={surface === "react" ? "React preview" : "Web preview"}
        />
        {isOpen && <div
          class="preview-pane__console-divider"
          role="separator"
          tabIndex={0}
          aria-label="Console height"
          aria-controls={consoleId}
          aria-orientation="horizontal"
          aria-valuemin={MIN_CONSOLE_HEIGHT}
          aria-valuemax={MAX_CONSOLE_HEIGHT}
          aria-valuenow={Math.round(consoleHeight)}
          onPointerDown={startResize}
          onPointerMove={moveResize}
          onPointerUp={endResize}
          onPointerCancel={endResize}
          onLostPointerCapture={endResize}
          onKeyDown={resizeWithKeyboard}
          onDblClick={() => setConsoleHeight(DEFAULT_CONSOLE_HEIGHT)}
        />}
        <div class={`preview-pane__console${isOpen ? " open" : ""}`} style={{ "--preview-console-height": `${consoleHeight}%` }}>
          <Console currentSource={source} onNavigate={onNavigate} drawer={{
            entries, finished, open: isOpen, outputId: consoleId,
            onToggle: () => { consoleOpen.value = !isOpen; },
            onClear: () => { output.value = []; setFinished(false); },
          }} />
        </div>
      </div>
    </section>
  );
}
