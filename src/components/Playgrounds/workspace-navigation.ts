import { signal } from "@preact/signals";
import { currentSurface, navigatePlayground, playgroundVersion } from "../../state/editor";
import { PLAYGROUND_PATHS, type PlaygroundSurface } from "../../utils/playground";
import { reloadEditor } from "../../utils/reload-editor";
import { showToast } from "../Toast/Toast";
import { workspaceForSurface } from "./workspace-modules";

export const pendingWorkspace = signal<PlaygroundSurface>();
let navigationId = 0;

export async function switchWorkspace(surface: PlaygroundSurface) {
  const id = ++navigationId;
  const workspace = workspaceForSurface(surface);
  if (workspace.component.peek()) {
    pendingWorkspace.value = undefined;
    navigatePlayground(surface);
    return;
  }

  const origin = window.location.href;
  const originSurface = currentSurface.peek();
  const originVersion = playgroundVersion.peek();
  const isCurrent = () => id === navigationId && origin === window.location.href &&
    originSurface === currentSurface.peek() && originVersion === playgroundVersion.peek();
  pendingWorkspace.value = surface;
  try {
    await workspace.load();
    if (isCurrent()) navigatePlayground(surface);
  } catch {
    if (isCurrent()) notifyWorkspaceLoadFailure(PLAYGROUND_PATHS[surface]);
  } finally {
    if (id === navigationId) pendingWorkspace.value = undefined;
  }
}

export function notifyWorkspaceLoadFailure(path: string) {
  showToast("The editor could not load", "error", 7000, {
    label: "Reload editor",
    onClick: () => void reloadEditor(undefined, path),
  });
}
