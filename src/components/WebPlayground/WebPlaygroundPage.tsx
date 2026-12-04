import { useEffect, useId, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { SplitPane } from "../SplitPane/SplitPane";
import { StatusBar } from "../StatusBar/StatusBar";
import { Toolbar } from "../Toolbar/Toolbar";
import { setMode, saveDraft, webHtml, webCss, webJs, reactCode, reactCss } from "../../state/editor";
import { embedMode } from "../../state/ui";
import { writeLocal } from "../../utils/storage";
import { ShareMenu } from "../Playgrounds/ShareMenu";
import { EmbedOpenLink } from "../Playgrounds/EmbedOpenLink";
import { useKeyboard } from "../../hooks/useKeyboard";
import { MOBILE_BREAKPOINT } from "../../utils/constants";
import { trackEvent } from "../../utils/analytics";
import "./WebPlaygroundPage.css";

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
  const editorPanelId = useId();
  const previewPanelId = useId();

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < MOBILE_BREAKPOINT);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const switchSurface = (next: WebSurface) => {
    if (next === surface) return;
    trackEvent("web_submode_switch", { from: surface === "web" ? "vanilla" : "react", to: next === "web" ? "vanilla" : "react" });
    setMode(next);
    writeLocal("jspark:webSubMode", next === "web" ? "vanilla" : "react");
    window.history.pushState(null, "", `/${next}`);
  };

  useEffect(() => {
    trackEvent("web_playground_view", { mode: surface === "web" ? "vanilla" : "react" });
    clearOutput();
  }, [surface, clearOutput]);

  const draftCode = surface === "web" ? webHtml.value : reactCode.value;
  const draftCss = surface === "web" ? webCss.value : reactCss.value;
  const draftJs = surface === "web" ? webJs.value : "";
  useEffect(() => {
    if (isEmbed) return;
    const timer = setTimeout(saveDraft, 1000);
    return () => clearTimeout(timer);
  }, [draftCode, draftCss, draftJs, isEmbed]);

  useKeyboard([
    ...(isEmbed ? [{ key: "s", mod: true, handler: saveDraft }] : []),
    { key: "l", mod: true, handler: clearOutput },
  ]);

  return (
    <div
      class="app"
      style={{ display: "flex", flexDirection: "column", height: "100%" }}
    >
      {/* Shared toolbar with JS/TS/Web buttons */}
      {!isEmbed && <Toolbar />}

      {/* Vanilla/React sub-toggle (only show when Web is active) */}
      {!isEmbed && <div class="web-sub-toggle">
        <a
          href="/web"
          class={`web-sub-toggle__btn ${surface === "web" ? "active" : ""}`}
          aria-current={surface === "web" ? "page" : undefined}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            switchSurface("web");
          }}
        >
          Vanilla
        </a>
        <a
          href="/react"
          class={`web-sub-toggle__btn ${surface === "react" ? "active" : ""}`}
          aria-current={surface === "react" ? "page" : undefined}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            switchSurface("react");
          }}
        >
          React
        </a>
        <ShareMenu label />
      </div>}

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
