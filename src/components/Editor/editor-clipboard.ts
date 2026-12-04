import { computed, signal } from "@preact/signals";
import type { EditorState } from "@codemirror/state";
import {
  code, getWebCode, language, mode, playgroundVersion, reactActiveTab, reactCode, reactCss, webActiveTab,
} from "../../state/editor";
import { clearSelection, setSelection } from "../../state/selection";
import type { FormatLanguage } from "../../utils/code-format";
import { showToast } from "../Toast/Toast";

const copiedEditor = signal<string | null>(null);
let copyAttempt = 0;
let feedbackTimer: ReturnType<typeof setTimeout> | undefined;

function activeEditorKey() {
  return `${playgroundVersion.value}:${mode.value}:${activeEditorDialect()}`;
}

export const didCopyActiveEditor = computed(() => copiedEditor.value === activeEditorKey());

export function activeEditorContent() {
  if (mode.value === "web") return getWebCode(webActiveTab.value);
  if (mode.value === "react") return reactActiveTab.value === "jsx" ? reactCode.value : reactCss.value;
  return code.value;
}

export function activeEditorDialect(): FormatLanguage {
  if (mode.value === "web") return webActiveTab.value === "js" ? "javascript" : webActiveTab.value;
  if (mode.value === "react") return reactActiveTab.value;
  return language.value;
}

export function updateEditorSelection({ state }: { state: EditorState }) {
  const { from, to } = state.selection.main;
  if (from === to) clearSelection();
  else setSelection(state.sliceDoc(from, to));
}

export async function copyActiveCode() {
  const content = activeEditorContent();
  if (!content.trim()) return;
  const target = activeEditorKey();
  const attempt = ++copyAttempt;
  try {
    await navigator.clipboard.writeText(content);
    if (attempt !== copyAttempt) return;
    clearTimeout(feedbackTimer);
    copiedEditor.value = target;
    feedbackTimer = setTimeout(() => { copiedEditor.value = null; }, 1500);
  } catch {
    if (attempt !== copyAttempt) return;
    copiedEditor.value = null;
    showToast("Could not copy code. Select it in the editor and copy it manually.", "error", 4500);
  }
}
