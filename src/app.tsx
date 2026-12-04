import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { effect } from "@preact/signals";
import { Editor } from "./components/Editor/Editor";
import { Console } from "./components/Console/Console";
import { Toolbar } from "./components/Toolbar/Toolbar";
import { StatusBar } from "./components/StatusBar/StatusBar";
import { SplitPane } from "./components/SplitPane/SplitPane";
import { code, language, mode, saveDraft, draftStorageUnavailable, playgroundVersion } from "./state/editor";
import { addConsoleEntry, addErrorEntry, clearConsole, consoleOutput, executionTime, isLoadingModules, isRunning, typeCheckStatus } from "./state/console";
import { autoRunDelay } from "./state/settings";
import { createExecutor } from "./sandbox/executor";
import { useKeyboard } from "./hooks/useKeyboard";
import { ToastContainer, showToast } from "./components/Toast/Toast";
import { Gallery } from "./components/Gallery/Gallery";
import { ScreenshotModal } from "./components/Screenshot/ScreenshotModal";
import { embedMode } from "./state/ui";
import { EmbedOpenLink } from "./components/Playgrounds/EmbedOpenLink";
import { PlaygroundLibrary } from "./components/Playgrounds/PlaygroundLibrary";
import { trackEvent, trackPlaygroundEntered } from "./utils/analytics";
import { MOBILE_BREAKPOINT } from "./utils/constants";
import { WebPlaygroundPage } from "./components/WebPlayground/WebPlaygroundPage";
import { isCurrentLocation } from "./sandbox/source-location";
import type { SourceLocation } from "./sandbox/source-location";
import { NotFoundPage } from "./components/NotFoundPage";
import { getPageSeo, normalizePath } from "./data/seo";
import { applySeo } from "./utils/seo";
import "./components/MobilePanels.css";

