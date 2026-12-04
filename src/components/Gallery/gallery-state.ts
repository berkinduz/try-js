import { signal } from "@preact/signals";

export const galleryOpen = signal(false);
let opener: HTMLElement | null = null;
let editorFocusRequested = false;

export function openGallery() {
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  galleryOpen.value = true;
}

export function closeGallery() {
  galleryOpen.value = false;
}

export function restoreGalleryFocus() {
  if (!editorFocusRequested) opener?.focus({ preventScroll: true });
  opener = null;
}

export function requestGalleryEditorFocus() {
  editorFocusRequested = true;
}

export function focusGalleryEditor() {
  if (!editorFocusRequested) return;
  const editor = [...document.querySelectorAll<HTMLElement>(".cm-content")].find(
    (element) => element.getClientRects().length > 0,
  );
  if (!editor) return;
  editorFocusRequested = false;
  editor.focus({ preventScroll: true });
}
