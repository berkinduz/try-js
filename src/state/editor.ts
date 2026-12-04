import { signal, computed, batch } from "@preact/signals";
import { decodeFromHash } from "../utils/share";
import { trackEvent } from "../utils/analytics";
import { writeLocal } from "../utils/storage";
import { PLAYGROUND_PATHS, playgroundPath, playgroundSurface, playgroundSurfaceForPath, samePlayground } from "../utils/playground";
import type { AppMode, Language, PlaygroundState, PlaygroundSurface } from "../utils/playground";
import { clearGalleryExample } from "../utils/example-context";
import type { SavedPlayground } from "../utils/library";
import {
  attachSavedPlayground, defaultPlayground, draftForRecovery,
  planPlaygroundReplacement, planSharedReplacement, workspaceOnSurface, type SavedWorkspace,
} from "./editor-document";
import { createEditorPersistence } from "./editor-persistence";

export { PREVIOUS_PLAYGROUND_KEY } from "./editor-persistence";
export { theme } from "./interface-theme";
export { syntaxTheme, setSyntaxTheme } from "./settings";
export type WebTab = "html" | "css" | "js";

const path = window.location.pathname.replace(/\/+$/, "");
const isEmbed = path === "/embed";
const persistence = createEditorPersistence(isEmbed);
const incoming = decodeFromHash(window.location.hash);
export const invalidSharedLink = signal(Boolean(window.location.hash && !incoming));
const routeSurface = playgroundSurfaceForPath(path);
const routeMode = routeSurface === "web" || routeSurface === "react" ? routeSurface : "js";
// Older versions kept the active TypeScript document on the JavaScript URL.
const legacyLanguage = persistence.readLegacyLanguage();
const legacyTypeScript = !path && legacyLanguage === "typescript";
const initial = persistence.loadWorkspace(legacyTypeScript ? "typescript" : routeSurface);
const migrateNamedTypeScript = legacyTypeScript && initial.workspace?.working.language === "typescript";
export const previousPlayground = signal(persistence.readRecovery());
const startupShare = incoming && !isEmbed ? planStartupShare(incoming, initial.workspace) : null;
const initialDocument = startupShare?.document ?? incoming;
const savedWorkspace = signal(startupShare?.releasedWorkspace ? null : initial.workspace);
let scratchStarter: "pending-selection" | "shown" | null = null;

export function isScratchStarter(): boolean {
  return scratchStarter !== null;
}

export function takeScratchStarterSelection(): boolean {
  if (scratchStarter !== "pending-selection") return false;
  scratchStarter = "shown";
  return true;
}

function planStartupShare(next: PlaygroundState, workspace: SavedWorkspace | null) {
  const surface = playgroundSurface(next);
  const replaced = workspaceOnSurface(workspace, surface);
  const previous = replaced?.working ?? persistence.readScratch(surface, false);
  if (!prepareReplacement(draftForRecovery(previous, next), replaced)) {
    return { document: previous, releasedWorkspace: false, blocked: true };
  }
  return { document: next, releasedWorkspace: replaced !== null, blocked: false };
}

function loadScriptScratch(lang: Language, offerStarter: boolean): string {
  const stored = workspaceOnSurface(savedWorkspace.peek(), lang)?.working.code ?? persistence.readScriptScratch(lang);
  const useStarter = offerStarter && stored === null;
  scratchStarter = useStarter ? "pending-selection" : null;
  if (!useStarter) return stored ?? defaultPlayground(lang).code;
  const annotation = lang === "typescript" ? ": number" : "";
  return `// Paste your code here, or change the number below
const number${annotation} = 2;
console.log(number * 3);`;
}

const query = new URLSearchParams(window.location.search);
const offerInitialStarter = !isEmbed && routeMode === "js" && !window.location.hash && !query.has("example") && !query.has("demo");
export const language = signal<Language>(initialDocument?.language ?? (routeSurface === "typescript" || migrateNamedTypeScript ? "typescript" : "javascript"));
export const code = signal<string>(
  initialDocument && (initialDocument.mode === "js" || !initialDocument.mode)
    ? initialDocument.code
    : loadScriptScratch(language.value, offerInitialStarter),
);
export const draftStorageUnavailable = signal(!initial.persisted || startupShare?.blocked === true);

