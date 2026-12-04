import { defaultPlayground } from "./editor-document";
import type { SavedWorkspace } from "./editor-document";
import { parseSavedPlayground, readLibrary } from "../utils/library";
import { parsePlayground, playgroundSurface } from "../utils/playground";
import type { Language, PlaygroundState, PlaygroundSurface } from "../utils/playground";
import { readLocal, readSession, writeLocal, writeSession } from "../utils/storage";

const LEGACY_ACTIVE_KEY = "tryjs:active-playgrounds:v1";
const SAVED_WORKSPACE_KEY = "tryjs:saved-workspace:v1";
const ROUTE_MIGRATION_KEY = "tryjs:typescript-route:v1";
export const PREVIOUS_PLAYGROUND_KEY = "jspark:previous-playground:v1";
const SURFACES: readonly PlaygroundSurface[] = ["javascript", "typescript", "web", "react"];

interface LoadedWorkspace {
  workspace: SavedWorkspace | null;
  persisted: boolean;
}

const emptyWorkspace: LoadedWorkspace = { workspace: null, persisted: true };

export function createEditorPersistence(embedded: boolean) {
  let persistedWorkspace: SavedWorkspace | null | undefined;
  let pendingWorkspace: SavedWorkspace | null | undefined;
  let retireLegacy = false;

  function readScriptScratch(language: Language): string | null {
    return embedded ? null : readLocal(`jspark:code:${language}`);
  }

  function readScratch(surface: "web", useDefaults?: boolean): Extract<PlaygroundState, { mode: "web" }>;
  function readScratch(surface: "react", useDefaults?: boolean): Extract<PlaygroundState, { mode: "react" }>;
  function readScratch(surface: PlaygroundSurface, useDefaults?: boolean): PlaygroundState;
  function readScratch(surface: PlaygroundSurface, useDefaults = true): PlaygroundState {
    const defaults = defaultPlayground(surface);
    if (embedded) return defaults;
    if (defaults.mode === "web") {
      const html = readLocal("jspark:web:html");
      const css = readLocal("jspark:web:css");
      const webJs = readLocal("jspark:web:js");
      if (useDefaults && html === null && css === null && webJs === null) return defaults;
      return { ...defaults, html: html ?? "", css: css ?? "", webJs: webJs ?? "" };
    }
    if (defaults.mode === "react") return {
      ...defaults,
      code: readLocal("jspark:react:code") ?? (useDefaults ? defaults.code : ""),
      css: readLocal("jspark:react:css") ?? (useDefaults ? defaults.css : ""),
    };
    return { ...defaults, code: readScriptScratch(defaults.language) ?? defaults.code };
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

  function clearWorkspaceBeforeReplacement(workspace: SavedWorkspace): boolean {
    if (writeWorkspace(null)) return true;
    // A failed removal must never leave a pending tombstone for scratch autosave to retry.
    writeWorkspace(workspace);
    return false;
  }

  function loadLegacyWorkspace(surface: PlaygroundSurface): LoadedWorkspace {
    const legacy = JSON.parse(readSession(LEGACY_ACTIVE_KEY) ?? "null")?.[surface];
    if (!legacy) return emptyWorkspace;
    const entry = readLibrary(window.localStorage).find(item => item.id === legacy.id && playgroundSurface(item.state) === surface);
    if (!entry || typeof legacy.updatedAt !== "number") return emptyWorkspace;

    // Commit the replacement before retiring legacy metadata so an immediate reload can recover either format.
    retireLegacy = true;
    const workspace = { saved: { ...entry, updatedAt: legacy.updatedAt }, working: readScratch(surface), returnSurface: surface };
    return { workspace, persisted: writeWorkspace(workspace) };
  }

  function loadWorkspace(surface: PlaygroundSurface): LoadedWorkspace {
    if (embedded) return emptyWorkspace;
    try {
      const record = readSession(SAVED_WORKSPACE_KEY);
      if (record === null) return loadLegacyWorkspace(surface);
      const raw = JSON.parse(record);
      const saved = parseSavedPlayground(raw?.saved);
      const working = parsePlayground(raw?.working, Infinity);
      if (!saved || !working || playgroundSurface(saved.state) !== playgroundSurface(working) || !SURFACES.includes(raw.returnSurface)) {
        return emptyWorkspace;
      }
      return { workspace: { saved, working, returnSurface: raw.returnSurface }, persisted: true };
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
    // The current document is released only after recovery survives a reload.
    try {
      window.localStorage.setItem(PREVIOUS_PLAYGROUND_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function readLegacyLanguage(): Language {
    if (embedded || readSession(ROUTE_MIGRATION_KEY) === "1") return "javascript";
    writeSession(ROUTE_MIGRATION_KEY, "1");
    return readLocal("jspark:language") === "typescript" ? "typescript" : "javascript";
  }

  return {
    loadWorkspace, readScratch, readScriptScratch, writeScratch, writeWorkspace, clearWorkspaceBeforeReplacement,
    retryWorkspace, readRecovery, writeRecovery, readLegacyLanguage,
  };
}
