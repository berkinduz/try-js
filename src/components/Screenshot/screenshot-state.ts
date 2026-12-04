import { signal } from "@preact/signals";
import type { FormatLanguage } from "../../utils/code-format";

export const screenshot = signal<{ code: string; trigger: HTMLElement | null; language: FormatLanguage } | null>(null);

export function openScreenshotModal(code: string, trigger: HTMLElement | null, language: FormatLanguage = "javascript") {
  screenshot.value = { code, trigger, language };
}
