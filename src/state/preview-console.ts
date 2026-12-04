import { computed, signal } from "@preact/signals";
import type { SourceLocation, SourceSnapshot } from "../sandbox/source-location";
import type { OutputEntry } from "./console";
import { playgroundVersion, reactCode, webJs } from "./editor";

export const previewConsoles = {
  web: signal<OutputEntry[]>([]),
  react: signal<OutputEntry[]>([]),
};

interface PreviewRunStatus { running: boolean; duration: number | null }
export const previewRunStatus = {
  web: signal<PreviewRunStatus>({ running: false, duration: null }),
  react: signal<PreviewRunStatus>({ running: false, duration: null }),
};

export const previewSources = {
  web: computed<SourceSnapshot>(() => ({ code: webJs.value, language: "javascript", version: playgroundVersion.value })),
  react: computed<SourceSnapshot>(() => ({ code: reactCode.value, language: "javascript", version: playgroundVersion.value })),
};

export const previewNavigation = {
  web: signal<SourceLocation | null>(null),
  react: signal<SourceLocation | null>(null),
};
