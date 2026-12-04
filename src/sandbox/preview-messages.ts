import type { PreviewSurface } from "./preview-console-bootstrap.ts";
import type { ExecutionError } from "./execution-source.ts";
import type { SerializedValue } from "../utils/format.ts";

type ConsoleMethod = "log" | "warn" | "error" | "info";

type PreviewMessage =
  | { type: "console"; method: ConsoleMethod; args: SerializedValue[] }
  | { type: "error"; errorType: "error" | "unhandledrejection"; category: "syntax" | "runtime"; message: string; error: ExecutionError }
  | { type: "preview-success" }
  | { type: "preview-retry" };

export function readPreviewMessage(
  event: Pick<MessageEvent<unknown>, "data" | "source" | "origin">,
  frame: Window | null | undefined,
  surface: PreviewSurface,
  generation: number,
): PreviewMessage | undefined {
  // The sandbox has an opaque origin. Its WindowProxy and generation identify the document.
  if (!frame || event.source !== frame || event.origin !== "null") return;
  if (generation < 1 || !Number.isSafeInteger(generation)) return;
  if (!event.data || typeof event.data !== "object" || Array.isArray(event.data)) return;
  const { source, generation: receivedGeneration, type, method, args } = event.data as Record<string, unknown>;
  if (source !== `tryjs-${surface}` || receivedGeneration !== generation) return;

  if (type === "preview-success") return { type };
  if (type === "preview-retry" && surface === "react") return { type };
  if (type === "error") {
    const { category, errorType, message, stack, filename, lineno, colno, errorName } = event.data as Record<string, unknown>;
    if ((category !== "syntax" && category !== "runtime") || typeof message !== "string" ||
        (errorType !== "error" && errorType !== "unhandledrejection")) return;
    return { type, category, errorType, message, error: {
      stack: typeof stack === "string" ? stack : undefined,
      filename: typeof filename === "string" ? filename : undefined,
      errorName: typeof errorName === "string" ? errorName : undefined,
      lineno: typeof lineno === "number" && Number.isSafeInteger(lineno) && lineno > 0 ? lineno : undefined,
      colno: typeof colno === "number" && Number.isSafeInteger(colno) && colno > 0 ? colno : undefined,
    } };
  }
  if (type !== "console" || !Array.isArray(args)) return;
  if (method !== "log" && method !== "warn" && method !== "error" && method !== "info") return;
  const values: SerializedValue[] = [];
  for (const value of args) {
    if (value === null) {
      values.push({ type: "null" });
      continue;
    }
    switch (typeof value) {
      case "string": values.push({ type: "string", value }); break;
      case "number": values.push({ type: "number", value }); break;
      case "boolean": values.push({ type: "boolean", value }); break;
      case "undefined": values.push({ type: "undefined" }); break;
      case "bigint": values.push({ type: "bigint", value: String(value) }); break;
      default: return;
    }
  }
  return { type, method, args: values };
}
