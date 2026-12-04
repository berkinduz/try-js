import type { PreviewSurface } from "./preview-console-bootstrap.ts";

type ConsoleMethod = "log" | "warn" | "error" | "info";

type PreviewMessage =
  | { type: "console"; method: ConsoleMethod; args: string[] }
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
  if (type !== "console" || !Array.isArray(args)) return;
  if (method !== "log" && method !== "warn" && method !== "error" && method !== "info") return;
  for (const argument of args) {
    if (typeof argument !== "string") return;
  }
  return { type, method, args };
}