// Keep embed hashes so reload and back/forward can reopen the selected example.
if (!isEmbed && (initialDocument || migrateNamedTypeScript)) {
  const destination = initialDocument ? playgroundPath(initialDocument) : PLAYGROUND_PATHS.typescript;
  history.replaceState(history.state, "", destination + window.location.search);
}

export function setLanguage(lang: Language) {
  if (mode.peek() === "js") {
    navigatePlayground(lang);
    return;
  }
  if (lang === language.value) return;
  clearGalleryExample();
  saveDraft();
  selectLanguage(lang);
}

function selectLanguage(lang: Language, enteringScript = false) {
  if (!isEmbed) writeLocal("jspark:language", lang);
  const changed = lang !== language.peek();
  if (!changed && !enteringScript) return;
  if (changed) trackEvent("language_switch", { language: lang });
  batch(() => {
    language.value = lang;
    code.value = loadScriptScratch(lang, !isEmbed && mode.peek() === "js");
  });
}

export function setCode(newCode: string) {
  scratchStarter = null;
  code.value = newCode;
  saveNamedDraft();
}

export const mode = signal<AppMode>(initialDocument ? initialDocument.mode ?? "js" : routeMode);

const working = savedWorkspace.peek()?.working;
const webDraft = initialDocument?.mode === "web" ? initialDocument : working?.mode === "web" ? working : persistence.readScratch("web");
export const webHtml = signal(webDraft.html);
export const webCss = signal(webDraft.css);
export const webJs = signal(webDraft.webJs);
export const webActiveTab = signal<WebTab>("html");

const reactDraft = initialDocument?.mode === "react" ? initialDocument : working?.mode === "react" ? working : persistence.readScratch("react");
export const reactCode = signal(reactDraft.code);
export const reactCss = signal(reactDraft.css);
export const reactActiveTab = signal<"jsx" | "css">("jsx");
export const playgroundVersion = signal(0);

export const currentSurface = computed<PlaygroundSurface>(() => mode.value === "js" ? language.value : mode.value);
export const openedSavedPlayground = computed(() => savedWorkspace.value?.saved ?? null);
export const activeSavedPlayground = computed(() => workspaceOnSurface(savedWorkspace.value, currentSurface.value)?.saved ?? null);

export function setActiveSavedPlayground(entry: SavedPlayground | null): void {
  if (isEmbed) return;
  savedWorkspace.value = entry ? attachSavedPlayground(entry, capturePlayground(), savedWorkspace.value) : null;
  persistence.writeWorkspace(savedWorkspace.peek());
}

export function captureSavedPlayground(): PlaygroundState | null {
  const workspace = savedWorkspace.value;
  return workspace ? activeSavedPlayground.value ? capturePlayground() : workspace.working : null;
}

function saveNamedDraft(): boolean | undefined {
  const workspace = savedWorkspace.peek();
  if (!workspace || !activeSavedPlayground.peek()) return;
  const working = capturePlayground();
  if (!samePlayground(workspace.working, working)) savedWorkspace.value = { ...workspace, working };
  const saved = persistence.writeWorkspace(savedWorkspace.peek());
  draftStorageUnavailable.value = !saved;
  return saved;
}

export function setReactCode(newCode: string) {
  reactCode.value = newCode;
  saveNamedDraft();
}

export function setReactCss(newCss: string) {
  reactCss.value = newCss;
  saveNamedDraft();
}

export function setMode(m: AppMode) {
  navigatePlayground(m === "js" ? language.peek() : m);
}

/** Switch modes without replacing the working draft of either mode. */
export function navigatePlayground(surface: PlaygroundSurface) {
  const path = PLAYGROUND_PATHS[surface];
  if (!isEmbed && window.location.pathname !== path) history.pushState(null, "", path);
  activateSurface(surface);
}

