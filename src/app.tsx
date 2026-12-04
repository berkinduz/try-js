import { Component, type ComponentChildren } from "preact";
import { lazy, Suspense } from "preact/compat";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { ToastContainer, showToast } from "./components/Toast/Toast";
import { PlaygroundLibrary } from "./components/Playgrounds/PlaygroundLibrary";
import { PlaygroundLoading } from "./components/Playgrounds/PlaygroundLoading";
import { galleryOpen, focusGalleryEditor } from "./components/Gallery/gallery-state";
import { screenshot } from "./components/Screenshot/screenshot-state";
import { draftStorageUnavailable, invalidSharedLink, language, mode, playgroundVersion } from "./state/editor";
import { embedMode } from "./state/ui";
import { trackPlaygroundEntered } from "./utils/analytics";
import { getRouteSeo, normalizePath } from "./data/route-seo";
import { applySeo } from "./utils/seo";
import { PLAYGROUND_PATHS } from "./utils/playground";

import "./components/Playgrounds/PlaygroundLoading.css";

const workspaces = {
  js: lazy(() => import("./components/JsPlayground/JsPlayground").then(({ JsPlayground }) => ({ default: JsPlayground }))),
  web: lazy(() => import("./components/WebPlayground/VanillaPlayground").then(({ VanillaPlayground }) => ({ default: VanillaPlayground }))),
  react: lazy(() => import("./components/WebPlayground/ReactPlayground").then(({ ReactPlayground }) => ({ default: ReactPlayground }))),
};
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
  const path = normalizePath(window.location.pathname);
  const isEmbed = embedMode.value;
  const currentMode = mode.value;
  const surface = currentMode === "js" ? language.value : currentMode;
  const seo = getRouteSeo(path);
  useEffect(() => {
    const onPopState = () => setLocation(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  useLayoutEffect(() => { applySeo(getRouteSeo(window.location.pathname)); }, [path, currentMode]);
  useEffect(() => {
    if (!isEmbed && seo.status !== 404) trackPlaygroundEntered(surface);
  }, [isEmbed, seo.status, surface]);

  if (seo.status === 404) {
    return <Suspense fallback={null}><NotFoundPage /></Suspense>;
  }

  const workspacePath = PLAYGROUND_PATHS[surface];
  const heading = getRouteSeo(workspacePath).heading;
  const loadingProps = { path: isEmbed ? "/embed" : workspacePath, preview: currentMode !== "js" };
  const Workspace = workspaces[currentMode];
  const playgroundKey = playgroundVersion.value;
  return <>
    <LoadBoundary key={currentMode} failure={<PlaygroundLoading {...loadingProps} failed />}>
      <Suspense fallback={<PlaygroundLoading {...loadingProps} />}>
        <main class="playground" data-surface={surface} aria-label={heading}>
          <h1 class="sr-only">{heading}</h1>
          <Workspace key={playgroundKey} />
          <FocusRestorer key={playgroundKey} />
        </main>
      </Suspense>
    </LoadBoundary>
    {!isEmbed && <PlaygroundLibrary />}
    <WorkspaceDialogs />
    <ToastContainer />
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
