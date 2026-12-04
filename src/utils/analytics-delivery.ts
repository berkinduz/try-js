import { track } from "@vercel/analytics";

export type EventProps = Record<string, string | number | boolean>;

declare global {
  interface Window {
    umami?: {
      track: (name: string, data?: EventProps) => void | Promise<unknown>;
    };
  }
}

const pendingUmami: { name: string; props?: EventProps }[] = [];
let stopWaitingForUmami: (() => void) | undefined;

function sendToUmami(name: string, props?: EventProps) {
  try {
    // A blocked collection request may reject asynchronously.
    void Promise.resolve(window.umami?.track(name, props)).catch(() => {});
  } catch { /* Analytics must never interrupt the playground. */ }
}

function flushUmami() {
  if (!window.umami) return;
  stopWaitingForUmami?.();
  for (const event of pendingUmami.splice(0)) sendToUmami(event.name, event.props);
}

function trackUmami(name: string, props?: EventProps) {
  if (typeof window === "undefined") return;
  const script = document.getElementById("umami-tracker");
  if (!script) return;
  const domains = script.getAttribute("data-domains")?.split(",").map(domain => domain.trim());
  if (domains && !domains.includes(window.location.hostname)) return;
  if (window.umami) {
    flushUmami();
    sendToUmami(name, props);
    return;
  }

  // Keep startup events until the deferred tracker loads, with bounded memory
  // and one deadline. Blockers never cause polling or persistent storage.
  if (pendingUmami.length < 50) pendingUmami.push({ name, props: props ? { ...props } : undefined });
  if (stopWaitingForUmami) return;
  const discard = () => { pendingUmami.length = 0; stopWaitingForUmami?.(); };
  const loaded = () => { flushUmami(); discard(); };
  const deadline = window.setTimeout(discard, 15_000);
  stopWaitingForUmami = () => {
    window.clearTimeout(deadline);
    script.removeEventListener("load", loaded);
    script.removeEventListener("error", discard);
    stopWaitingForUmami = undefined;
  };
  script.addEventListener("load", loaded, { once: true });
  script.addEventListener("error", discard, { once: true });
}

/** Send an approved event without letting either integration block the app. */
export function deliverAnalyticsEvent(name: string, props?: EventProps) {
  try {
    track(name, props);
  } catch {
    // Vercel Analytics not available (dev mode, blocked, etc.)
  }
  try {
    trackUmami(name, props);
  } catch {
    // Umami not loaded yet or blocked
  }
}
