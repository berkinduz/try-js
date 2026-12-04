import { useEffect, useId, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { SplitPane } from "../SplitPane/SplitPane";
import { StatusBar } from "../StatusBar/StatusBar";
import { Toolbar } from "../Toolbar/Toolbar";
import { saveDraft, webHtml, webCss, webJs, reactCode, reactCss } from "../../state/editor";
import { embedMode } from "../../state/ui";
import { previewNavigation, requestPreviewRun } from "../../state/preview-console";
import { EmbedOpenLink } from "../Playgrounds/EmbedOpenLink";
import { useKeyboard } from "../../hooks/useKeyboard";
import { copyActiveCode } from "../Editor/editor-clipboard";
import { MOBILE_BREAKPOINT } from "../../utils/constants";
import { trackEvent } from "../../utils/analytics";

type WebSurface = "web" | "react";

interface Props {
  surface: WebSurface;
  editor: ComponentChildren;
  preview: ComponentChildren;
  clearOutput: () => void;
}

export function WebPlaygroundPage({ surface, editor, preview, clearOutput }: Props) {
  const isEmbed = embedMode.value;
  const [isMobile, setIsMobile] = useState(
    window.innerWidth < MOBILE_BREAKPOINT
  );
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");
  const navigation = previewNavigation[surface].value;
  const editorPanelId = useId();
  const previewPanelId = useId();

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    trackEvent("web_playground_view", { mode: surface === "web" ? "vanilla" : "react" });
    clearOutput();
  }, [surface, clearOutput]);

  useEffect(() => {
    if (navigation) setMobileTab("editor");
  }, [navigation]);

  const draftCode = surface === "web" ? webHtml.value : reactCode.value;
  const draftCss = surface === "web" ? webCss.value : reactCss.value;
  const draftJs = surface === "web" ? webJs.value : "";
  useEffect(() => {
    if (isEmbed) return;
    const timer = setTimeout(saveDraft, 1000);
    return () => clearTimeout(timer);
  }, [draftCode, draftCss, draftJs, isEmbed]);

  useKeyboard([
    { key: "Enter", mod: true, handler: () => requestPreviewRun(surface) },
    { key: "c", mod: true, shift: true, handler: () => void copyActiveCode() },
    ...(isEmbed ? [{ key: "s", mod: true, handler: saveDraft }] : []),
    { key: "l", mod: true, handler: clearOutput },
  ]);

  return (
    <div
      class="app"
      style={{ display: "flex", flexDirection: "column", height: "100%" }}
    >
      {!isEmbed && <Toolbar />}

      {/* Editor + Preview */}
      {isMobile && isEmbed ? (
        <div class="embed-mobile-layout">
          {editor}
          {preview}
        </div>
      ) : isMobile ? (
        <>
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
              class={`mobile-tab ${mobileTab === "preview" ? "active" : ""}`}
              aria-pressed={mobileTab === "preview"}
              aria-controls={previewPanelId}
              onClick={() => setMobileTab("preview")}
            >
              Preview
            </button>
          </div>
          <div style={{ flex: 1, minHeight: 0, overflow: "hidden" }}>
            <div id={editorPanelId} hidden={mobileTab !== "editor"} style={{ height: "100%" }}>
              {editor}
            </div>
            <div id={previewPanelId} hidden={mobileTab !== "preview"} style={{ height: "100%" }}>
              {preview}
            </div>
          </div>
        </>
      ) : (
        <SplitPane
          left={editor}
          right={preview}
        />
      )}

      {!isEmbed && <StatusBar />}
      {isEmbed && <EmbedOpenLink />}
    </div>
  );
}
