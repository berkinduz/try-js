import { Component, render, type ComponentChildren, type ComponentType } from "preact";
import { lazy, Suspense } from "preact/compat";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { showToast } from "./components/Toast/Toast";
import { PlaygroundLibrary } from "./components/Playgrounds/PlaygroundLibrary";
import { PlaygroundLoadFailure } from "./components/Playgrounds/PlaygroundLoadFailure";
import { PlaygroundLoading } from "./components/Playgrounds/PlaygroundLoading";
import { preloadOtherWorkspaces, workspaceModules } from "./components/Playgrounds/workspace-modules";
import { notifyWorkspaceLoadFailure } from "./components/Playgrounds/workspace-navigation";
import { galleryOpen, focusGalleryEditor } from "./components/Gallery/gallery-state";
import { screenshot } from "./components/Screenshot/screenshot-state";
import { currentSurface, draftStorageUnavailable, invalidSharedLink, mode, playgroundVersion } from "./state/editor";
import { embedMode } from "./state/ui";
import { trackPlaygroundEntered } from "./utils/analytics";
import { getRouteSeo, normalizePath } from "./data/route-seo";
import { applySeo } from "./utils/seo";
import { PLAYGROUND_PATHS, type AppMode, type PlaygroundSurface } from "./utils/playground";

import "./components/Playgrounds/PlaygroundGuide.css";
import "./components/Playgrounds/PlaygroundLoading.css";

const Gallery = lazy(() => import("./components/Gallery/Gallery").then(({ Gallery }) => ({ default: Gallery })));
const ScreenshotModal = lazy(() => import("./components/Screenshot/ScreenshotModal").then(({ ScreenshotModal }) => ({ default: ScreenshotModal })));
const NotFoundPage = lazy(() => import("./components/NotFoundPage").then(({ NotFoundPage }) => ({ default: NotFoundPage })));

class LoadBoundary extends Component<{ failure: ComponentChildren; children?: ComponentChildren }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.failure : this.props.children; }
}

export function App() {
  const [, setLocation] = useState(window.location.pathname);
  const [failedMode, setFailedMode] = useState<AppMode>();
  const path = normalizePath(window.location.pathname);
  const isEmbed = embedMode.value;
  const currentMode = mode.value;
  const surface = currentSurface.value;
  const notFound = getRouteSeo(path).status === 404;
  const readyWorkspace = useRef<{ mode: AppMode; surface: PlaygroundSurface; version: number; Workspace: ComponentType }>();
  const workspace = workspaceModules[currentMode];
  const Workspace = workspace.component.value;
  if (Workspace) readyWorkspace.current = { mode: currentMode, surface, version: playgroundVersion.value, Workspace };
  const displayed = readyWorkspace.current;
  const hasWorkspace = Boolean(displayed);

  useLayoutEffect(() => {
    if (notFound || Workspace) return;
    let active = true;
    void workspace.load().catch(() => {
      if (!active) return;
      if (readyWorkspace.current) notifyWorkspaceLoadFailure(window.location.href);
      else setFailedMode(currentMode);
    });
    return () => { active = false; };
  }, [currentMode, notFound, workspace, Workspace]);
  useEffect(() => {
    if (hasWorkspace && !isEmbed) return preloadOtherWorkspaces(mode.peek());
  }, [hasWorkspace, isEmbed]);

  useEffect(() => {
    const onPopState = () => setLocation(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useLayoutEffect(() => { applySeo(getRouteSeo(window.location.pathname)); }, [path, currentMode]);
  useEffect(() => {
    if (!isEmbed && !notFound) trackPlaygroundEntered(surface);
  }, [isEmbed, notFound, surface]);
  useEffect(() => {
    const root = document.getElementById("playground-guide-root");
    if (isEmbed || notFound) {
      root?.remove();
      return;
    }
    // The direct page already has its guide. Load the renderer only when the workspace surface changes.
    if (root?.firstElementChild?.getAttribute("data-surface") === surface) return;
    let active = true;
    void import("./components/Playgrounds/PlaygroundGuide").then(({ PlaygroundGuide }) => {
      if (!active || currentSurface.peek() !== surface) return;
      const host = root ?? document.createElement("div");
      if (!root) {
        host.id = "playground-guide-root";
        document.getElementById("app")?.after(host);
      }
      render(<PlaygroundGuide surface={surface} />, host);
    }).catch((error) => {
      if (active) console.error("Could not display the playground guide", error);
    });
    return () => { active = false; };
  }, [isEmbed, notFound, surface]);

  if (notFound) {
    return <Suspense fallback={null}><NotFoundPage /></Suspense>;
  }
  if (!displayed) {
    return <PlaygroundLoading path={isEmbed ? "/embed" : PLAYGROUND_PATHS[surface]}
      preview={currentMode !== "js"} failed={failedMode === currentMode} />;
  }

  const heading = getRouteSeo(PLAYGROUND_PATHS[displayed.surface]).heading;
  return <>
    <LoadBoundary key={displayed.mode} failure={<main class="playground"><PlaygroundLoadFailure /></main>}>
      <main class="playground" data-surface={displayed.surface} aria-label={heading} aria-busy={!Workspace || undefined}>
        {isEmbed && <h1 class="sr-only">{heading}</h1>}
        <displayed.Workspace key={`workspace-${displayed.version}`} />
        <FocusRestorer key={`focus-${displayed.version}`} />
      </main>
    </LoadBoundary>
    {!isEmbed && <PlaygroundLibrary />}
    <WorkspaceDialogs />
    <WorkspaceNotice />
  </>;
}

function FocusRestorer() {
  useEffect(() => {
    const frame = requestAnimationFrame(focusGalleryEditor);
    return () => cancelAnimationFrame(frame);
  }, []);
  return null;
}

function WorkspaceDialogs() {
  const galleryLoaded = useRef(false);
  const screenshotLoaded = useRef(false);
  galleryLoaded.current ||= galleryOpen.value;
  screenshotLoaded.current ||= screenshot.value !== null;
  return <>
    {galleryLoaded.current && <LoadBoundary failure={<DialogLoadError name="example gallery" />}>
      <Suspense fallback={<span class="sr-only" role="status">Loading examples…</span>}><Gallery /></Suspense>
    </LoadBoundary>}
    {screenshotLoaded.current && <LoadBoundary failure={<DialogLoadError name="PNG export" />}>
      <Suspense fallback={<span class="sr-only" role="status">Loading PNG export…</span>}><ScreenshotModal /></Suspense>
    </LoadBoundary>}
  </>;
}

function DialogLoadError({ name }: { name: string }) {
  useEffect(() => {
    showToast(`Could not load ${name}. Reload the page to try again.`, "error");
  }, [name]);
  return null;
}

function WorkspaceNotice() {
  const unavailable = draftStorageUnavailable.value;
  const invalid = invalidSharedLink.value;
  useEffect(() => {
    if (unavailable) showToast("Autosave is unavailable in this browser. Download the playground (.json) to keep your work.", "warning", 7000);
  }, [unavailable]);
  useEffect(() => {
    if (invalid) showToast("This playground link is incomplete or invalid. Ask for a new share link or use a JSON backup.", "warning", 7000);
  }, [invalid]);
  return null;
}
