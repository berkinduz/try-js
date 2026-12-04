import { signal, type Signal } from "@preact/signals";
import type { SerializedValue } from "../utils/format";
import type { SourceLocation } from "../sandbox/source-location";
import type { TypeCheckStatus } from "../sandbox/executor";
import { clearConsoleOnRun } from "./settings";

export type ErrorCategory = "syntax" | "type" | "runtime";

export interface ConsoleEntry {
  id: number;
  kind: "console";
  method: "log" | "warn" | "error" | "info" | "table" | "clear" | "time" | "timeEnd" | "result";
  args: SerializedValue[];
  timestamp: number;
  location?: SourceLocation;
  previous?: boolean;
}

export interface ErrorEntry {
  id: number;
  kind: "error";
  errorType: "error" | "unhandledrejection";
  message: string;
  stack?: string;
  lineno?: number;
  colno?: number;
  timestamp: number;
  location?: SourceLocation;
  category?: ErrorCategory;
  severity?: "error" | "warning";
  previous?: boolean;
}

export type OutputEntry = ConsoleEntry | ErrorEntry;

let nextId = 0;
const MAX_ENTRIES = 500;

export const consoleOutput = signal<OutputEntry[]>([]);
export const isRunning = signal(false);
export const executionTime = signal<number | null>(null);
export const isLoadingModules = signal(false);
export const typeCheckStatus = signal<TypeCheckStatus>("available");
export const editorErrors = signal<ErrorEntry[]>([]);

function appendEntry(entry: OutputEntry) {
  const next = consoleOutput.peek().slice(-(MAX_ENTRIES - 1));
  const firstRuntime = entry.kind === "error" && entry.category === "type"
    ? next.findIndex((row) => !row.previous && row.kind === "error" && row.category === "runtime") : -1;
  next.splice(firstRuntime < 0 ? next.length : firstRuntime, 0, entry);
  consoleOutput.value = next;
}

export function addConsoleEntry(
  method: ConsoleEntry["method"],
  args: SerializedValue[],
  location?: SourceLocation,
) {
  if (method === "clear") {
    consoleOutput.value = [];
    return;
  }
  const entry: ConsoleEntry = {
    id: nextId++,
    kind: "console",
    method,
    args,
    timestamp: Date.now(),
    location,
  };
  appendEntry(entry);
}

export function addErrorEntry(
  errorType: ErrorEntry["errorType"],
  message: string,
  stack?: string,
  lineno?: number,
  colno?: number,
  location?: SourceLocation,
  category: ErrorCategory = "runtime",
  severity: ErrorEntry["severity"] = "error",
) {
  const entry: ErrorEntry = {
    id: nextId++,
    kind: "error",
    errorType,
    message,
    stack,
    lineno,
    colno,
    location,
    category,
    severity,
    timestamp: Date.now(),
  };
  appendEntry(entry);
  if (location) editorErrors.value = [...editorErrors.peek(), entry].slice(-MAX_ENTRIES);
  return entry.id;
}

export function locateConsoleError(id: number, location: SourceLocation, category: ErrorCategory) {
  const attach = (entry: ErrorEntry): ErrorEntry => ({ ...entry, location, category });
  consoleOutput.value = consoleOutput.peek().map((entry) => entry.kind === "error" && entry.id === id ? attach(entry) : entry);
  const diagnostics = editorErrors.peek();
  const entry = consoleOutput.peek().find((row): row is ErrorEntry => row.kind === "error" && row.id === id);
  if (entry) editorErrors.value = [...diagnostics.filter((row) => row.id !== id), entry].slice(-MAX_ENTRIES);
}

export function clearConsole() {
  consoleOutput.value = [];
}

/** Capture the run's history preference without changing the currently displayed rows. */
export function prepareConsoleOutput(output: Signal<OutputEntry[]>) {
  const clear = clearConsoleOnRun.peek();
  return () => {
    const entries = output.peek();
    if (entries.length) output.value = clear ? [] : entries.map((entry) =>
      entry.previous ? entry : { ...entry, previous: true });
  };
}

export function beginConsoleRun() {
  editorErrors.value = [];
  return prepareConsoleOutput(consoleOutput);
}