function activateSurface(surface: PlaygroundSurface) {
  if (currentSurface.peek() === surface) return;
  const next = surface === "web" || surface === "react" ? surface : "js";
  const previous = mode.peek();
  clearGalleryExample();
  saveDraft();
  batch(() => {
    if (previous !== next) {
      trackEvent("mode_switch", { mode: next });
      mode.value = next;
      if (!isEmbed) writeLocal("jspark:mode", next);
    }
    if (surface === "javascript" || surface === "typescript") selectLanguage(surface, previous !== "js");
  });
  if (previous !== "js" && next !== "js") {
    trackEvent("web_submode_switch", { from: previous === "web" ? "vanilla" : "react", to: next === "web" ? "vanilla" : "react" });
  }
}

export function setWebCode(tab: WebTab, newCode: string) {
  if (tab === "html") webHtml.value = newCode;
  else if (tab === "css") webCss.value = newCode;
  else webJs.value = newCode;
  saveNamedDraft();
}

export function setWebActiveTab(tab: WebTab) {
  webActiveTab.value = tab;
}

export function getWebCode(tab: WebTab): string {
  if (tab === "html") return webHtml.value;
  if (tab === "css") return webCss.value;
  return webJs.value;
}

export function capturePlayground(): PlaygroundState {
  if (mode.value === "web") {
    return { mode: "web", language: "javascript", code: "", html: webHtml.value, css: webCss.value, webJs: webJs.value };
  }
  if (mode.value === "react") {
    return { mode: "react", language: "javascript", code: reactCode.value, css: reactCss.value };
  }
  return { mode: "js", language: language.value, code: code.value };
}

function captureRecoveryDraft(): PlaygroundState {
  const current = capturePlayground();
  return current.mode === "js" && isScratchStarter() ? { ...current, code: "" } : current;
}

/** Flush synchronously before navigation; a debounce must never lose the latest keystrokes. */
export function saveDraft(): boolean {
  if (isEmbed) return true;
  const named = saveNamedDraft();
  if (named !== undefined) return named;
  const saved = [persistence.retryWorkspace(), persistence.writeScratch(capturePlayground())].every(Boolean);
  draftStorageUnavailable.value = !saved;
  return saved;
}

/** Assign a validated playground inside the caller's batch, without navigation or storage writes. */
function setPlaygroundState(next: PlaygroundState): void {
  clearGalleryExample();
  scratchStarter = null;
  if (next.mode === "web") {
    webHtml.value = next.html;
    webCss.value = next.css;
    webJs.value = next.webJs;
    webActiveTab.value = "html";
  } else if (next.mode === "react") {
    reactCode.value = next.code;
    reactCss.value = next.css;
  } else {
    language.value = next.language;
    code.value = next.code;
  }
  mode.value = next.mode ?? "js";
}

/** Release the named editor without writing its code into any normal draft. */
function releaseSavedWorkspace(): PlaygroundSurface | undefined {
  const workspace = savedWorkspace.value;
  if (!workspace) return;
  const surface = playgroundSurface(workspace.working);
  const previousMode = mode.value;
  const previousLanguage = language.value;
  if (surface === "web" || surface === "react" || surface === previousLanguage) {
    setPlaygroundState(persistence.readScratch(surface));
    mode.value = previousMode;
    // JS and TS share one signal; keep the visible language when the saved editor is paused.
    if (surface !== "web" && surface !== "react") language.value = previousLanguage;
  }
  setActiveSavedPlayground(null);
  return workspace.returnSurface;
}

export function openNamedPlayground(entry: SavedPlayground): void {
  if (isEmbed) return;
  if (!saveDraft()) throw new Error("Autosave is unavailable. Download your current playground before opening another one.");
  batch(() => {
    const returnSurface = releaseSavedWorkspace() ?? currentSurface.value;
    savedWorkspace.value = { saved: entry, working: entry.state, returnSurface };
    setPlaygroundState(entry.state);
    if (entry.state.mode === "js") writeLocal("jspark:language", entry.state.language);
    history.pushState(null, "", playgroundPath(entry.state));
    ++playgroundVersion.value;
  });
  saveDraft();
}

