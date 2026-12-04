import { signal } from "@preact/signals";

export const screenshot = signal<{ code: string; trigger: HTMLElement | null } | null>(null);

export function openScreenshotModal(code: string, trigger: HTMLElement | null) {
  screenshot.value = { code, trigger };
}
