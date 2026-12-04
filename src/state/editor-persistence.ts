import { defaultPlayground } from "./editor-document";
import type { SavedWorkspace } from "./editor-document";
import { parseSavedPlayground, readLibrary } from "../utils/library";
import { parsePlayground, playgroundSurface } from "../utils/playground";
import type { Language, PlaygroundState, PlaygroundSurface } from "../utils/playground";
import { readLocal, readSession, writeLocal, writeSession } from "../utils/storage";

const LEGACY_ACTIVE_KEY = "tryjs:active-playgrounds:v1";
const SAVED_WORKSPACE_KEY = "tryjs:saved-workspace:v1";
export const PREVIOUS_PLAYGROUND_KEY = "jspark:previous-playground:v1";
const SURFACES: readonly PlaygroundSurface[] = ["javascript", "typescript", "web", "react"];

interface LoadedWorkspace {
  workspace: SavedWorkspace | null;
  sharedRecovery: PlaygroundState | null;
  persisted: boolean;
}

const emptyWorkspace: LoadedWorkspace = { workspace: null, sharedRecovery: null, persisted: true };

export function createEditorPersistence(embedded: boolean) {
  let persistedWorkspace: SavedWorkspace | null | undefined;
  let pendingWorkspace: SavedWorkspace | null | undefined;
  let retireLegacy = false;

  function readScratch(surface: "web", useDefaults?: boolean): Extract<PlaygroundState, { mode: "web" }>;
  function readScratch(surface: "react", useDefaults?: boolean): Extract<PlaygroundState, { mode: "react" }>;
  function readScratch(surface: PlaygroundSurface, useDefaults?: boolean): PlaygroundState;
  function readScratch(surface: PlaygroundSurface, useDefaults = true): PlaygroundState {
    const defaults = defaultPlayground(surface);
    if (embedded) return defaults;
    if (defaults.mode === "web") return {
      ...defaults,
      html: readLocal("jspark:web:html") ?? (useDefaults ? defaults.html : ""),
      css: readLocal("jspark:web:css") ?? (useDefaults ? defaults.css : ""),
      webJs: readLocal("jspark:web:js") ?? (useDefaults ? defaults.webJs : ""),
    };
    if (defaults.mode === "react") return {
      ...defaults,
      code: readLocal("jspark:react:code") ?? (useDefaults ? defaults.code : ""),
      css: readLocal("jspark:react:css") ?? (useDefaults ? defaults.css : ""),
    };
    return { ...defaults, code: readLocal(`jspark:code:${surface}`) ?? defaults.code };
  }

  function writeScratch(draft: PlaygroundState): boolean {
    if (embedded) return true;
    if (draft.mode === "web") return [
      writeLocal("jspark:web:html", draft.html),
      writeLocal("jspark:web:css", draft.css),
      writeLocal("jspark:web:js", draft.webJs),
    ].every(Boolean);
    if (draft.mode === "react") return [
      writeLocal("jspark:react:code", draft.code), writeLocal("jspark:react:css", draft.css),
    ].every(Boolean);
    return writeLocal(`jspark:code:${draft.language}`, draft.code);
  }

  function writeWorkspace(workspace: SavedWorkspace | null): boolean {
    if (embedded) return true;
    if (workspace !== persistedWorkspace) {
      if (!writeSession(SAVED_WORKSPACE_KEY, JSON.stringify(workspace))) {
        persistedWorkspace = undefined;
        pendingWorkspace = workspace;
        return false;
      }
      persistedWorkspace = workspace;
    }
    pendingWorkspace = undefined;
    if (retireLegacy && writeSession(LEGACY_ACTIVE_KEY, "{}")) retireLegacy = false;
    return true;
  }

  function retryWorkspace(): boolean {
    return pendingWorkspace === undefined || writeWorkspace(pendingWorkspace);
  }

  function restoreWorkspace(workspace: SavedWorkspace, shared: PlaygroundState | null): LoadedWorkspace {
    if (shared && playgroundSurface(shared) === playgroundSurface(workspace.working)) {
      return { workspace: null, sharedRecovery: workspace.working, persisted: writeWorkspace(null) };
    }
    return { workspace, sharedRecovery: null, persisted: !retireLegacy || writeWorkspace(workspace) };
  }

  function loadLegacyWorkspace(surface: PlaygroundSurface, shared: PlaygroundState | null): LoadedWorkspace {
    const legacy = JSON.parse(readSession(LEGACY_ACTIVE_KEY) ?? "null")?.[surface];
    if (!legacy) return emptyWorkspace;
    const entry = readLibrary(window.localStorage).find(item => item.id === legacy.id && playgroundSurface(item.state) === surface);
    if (!entry || typeof legacy.updatedAt !== "number") return emptyWorkspace;

    // Commit the replacement before retiring legacy metadata so an immediate reload can recover either format.
    retireLegacy = true;
    const workspace = { saved: { ...entry, updatedAt: legacy.updatedAt }, working: readScratch(surface), returnSurface: surface };
    return restoreWorkspace(workspace, shared);
  }

  function loadWorkspace(surface: PlaygroundSurface, shared: PlaygroundState | null): LoadedWorkspace {
    if (embedded) return emptyWorkspace;
    try {
      const record = readSession(SAVED_WORKSPACE_KEY);
      if (record === null) return loadLegacyWorkspace(surface, shared);
      const raw = JSON.parse(record);
      const saved = parseSavedPlayground(raw?.saved);
      const working = parsePlayground(raw?.working, Infinity);
      if (!saved || !working || playgroundSurface(saved.state) !== playgroundSurface(working) || !SURFACES.includes(raw.returnSurface)) {
        return emptyWorkspace;
      }
      return restoreWorkspace({ saved, working, returnSurface: raw.returnSurface }, shared);
    } catch {
      // Invalid tab metadata does not affect normal scratch drafts or named saves.
      return emptyWorkspace;
    }
  }

  function readRecovery(): PlaygroundState | null {
    if (embedded) return null;
    try { return parsePlayground(JSON.parse(readLocal(PREVIOUS_PLAYGROUND_KEY) ?? "null"), Infinity); }
    catch { return null; }
  }

  function writeRecovery(state: PlaygroundState): boolean {
    if (embedded) return true;
    return writeLocal(PREVIOUS_PLAYGROUND_KEY, JSON.stringify(state));
  }

  function readLanguage(): Language {
    return !embedded && readLocal("jspark:language") === "typescript" ? "typescript" : "javascript";
  }

  return { loadWorkspace, readScratch, writeScratch, writeWorkspace, retryWorkspace, readRecovery, writeRecovery, readLanguage };
}
