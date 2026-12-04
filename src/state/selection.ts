import { signal } from "@preact/signals";

export const selectedText = signal("");

export function setSelection(text: string) {
  selectedText.value = text;
}

export function clearSelection() {
  setSelection("");
}
