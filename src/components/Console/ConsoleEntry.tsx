import type { OutputEntry } from "../../state/console";
import { formatValue, getValueClass } from "../../utils/format";
import type { SerializedValue } from "../../utils/format";
import { ObjectInspector } from "./ObjectInspector";
import { CopyOutputButton } from "./CopyOutputButton";
import { consoleEntryText } from "../../utils/console-copy";
import { isCurrentLocation } from "../../sandbox/source-location";
import type { SourceLocation, SourceSnapshot } from "../../sandbox/source-location";

interface Props {
  entry: OutputEntry;
  currentSource?: SourceSnapshot;
  onNavigate?: (location: SourceLocation) => void;
}

function LocationButton({ location, currentSource, onNavigate }: Omit<Props, "entry"> & { location: SourceLocation }) {
  const available = !!onNavigate && isCurrentLocation(location, currentSource ?? null);
  const label = `line ${location.line}, column ${location.column}`;
  return <button
    type="button"
    class="console-location"
    disabled={!available}
    aria-label={`Go to ${label}`}
    title={available ? `Show ${label} in the editor` : "Code has changed. Run it again to update this location."}
    onClick={() => onNavigate?.(location)}
  >L{location.line}:C{location.column}</button>;
}

const ERROR_LABEL = { syntax: "Syntax", type: "Type", runtime: "Runtime" };

const METHOD_ICONS: Record<string, string> = {
  log: "",
  info: "ℹ",
  warn: "⚠",
  error: "✕",
  table: "▦",
  result: "←",
};

function errorMessage(message: string) {
  const ending = /\S\)?\)(?=\s*$)/u.exec(message);
  if (!ending) return message;
  return <>{message.slice(0, ending.index)}<span class="console-message__ending">{ending[0]}</span>{message.slice(ending.index + ending[0].length)}</>;
}

function renderValue(val: SerializedValue, index: number) {
  const text = formatValue(val);
  const cls = getValueClass(val);

  if (
    val.type === "object" ||
    val.type === "array" ||
    val.type === "map" ||
    val.type === "set"
  ) {
    return (
      <span key={index} class={`console-value ${cls}`}>
        <ObjectInspector value={val} />
      </span>
    );
  }

  return (
    <span key={index} class={`console-value ${cls}`}>
      {text}
    </span>
  );
}

function renderTable(args: SerializedValue[]) {
  // Try to parse the first argument as array of objects for table display
  if (args.length === 0) return null;
  const first = args[0];
  if (first.type !== "array" && first.type !== "object") {
    return <div class="console-args">{args.map(renderValue)}</div>;
  }

  try {
    const data = JSON.parse(first.value);
    if (!Array.isArray(data) || data.length === 0) {
      return <pre class="console-value val-object">{first.value}</pre>;
    }

    const allKeys = new Set<string>();
    data.forEach((row: Record<string, unknown>) => {
      if (row && typeof row === "object") {
        Object.keys(row).forEach((k) => allKeys.add(k));
      }
    });
    const keys = Array.from(allKeys);

    if (keys.length === 0) {
      return <pre class="console-value val-object">{first.value}</pre>;
    }

    return (
      <table class="console-table">
        <thead>
          <tr>
            <th>(index)</th>
            {keys.map((k) => (
              <th key={k}>{k}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row: Record<string, unknown>, i: number) => (
            <tr key={i}>
              <td>{i}</td>
              {keys.map((k) => (
                <td key={k}>{row && typeof row === "object" ? String(row[k] ?? "") : ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  } catch {
    return <pre class="console-value val-object">{first.value}</pre>;
  }
}

export function ConsoleEntry({ entry, currentSource, onNavigate }: Props) {
  const previousClass = entry.previous ? " console-entry--previous" : "";
  const location = entry.location && <LocationButton location={entry.location} currentSource={currentSource} onNavigate={onNavigate} />;
  if (entry.kind === "error") {
    const level = entry.severity === "warning" ? "warn" : "error";
    return (
      <div class={`console-entry console-entry--${level} console-output-row${previousClass}`}>
        <span class="console-icon" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
            <circle cx="8" cy="8" r="6" />
            <path d="M8 5v3.25M8 11h.01" />
          </svg>
        </span>
        <div class="console-content">
          <div class="console-error-line">
            <span class="console-error-kind">{ERROR_LABEL[entry.category ?? "runtime"]}</span>
            <span class="console-message">{errorMessage(entry.message)}</span>
          </div>
          {entry.stack && (
            <pre class="console-stack">{entry.stack}</pre>
          )}
        </div>
        {location ?? (entry.lineno != null && entry.colno != null && <span class="console-location">L{entry.lineno}:C{entry.colno}</span>)}
        <CopyOutputButton getText={() => consoleEntryText(entry)} />
      </div>
    );
  }

  const method = entry.method;
  const icon = METHOD_ICONS[method] || "";

  if (method === "table") {
    return (
      <div class={`console-entry console-entry--${method} console-output-row${previousClass}`}>
        {icon && <span class="console-icon" aria-hidden="true">{icon}</span>}
        <div class="console-content">{renderTable(entry.args)}</div>
        <CopyOutputButton getText={() => consoleEntryText(entry)} />
      </div>
    );
  }

  return (
    <div class={`console-entry console-entry--${method} console-output-row${previousClass}`}>
      {icon && <span class="console-icon" aria-hidden="true">{icon}</span>}
      <div class="console-content console-args">
        {entry.args.map(renderValue)}
      </div>
      {location}
      <CopyOutputButton getText={() => consoleEntryText(entry)} />
    </div>
  );
}