export function closeNamedPlayground(): void {
  if (!savedWorkspace.value || isEmbed) return;
  batch(() => {
    const returnSurface = releaseSavedWorkspace()!;
    const previous = persistence.readScratch(returnSurface);
    setPlaygroundState(previous);
    if (previous.mode === "js") writeLocal("jspark:language", previous.language);
    history.pushState(null, "", playgroundPath(previous));
    ++playgroundVersion.value;
  });
  saveDraft();
}

function prepareReplacement(recovery: PlaygroundState | null, workspace: SavedWorkspace | null): boolean {
  // Identical incoming code still needs a durable copy if the named record is dirty.
  const dirtyWorkingCopy = workspace && !samePlayground(workspace.working, workspace.saved.state) ? workspace.working : null;
  const backup = recovery ?? dirtyWorkingCopy;
  if (backup) {
    if (!persistence.writeRecovery(backup)) return false;
    previousPlayground.value = backup;
  }
  return !workspace || persistence.clearWorkspaceBeforeReplacement(workspace);
}

function canReplaceDraft(recovery: PlaygroundState | null, releasesWorkspace: boolean): boolean {
  if (saveDraft() && prepareReplacement(recovery, releasesWorkspace ? savedWorkspace.peek() : null)) return true;
  draftStorageUnavailable.value = true;
  return false;
}

function applyEmbeddedPlayground(next: PlaygroundState): void {
  batch(() => {
    setPlaygroundState(next);
    ++playgroundVersion.value;
  });
}

export function applyPlayground(value: PlaygroundState, allowLargeRecovery = false): void {
  const plan = planPlaygroundReplacement(value, captureRecoveryDraft(), savedWorkspace.value, allowLargeRecovery);
  if (isEmbed) {
    applyEmbeddedPlayground(plan.next);
    return;
  }
  if (!canReplaceDraft(plan.recovery, plan.releasesWorkspace)) {
    throw new Error("Autosave is unavailable. Download your current playground before opening another one.");
  }
  batch(() => {
    if (plan.releasesWorkspace) releaseSavedWorkspace();
    setPlaygroundState(plan.next);
    if (plan.next.mode === "js") writeLocal("jspark:language", plan.next.language);
    history.pushState(null, "", playgroundPath(plan.next));
    ++playgroundVersion.value;
  });
  saveDraft();
}

/** Start from this mode's original defaults, keeping all named saves and the previous draft. */
export function startNewPlayground(): void {
  applyPlayground(defaultPlayground(currentSurface.value));
}

/** Recovery is not an import: an existing local draft must remain recoverable at its original size. */
export function restorePreviousDraft(): void {
  const previous = persistence.readRecovery();
  if (!previous) throw new Error("The previous draft could not be restored.");
  applyPlayground(previous, true);
}

/** Consume the new hash once, including browsers that emit both popstate and hashchange. */
function openSharedPlayground(): boolean {
  const next = decodeFromHash(window.location.hash);
  invalidSharedLink.value = Boolean(window.location.hash && !next);
  if (!next) return false;
  if (isEmbed) {
    applyEmbeddedPlayground(next);
    return true;
  }

  const current = captureRecoveryDraft();
  const plan = planSharedReplacement(next, current, savedWorkspace.peek(), persistence.readScratch);
  if (!canReplaceDraft(plan.recovery, plan.releasesWorkspace)) {
    history.replaceState(history.state, "", playgroundPath(current) + window.location.search);
    return true;
  }
  batch(() => {
    if (plan.releasesWorkspace) releaseSavedWorkspace();
    setPlaygroundState(next);
    if (next.mode === "js" || next.mode === undefined) writeLocal("jspark:language", next.language);
    history.replaceState(history.state, "", playgroundPath(next) + window.location.search);
    ++playgroundVersion.value;
  });
  saveDraft();
  return true;
}

window.addEventListener("pagehide", saveDraft);
window.addEventListener("popstate", () => {
  // Embedded examples follow hashchange; the /embed path does not identify their mode.
  if (isEmbed || openSharedPlayground()) return;
  activateSurface(playgroundSurfaceForPath(window.location.pathname));
});

window.addEventListener("hashchange", openSharedPlayground);
