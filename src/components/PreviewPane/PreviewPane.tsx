import type { Signal } from "@preact/signals";
import { useEffect, useId, useRef, useState } from "preact/hooks";
import type { PreviewSurface } from "../../sandbox/preview-console-bootstrap";
import { readPreviewMessage } from "../../sandbox/preview-messages";
import { autoRunDelay } from "../../state/settings";
import { isSuccessfulRunEligible, trackSuccessfulRun } from "../../utils/analytics";
import { CopyOutputButton } from "../Console/CopyOutputButton";
import "./PreviewPane.css";

export interface PreviewConsoleEntry {
  id: number;
  method: string;
  args: string[];
}

interface PreviewPaneProps {
  surface: PreviewSurface;
  output: Signal<PreviewConsoleEntry[]>;
  consoleOpen: Signal<boolean>;
  buildDocument: (generation: number) => string | Promise<string>;
}

let entryId = 0;

export function PreviewPane({ surface, output, consoleOpen, buildDocument }: PreviewPaneProps) {
  const [retryCount, setRetryCount] = useState(0);
  const [preparing, setPreparing] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const generationRef = useRef(0);
  const eligibleGenerationRef = useRef<number | null>(null);
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const consoleId = useId();
  const entries = output.value;
  const isOpen = consoleOpen.value;

  useEffect(() => {
    const receive = (event: MessageEvent<unknown>) => {
      const generation = generationRef.current;
      const message = readPreviewMessage(event, iframeRef.current?.contentWindow, surface, generation);
      if (!message) return;
      if (message.type === "preview-retry") {
        setRetryCount((count) => count + 1);
      } else if (message.type === "preview-success") {
        const eligible = eligibleGenerationRef.current === generation;
        eligibleGenerationRef.current = null;
        trackSuccessfulRun(surface, "auto", eligible);
      } else {
        output.value = [...output.value, { id: ++entryId, method: message.method, args: message.args }].slice(-500);
      }
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [surface, output]);

  useEffect(() => {
    let cancelled = false;
    const timeout = setTimeout(() => {
      const iframe = iframeRef.current;
      if (!iframe) return;
      const generation = ++generationRef.current;
      eligibleGenerationRef.current = isSuccessfulRunEligible("auto") ? generation : null;
      output.value = [];
      const showDocument = (html: string) => {
        if (cancelled) return;
        iframe.srcdoc = html;
        setPreparing(false);
      };
      const result = buildDocument(generation);
      if (typeof result === "string") {
        showDocument(result);
      } else {
        setPreparing(true);
        void result.then(showDocument);
      }
    }, autoRunDelay.value);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [output, buildDocument, retryCount]);

  useEffect(() => {
    if (isOpen) consoleEndRef.current?.scrollIntoView({ block: "end" });
  }, [entries.length, isOpen]);

  const className = `${surface}-preview`;
  const hasError = entries.some((entry) => entry.method === "error");
  return (
    <div class={className}>
      <div class={`${className}__header`}>
        <span class={`${className}__title`}>
          <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style={{ opacity: 0.5 }} aria-hidden="true">
            <path d="M0 2.5A1.5 1.5 0 011.5 1h13A1.5 1.5 0 0116 2.5v11a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 010 13.5v-11zM1.5 2a.5.5 0 00-.5.5v11a.5.5 0 00.5.5h13a.5.5 0 00.5-.5v-11a.5.5 0 00-.5-.5h-13z"/>
            <path d="M3 4h2v1H3V4zm4 0h6v1H7V4z"/>
          </svg>
          Preview
        </span>
        {preparing && <span class={`${className}__title`} role="status">Preparing preview…</span>}
      </div>
      <div class={`${className}__body`}>
        <iframe
          ref={iframeRef}
          class={`${className}__iframe`}
          sandbox="allow-scripts allow-forms"
          title={surface === "react" ? "React preview" : "Web preview"}
        />
        <div class={`${className}__console${isOpen ? " open" : ""}`}>
          <button
            type="button"
            class={`${className}__console-toggle`}
            aria-controls={consoleId}
            aria-expanded={isOpen}
            onClick={() => { consoleOpen.value = !isOpen; }}
          >
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" style={{ opacity: 0.5 }} aria-hidden="true">
              <path d="M2 3l5 4-5 4V3zm6 8h6v1H8v-1z"/>
            </svg>
            Console
            {entries.length > 0 && (
              <span class={`${className}__console-badge${hasError ? " error" : ""}`}>{entries.length}</span>
            )}
            <svg
              class={`${className}__console-chevron`}
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <polyline points="18 15 12 9 6 15" />
            </svg>
          </button>
          <div id={consoleId} hidden={!isOpen} class={`${className}__console-list`}>
            {isOpen && (
              <>
                {entries.length === 0 ? (
                  <div class={`${className}__console-empty`}>No output</div>
                ) : (
                  entries.map((entry) => {
                    const text = entry.args.join(" ");
                    return (
                      <div key={entry.id} class={`${className}__console-entry ${className}__console-entry--${entry.method} console-output-row`}>
                        <span class="console-output-text">{text}</span>
                        <CopyOutputButton getText={() => text} />
                      </div>
                    );
                  })
                )}
                <div ref={consoleEndRef} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
