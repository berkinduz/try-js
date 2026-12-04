import type { SerializedValue } from "../utils/format.ts";
import type { ExecutionError } from "./execution-source.ts";

export type ConsoleMethod = "log" | "warn" | "error" | "info" | "table" | "clear" | "time" | "timeEnd";
export type ExecutionMessage =
  | { type: "ready" }
  | { type: "done"; executionTime: number }
  | { type: "console"; method: ConsoleMethod; args: SerializedValue[] }
  | { type: "result"; value: SerializedValue }
  | ({ type: "error"; errorType: "error" | "unhandledrejection"; message: string } & ExecutionError);

const consoleMethods = new Set<unknown>(["log", "warn", "error", "info", "table", "clear", "time", "timeEnd"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isOptionalList(value: unknown, check: (item: unknown) => boolean): boolean {
  return value === undefined || (Array.isArray(value) && value.every(check));
}

function isSerializedValue(value: unknown, depth = 0): value is SerializedValue {
  // The sandbox serializer replaces values nested past five levels with text.
  if (depth > 6 || !isRecord(value)) return false;
  const child = (item: unknown) => isSerializedValue(item, depth + 1);
  switch (value.type) {
    case "null": case "undefined": case "circular": return true;
    case "string": case "bigint": return typeof value.value === "string";
    case "number": return typeof value.value === "number";
    case "boolean": return typeof value.value === "boolean";
    case "function": return typeof value.name === "string";
    case "symbol": return typeof value.description === "string";
    case "error": return typeof value.message === "string" && (value.stack === undefined || typeof value.stack === "string");
    case "array": return typeof value.value === "string" && isCount(value.length) && isOptionalList(value.items, child);
    case "set": return isCount(value.size) && isOptionalList(value.items, child);
    case "object": return typeof value.value === "string" && typeof value.preview === "string" &&
      isOptionalList(value.entries, (entry) => isRecord(entry) && typeof entry.key === "string" && child(entry.value));
    case "map": return isCount(value.size) &&
      isOptionalList(value.entries, (entry) => isRecord(entry) && child(entry.key) && child(entry.value));
    default: return false;
  }
}

export function readExecutionMessage(
  { data, source, origin }: Pick<MessageEvent<unknown>, "data" | "source" | "origin">,
  frame: Window | null | undefined,
): ExecutionMessage | undefined {
  if (!frame || source !== frame || origin !== "null" || !isRecord(data) || data.source !== "jspark") return;
  const { type } = data;
  if (type === "ready") return { type };
  if (type === "done" && typeof data.executionTime === "number" && Number.isFinite(data.executionTime)) {
    return { type, executionTime: data.executionTime };
  }
  if (type === "console" && consoleMethods.has(data.method) && Array.isArray(data.args) &&
      data.args.every((argument) => isSerializedValue(argument))) {
    return { type, method: data.method as ConsoleMethod, args: data.args };
  }
  if (type === "result" && isSerializedValue(data.value)) return { type, value: data.value };
  if (type === "error" && typeof data.message === "string" &&
      (data.errorType === "error" || data.errorType === "unhandledrejection")) {
    return {
      type,
      errorType: data.errorType,
      message: data.message,
      stack: typeof data.stack === "string" ? data.stack : undefined,
      filename: typeof data.filename === "string" ? data.filename : undefined,
      errorName: typeof data.errorName === "string" ? data.errorName : undefined,
      evalError: data.evalError === true,
      lineno: isCount(data.lineno) ? data.lineno : undefined,
      colno: isCount(data.colno) ? data.colno : undefined,
    };
  }
}