export function App() {
  const [, setLocation] = useState(window.location.pathname);
  const path = normalizePath(window.location.pathname);
  const isEmbed = embedMode.value;
  const currentMode = mode.value;
  const surface = currentMode === "js" ? language.value : currentMode;
  const seo = getPageSeo(path);
  useEffect(() => {
    const onPopState = () => setLocation(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useLayoutEffect(() => { applySeo(getPageSeo(window.location.pathname)); }, [path, currentMode]);
  useEffect(() => {
    if (!isEmbed && seo.status !== 404) trackPlaygroundEntered(surface);
  }, [isEmbed, seo.status, surface]);

  if (seo.status === 404) return <NotFoundPage />;

  // Opening or starting a document cancels the previous editor and sandbox lifetime.
  const playgroundKey = playgroundVersion.value;
  const heading = getPageSeo(currentMode === "web" ? "/web" : currentMode === "react" ? "/react" : "/").heading;
  return <>
    <main class="playground" aria-label={heading}>
      <h1 class="sr-only">{heading}</h1>
      {currentMode === "web" || currentMode === "react" ? <WebPlaygroundPage key={playgroundKey} /> : <JsPlayground key={playgroundKey} />}
    </main>
    {!isEmbed && <PlaygroundLibrary />}
    <Gallery />
    <ScreenshotModal />
    <ToastContainer />
    <DraftStorageNotice />
  </>;
}

function DraftStorageNotice() {
  const unavailable = draftStorageUnavailable.value;
  useEffect(() => {
    if (unavailable) showToast("Autosave is unavailable in this browser. Download the playground (.json) to keep your work.", "warning", 7000);
  }, [unavailable]);
  return null;
}

function JsPlayground() {
  const isEmbed = embedMode.value;
  const [isMobile, setIsMobile] = useState(window.innerWidth < MOBILE_BREAKPOINT);
  const [mobileTab, setMobileTab] = useState<"editor" | "console">("editor");
  const editorPanelId = useId();
  const consolePanelId = useId();
  const [navigation, setNavigation] = useState<SourceLocation | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const runner = useMemo(() => createExecutor({
    addConsoleEntry, addErrorEntry, clearConsole,
    setRunning: (running) => { isRunning.value = running; },
    setTime: (ms) => { executionTime.value = ms; },
    setLoadingModules: (loading) => { isLoadingModules.value = loading; },
    setTypeCheckStatus: (status) => { typeCheckStatus.value = status; },
  }), []);
  const currentSource = { code: code.value, language: language.value, version: playgroundVersion.value };
  const navigateToError = useCallback((location: SourceLocation) => {
    const current = mode.value === "js" ? { code: code.value, language: language.value, version: playgroundVersion.value } : null;
    if (!isCurrentLocation(location, current)) return;
    setMobileTab("editor");
    setNavigation({ ...location });
  }, []);

  useLayoutEffect(() => {
    clearConsole();
    return runner.stopExecution;
  }, [runner]);

  // Track main playground view
  useEffect(() => {
    trackEvent("playground_view", { language: language.value });
  }, []);

  // Handle resize
  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
      setNavigation(null);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const run = useCallback(() => {
    clearTimeout(debounceRef.current);
    const snapshot = { code: code.peek(), language: language.peek(), version: playgroundVersion.peek() };
    trackEvent("code_run", { language: snapshot.language, trigger: "manual" });
    runner.executeCode(snapshot, "manual");
  }, [runner]);

  // Signal edits queue the timer synchronously, including edits followed by a keyboard Run.
  useLayoutEffect(() => effect(() => {
    const snapshot = { code: code.value, language: language.value, version: playgroundVersion.peek() };
    const timer = setTimeout(() => runner.executeCode(snapshot), autoRunDelay.peek());
    debounceRef.current = timer;
    return () => clearTimeout(timer);
  }), [runner]);

  // Save code to localStorage on change (debounced)
  useEffect(() => {
    if (isEmbed) return;
    const timer = setTimeout(() => {
      saveDraft();
    }, 1000);
    return () => clearTimeout(timer);
  }, [code.value, language.value]);

  // Keyboard shortcuts
  useKeyboard([
    { key: "Enter", mod: true, handler: run },
    ...(isEmbed ? [{ key: "s", mod: true, handler: saveDraft }] : []),
    { key: "l", mod: true, handler: clearConsole },
  ]);

  const consolePane = <Console currentSource={currentSource} onNavigate={navigateToError} onRetryTypes={runner.retryTypeChecking} />;
  if (isMobile && isEmbed) {
    return <div class="app" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div class="embed-mobile-layout"><Editor navigation={navigation} />{consolePane}</div>
      <EmbedOpenLink />
    </div>;
  }

  if (isMobile) {
    const entries = consoleOutput.value;
    const errorCount = entries.filter((entry) => entry.kind === "error" || entry.method === "error").length;
    const typeCheckUnavailable = language.value === "typescript" && typeCheckStatus.value === "unavailable";
    const completed = executionTime.value !== null && code.value.trim() !== "";
    const status = typeCheckUnavailable ? "Type checking is unavailable." :
      errorCount ? `${errorCount} console ${errorCount === 1 ? "error" : "errors"}` :
      entries.length ? `${entries.length} console ${entries.length === 1 ? "entry" : "entries"}` :
      completed ? "Run complete" : "";
    return (
      <div class="app" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
        <Toolbar />
          <div class="mobile-tabs" role="group" aria-label="Playground panels">
            <button
              type="button"
              class={`mobile-tab ${mobileTab === "editor" ? "active" : ""}`}
              aria-pressed={mobileTab === "editor"}
              aria-controls={editorPanelId}
              onClick={() => setMobileTab("editor")}
            >
              Editor
            </button>
            <button
              type="button"
              class={`mobile-tab ${mobileTab === "console" ? "active" : ""}`}
              aria-pressed={mobileTab === "console"}
              aria-controls={consolePanelId}
              onClick={() => setMobileTab("console")}
            >
              Console
              {status && (
                <span class={`mobile-tab__badge${errorCount || typeCheckUnavailable ? " is-warning" : ""}`} aria-hidden="true">
                  {typeCheckUnavailable ? "TS" : errorCount || entries.length || "Ran"}
                </span>
              )}
            </button>
          </div>
        <span class="sr-only" role="status">{status}</span>
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
          <div id={editorPanelId} hidden={mobileTab !== "editor"} style={{ height: "100%" }}>
            <Editor navigation={navigation} />
          </div>
          <div id={consolePanelId} hidden={mobileTab !== "console"} style={{ height: "100%" }}>
            {consolePane}
          </div>
        </div>
        <StatusBar />
      </div>
    );
  }

  return (
    <div class="app" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      {!isEmbed && <Toolbar />}
      <SplitPane
        left={<Editor navigation={navigation} />}
        right={consolePane}
      />
      {!isEmbed && <StatusBar />}
      {isEmbed && <EmbedOpenLink />}
    </div>
  );
}
