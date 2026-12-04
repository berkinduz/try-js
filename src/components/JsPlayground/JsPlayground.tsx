import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import { batch, effect } from "@preact/signals";
import { Editor } from "../Editor/Editor";
import { copyActiveCode } from "../Editor/editor-clipboard";
import { Console } from "../Console/Console";
import { Toolbar } from "../Toolbar/Toolbar";
import { StatusBar } from "../StatusBar/StatusBar";
import { noteWorkspaceRun } from "../StatusBar/UsageFeedback";
import { SplitPane } from "../SplitPane/SplitPane";
import { code, language, mode, saveDraft, isScratchStarter, playgroundVersion } from "../../state/editor";
import { addConsoleEntry, addErrorEntry, beginConsoleRun, clearConsole, consoleOutput, editorErrors, executionTime, isLoadingModules, isRunning, locateConsoleError, typeCheckStatus } from "../../state/console";
import { autoRunDelay, autoRunEnabled } from "../../state/settings";
import { createExecutor } from "../../sandbox/executor";
import { useKeyboard } from "../../hooks/useKeyboard";
import { embedMode } from "../../state/ui";
import { showToast } from "../Toast/Toast";
import { EmbedOpenLink } from "../Playgrounds/EmbedOpenLink";
import { trackEvent } from "../../utils/analytics";
import { MOBILE_BREAKPOINT } from "../../utils/constants";
import { isCurrentLocation, type SourceLocation } from "../../sandbox/source-location";
import "../MobilePanels.css";

export function JsPlayground() {
  const isEmbed = embedMode.value;
  const [isMobile, setIsMobile] = useState(window.innerWidth < MOBILE_BREAKPOINT);
  const [mobileTab, setMobileTab] = useState<"editor" | "console">("editor");
  const [stopped, setStopped] = useState(false);
  const editorPanelId = useId();
  const consolePanelId = useId();
  const [navigation, setNavigation] = useState<SourceLocation | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const currentLanguage = language.value;
  const runner = useMemo(() => createExecutor({
    addConsoleEntry, addErrorEntry, locateError: locateConsoleError,
    beginRun: (trigger) => {
      if (!isEmbed && trigger !== "starter") noteWorkspaceRun();
      return beginConsoleRun();
    },
    setRunning: (running) => { isRunning.value = running; },
    setTime: (ms) => { executionTime.value = ms; },
    setLoadingModules: (loading) => { isLoadingModules.value = loading; },
    setTypeCheckStatus: (status) => { typeCheckStatus.value = status; },
  }), [isEmbed, currentLanguage]);
  const currentSource = { code: code.value, language: currentLanguage, version: playgroundVersion.value };
  const navigateToError = useCallback((location: SourceLocation) => {
    const current = mode.value === "js" ? { code: code.value, language: language.value, version: playgroundVersion.value } : null;
    if (!isCurrentLocation(location, current)) return;
    setMobileTab("editor");
    setNavigation({ ...location });
  }, []);

  useLayoutEffect(() => {
    clearConsole();
    editorErrors.value = [];
    executionTime.value = null;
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
    if (!snapshot.code.trim()) return;
    setStopped(false);
    trackEvent("code_run", { language: snapshot.language, trigger: "manual" });
    runner.executeCode(snapshot, "manual");
  }, [runner]);

  const stop = useCallback(() => {
    clearTimeout(debounceRef.current);
    runner.stopExecution();
    setStopped(true);
    showToast("Run stopped.");
  }, [runner]);

  // Signal edits queue the timer synchronously, including edits followed by a keyboard Run.
  useLayoutEffect(() => effect(() => {
    const snapshot = { code: code.value, language: language.value, version: playgroundVersion.peek() };
    const starter = isScratchStarter();
    const automatic = starter || isEmbed || autoRunEnabled.value;
    if (!automatic && snapshot.code.trim()) return;
    const timer = setTimeout(() => {
      setStopped(false);
      if (snapshot.code.trim()) runner.executeCode(snapshot, starter ? "starter" : "auto");
      else batch(() => {
        runner.stopExecution();
        const finishEmptyRun = beginConsoleRun();
        finishEmptyRun();
      });
    }, starter ? 0 : autoRunDelay.peek());
    debounceRef.current = timer;
    return () => clearTimeout(timer);
  }), [runner, isEmbed]);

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
    { key: "c", mod: true, shift: true, handler: () => void copyActiveCode() },
    ...(isEmbed ? [{ key: "s", mod: true, handler: saveDraft }] : []),
    { key: "l", mod: true, handler: () => { clearConsole(); executionTime.value = null; } },
  ]);

  const consolePane = <Console currentSource={currentSource} onNavigate={navigateToError} onRetryTypes={runner.retryTypeChecking} />;
  const automatic = isEmbed || autoRunEnabled.value;
  const editorPane = <Editor navigation={navigation} onRun={run} onStop={stop} showRun={!automatic || stopped} />;
  if (isMobile && isEmbed) {
    return <div class="app" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <div class="embed-mobile-layout">{editorPane}{consolePane}</div>
      <EmbedOpenLink />
    </div>;
  }

  if (isMobile) {
    const entries = consoleOutput.value;
    const errorCount = entries.filter((entry) => !entry.previous &&
      (entry.kind === "error" ? entry.severity !== "warning" : entry.method === "error")).length;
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
        <span class="sr-only" role="status" aria-label="Console activity">{mobileTab === "editor" ? status : ""}</span>
        <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
          <div id={editorPanelId} hidden={mobileTab !== "editor"} style={{ height: "100%" }}>
            {editorPane}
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
        left={editorPane}
        right={consolePane}
      />
      {!isEmbed && <StatusBar />}
      {isEmbed && <EmbedOpenLink />}
    </div>
  );
}
