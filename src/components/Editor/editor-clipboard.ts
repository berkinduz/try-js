import type { EditorState } from "@codemirror/state";
import {
  code, getWebCode, language, mode, reactActiveTab, reactCode, reactCss, webActiveTab,
} from "../../state/editor";
import { clearSelection, setSelection } from "../../state/selection";
import type { FormatLanguage } from "../../utils/code-format";
import { showToast } from "../Toast/Toast";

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
  try {
    await navigator.clipboard.writeText(content);
    showToast("Code copied");
  } catch {
    showToast("Could not copy code. Select it in the editor and copy it manually.", "error", 4500);
  }
}
