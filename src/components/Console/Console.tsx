import { useRef, useEffect, useId } from "preact/hooks";
import { consoleOutput, clearConsole, typeCheckStatus, isRunning, executionTime, isLoadingModules } from "../../state/console";
import { ConsoleEntry } from "./ConsoleEntry";
import type { SourceLocation, SourceSnapshot } from "../../sandbox/source-location";
import "./Console.css";

export function Console({ currentSource, onNavigate, onRetryTypes }: {
  currentSource: SourceSnapshot;
  onNavigate: (location: SourceLocation) => void;
  onRetryTypes: (source: SourceSnapshot) => void;
}) {
  const titleId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);

  const entries = consoleOutput.value;
  const checking = currentSource.language === "typescript" ? typeCheckStatus.value : "available";

  const running = isRunning.value;
  const finished = executionTime.value !== null && Boolean(currentSource.code.trim());
  const errors = entries.filter(entry => entry.kind === "error" || entry.method === "error").length;
  const status = isLoadingModules.value ? "Loading modules…" : running ? "Running…" :
    errors ? `${errors} ${errors === 1 ? "error" : "errors"}` :
    entries.length ? `${entries.length} ${entries.length === 1 ? "entry" : "entries"}` :
    finished ? "Run complete" : "";

  // Auto-scroll to bottom on new entries
  useEffect(() => {
    const el = listRef.current;
    if (el && autoScrollRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries.length]);

  // Track if user scrolled away from bottom
  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    autoScrollRef.current = atBottom;
  };

  return (
    <section class="console-panel" aria-labelledby={titleId}>
      <div class="workspace-pane-bar console-header">
        <div class="console-header__summary">
          <h2 class="console-header__title" id={titleId}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M2 3l5 4-5 4V3zm6 8h6v1H8v-1z"/>
            </svg>
            Console
          </h2>
          <span class={errors ? "console-header__activity is-error" : "console-header__activity"}
            role="status">{status}</span>
        </div>
        <button
          type="button"
          class="ui-button ui-button--quiet console-header__clear"
          onClick={() => { clearConsole(); executionTime.value = null; }}
          disabled={!entries.length && !finished}
          title="Clear console (Ctrl+L / ⌘+L)"
          aria-label="Clear console"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="8" cy="8" r="6" />
            <line x1="5" y1="5" x2="11" y2="11" />
          </svg>
          <span>Clear</span>
        </button>
      </div>
      {checking !== "available" && <div class="console-type-status">
        <span role="status">{checking === "retrying" ? "Retrying type checking…" : "Type checking is unavailable."}</span>
        {checking === "unavailable" && <button type="button" onClick={() => onRetryTypes(currentSource)}>Retry type checking</button>}
      </div>}
      <div class="console-list" ref={listRef} onScroll={onScroll} role="region" aria-label="Console output" tabIndex={entries.length ? 0 : undefined}>
        {entries.length === 0 ? (
          <div class="console-empty">
            <span class="console-empty__prompt" aria-hidden="true">&gt;_</span>
            <div>
              <p class="console-empty__title">{finished && !running ? "Run complete" : "No output yet"}</p>
              <p class="console-empty__text">{finished && !running
                ? <>This run produced no output. Add <kbd>console.log()</kbd> to inspect a value.</>
                : <>Results from <kbd>console.log()</kbd>, errors and timers appear here.</>}</p>
            </div>
          </div>
        ) : (
          entries.map((entry) => (
            <ConsoleEntry key={entry.id} entry={entry} currentSource={currentSource} onNavigate={onNavigate} />
          ))
        )}
      </div>
    </section>
  );
}
