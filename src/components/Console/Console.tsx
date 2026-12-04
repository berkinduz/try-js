import { useRef, useEffect, useId } from "preact/hooks";
import { consoleOutput, clearConsole, typeCheckStatus, isRunning, executionTime, isLoadingModules } from "../../state/console";
import type { OutputEntry } from "../../state/console";
import { ConsoleEntry } from "./ConsoleEntry";
import type { SourceLocation, SourceSnapshot } from "../../sandbox/source-location";
import "./Console.css";

interface EditorConsoleProps {
  currentSource: SourceSnapshot;
  onNavigate: (location: SourceLocation) => void;
  onRetryTypes: (source: SourceSnapshot) => void;
  drawer?: undefined;
}

interface DrawerConsoleProps {
  currentSource: SourceSnapshot;
  onNavigate: (location: SourceLocation) => void;
  drawer: {
    entries: OutputEntry[];
    finished: boolean;
    open: boolean;
    outputId: string;
    onToggle: () => void;
    onClear: () => void;
  };
}

export function Console(props: EditorConsoleProps | DrawerConsoleProps) {
  const { currentSource, onNavigate, drawer } = props;
  const titleId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const autoScrollRef = useRef(true);

  const entries = drawer?.entries ?? consoleOutput.value;
  const checking = !props.drawer && props.currentSource.language === "typescript" ? typeCheckStatus.value : "available";

  const running = !drawer && isRunning.value;
  const finished = drawer?.finished ?? (executionTime.value !== null && Boolean(currentSource.code.trim()));
  const open = drawer?.open ?? true;
  const errors = entries.filter(entry => !entry.previous && (entry.kind === "error" ? entry.severity !== "warning" : entry.method === "error")).length;
  const count = entries.length === 1 ? "1 entry" : `${entries.length} entries`;
  const status = !drawer && isLoadingModules.value ? "Loading modules…" : running ? "Running…" :
    !drawer && errors ? `${errors} ${errors === 1 ? "error" : "errors"}` : entries.length ? count : "";
  const title = <>
    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M2 3l5 4-5 4V3zm6 8h6v1H8v-1z" />
    </svg>
    Console
  </>;

  function clearOutput() {
    if (drawer) drawer.onClear();
    else {
      clearConsole();
      executionTime.value = null;
    }
  }

  // Auto-scroll to bottom on new entries
  useEffect(() => {
    const el = listRef.current;
    if (el && open && autoScrollRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries.length, entries[entries.length - 1]?.id, open]);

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
            {drawer ? <button
              class="ui-button ui-button--quiet console-header__toggle"
              type="button"
              aria-expanded={open}
              aria-controls={drawer.outputId}
              onClick={drawer.onToggle}
            >
              {title}
              <svg class="console-header__chevron" width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                <path d="m4 10 4-4 4 4" />
              </svg>
            </button> : title}
          </h2>
          {status && <span class={errors ? "console-header__activity is-error" : "console-header__activity"}
            role="status">{status}</span>}
        </div>
        {(!drawer || open) && <button
          type="button"
          class="ui-button ui-button--quiet console-header__clear"
          onClick={clearOutput}
          disabled={!entries.length && !finished}
          title="Clear console (Ctrl+L / ⌘+L)"
          aria-label="Clear console"
        >
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
            <circle cx="8" cy="8" r="6" />
            <line x1="5" y1="5" x2="11" y2="11" />
          </svg>
          <span>Clear</span>
        </button>}
      </div>
      {!props.drawer && checking !== "available" && <div class="console-type-status">
        <span role="status">{checking === "retrying" ? "Retrying type checking…" : "Type checking is unavailable."}</span>
        {checking === "unavailable" && <button type="button" onClick={() => props.onRetryTypes(props.currentSource)}>Retry type checking</button>}
      </div>}
      <div id={drawer?.outputId} hidden={!open} class="console-list" ref={listRef} onScroll={onScroll} role="region"
        aria-label={drawer ? "Preview console output" : "Console output"} tabIndex={open && entries.length ? 0 : undefined}>
        {open && (entries.length === 0 ? (
          <div class="console-empty">
            <span class="console-empty__prompt" aria-hidden="true">&gt;_</span>
            <div>
              <p class="console-empty__title" role={finished && !running ? "status" : undefined}>{finished && !running ? "Run complete" : "No output yet"}</p>
              <p class="console-empty__text">{finished && !running
                ? <>This run produced no output. Add <kbd>console.log()</kbd> to inspect a value.</>
                : <>Results from <kbd>console.log()</kbd>, errors and timers appear here.</>}</p>
            </div>
          </div>
        ) : (
          entries.map((entry) => (
            <ConsoleEntry key={entry.id} entry={entry} currentSource={currentSource} onNavigate={onNavigate} />
          ))
        ))}
      </div>
    </section>
  );
}
