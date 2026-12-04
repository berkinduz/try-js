import {
  DEFAULT_JS_CODE, DEFAULT_TS_CODE, DEFAULT_WEB_HTML, DEFAULT_WEB_CSS,
  DEFAULT_WEB_JS, DEFAULT_REACT_CODE, DEFAULT_REACT_CSS,
} from "../utils/constants.ts";
import type { SavedPlayground } from "../utils/library";
import { parsePlayground, playgroundSurface, playgroundText, samePlayground } from "../utils/playground.ts";
import type { AppMode, PlaygroundState, PlaygroundSurface } from "../utils/playground";

export interface SavedWorkspace {
  saved: SavedPlayground;
  working: PlaygroundState;
  returnSurface: PlaygroundSurface;
}

export function modeForPath(path: string): AppMode {
  return path === "/web" ? "web" : path === "/react" ? "react" : "js";
}

export function defaultPlayground(surface: PlaygroundSurface): PlaygroundState {
  if (surface === "web") return {
    mode: "web", language: "javascript", code: "",
    html: DEFAULT_WEB_HTML, css: DEFAULT_WEB_CSS, webJs: DEFAULT_WEB_JS,
  };
  if (surface === "react") return {
    mode: "react", language: "javascript", code: DEFAULT_REACT_CODE, css: DEFAULT_REACT_CSS,
  };
  return { mode: "js", language: surface, code: surface === "typescript" ? DEFAULT_TS_CODE : DEFAULT_JS_CODE };
}

export function workspaceOnSurface(workspace: SavedWorkspace | null, surface: PlaygroundSurface): SavedWorkspace | null {
  return workspace && playgroundSurface(workspace.working) === surface ? workspace : null;
}

export function attachSavedPlayground(saved: SavedPlayground, current: PlaygroundState, workspace: SavedWorkspace | null): SavedWorkspace {
  const currentSurface = playgroundSurface(current);
  const savedSurface = playgroundSurface(saved.state);
  const previous = workspaceOnSurface(workspace, savedSurface);
  return {
    saved,
    working: savedSurface !== currentSurface && previous ? previous.working : current,
    returnSurface: workspace?.returnSurface ?? currentSurface,
  };
}

export function draftForRecovery(previous: PlaygroundState, next: PlaygroundState): PlaygroundState | null {
  return playgroundText(previous).trim() && !samePlayground(previous, next) ? previous : null;
}

export function planPlaygroundReplacement(
  value: PlaygroundState,
  current: PlaygroundState,
  workspace: SavedWorkspace | null,
  allowLargeRecovery: boolean,
) {
  const next = parsePlayground(value, allowLargeRecovery ? Infinity : undefined);
  if (!next) throw new Error("This file does not contain a supported playground.");

  const replaced = workspaceOnSurface(workspace, playgroundSurface(next));
  if (replaced && !workspaceOnSurface(replaced, playgroundSurface(current)) && !samePlayground(replaced.working, replaced.saved.state)) {
    throw new Error("Save or close your open playground before replacing its code.");
  }
  if (!allowLargeRecovery && playgroundText(current).trim() && !parsePlayground(current)) {
    throw new Error("The current playground is too large for draft recovery. Copy its code before opening another playground.");
  }
  return { next, releasesWorkspace: replaced !== null, recovery: draftForRecovery(current, next) };
}

export function planSharedReplacement(
  next: PlaygroundState,
  current: PlaygroundState,
  workspace: SavedWorkspace | null,
  readScratch: (surface: PlaygroundSurface) => PlaygroundState,
) {
  const surface = playgroundSurface(next);
  const replaced = workspaceOnSurface(workspace, surface);
  const previous = playgroundSurface(current) === surface ? current : replaced?.working ?? readScratch(surface);
  return { releasesWorkspace: replaced !== null, recovery: draftForRecovery(previous, next) };
}
