import type { JSX } from "preact";
import { currentSurface, openedSavedPlayground } from "../../state/editor";
import { hasPendingSavedChanges } from "../../state/playgrounds";
import { PLAYGROUND_PATHS, playgroundSurface, type PlaygroundSurface } from "../../utils/playground";
import { Header } from "./Header";
import { Settings } from "./Settings";
import { PlaygroundActions, PlaygroundContext } from "../Playgrounds/PlaygroundActions";
import { openGallery } from "../Gallery/gallery-state";
import { preloadWorkspace } from "../Playgrounds/workspace-modules";
import { pendingWorkspace, switchWorkspace } from "../Playgrounds/workspace-navigation";

const tabs: ReadonlyArray<{ surface: PlaygroundSurface; className: string; label: string; shortLabel?: string }> = [
  { surface: "javascript", className: "toolbar__logo--js", label: "JavaScript", shortLabel: "JS" },
  { surface: "typescript", className: "toolbar__logo--ts", label: "TypeScript", shortLabel: "TS" },
  { surface: "web", className: "toolbar__logo--web", label: "Web" },
  { surface: "react", className: "toolbar__logo--react", label: "React" },
];

function followWorkspace(event: JSX.TargetedMouseEvent<HTMLAnchorElement>, surface: PlaygroundSurface) {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  void switchWorkspace(surface);
}

export function Toolbar() {
  const active = currentSurface.value;
  const pending = pendingWorkspace.value;
  const opened = openedSavedPlayground.value;
  const dirty = opened && hasPendingSavedChanges.value ? playgroundSurface(opened.state) : null;
  return <>
    <Header
      navigationLabel="Playground modes"
      surface={active}
      onHome={(event) => followWorkspace(event, "javascript")}
      navigation={tabs.map(({ surface, className, label, shortLabel }) => (
        <a key={surface} class={`toolbar__logo ${className}`} href={PLAYGROUND_PATHS[surface]} title={dirty === surface ? `${label} · Unsaved changes` : label}
          aria-current={active === surface ? "page" : undefined} aria-busy={pending === surface || undefined}
          onPointerEnter={() => preloadWorkspace(surface)} onFocus={() => preloadWorkspace(surface)}
          onClick={(event) => followWorkspace(event, surface)}>
          {shortLabel ? <><span class="toolbar__long-label">{label}</span><span class="toolbar__short-label">{shortLabel}</span></> : label}
          {dirty === surface && <span class="toolbar__dirty-dot" aria-hidden="true" />}
        </a>
      ))}
      actions={<>
        <button type="button" class="ui-button ui-button--quiet toolbar__examples" title="Browse examples"
          aria-label="Browse examples" aria-haspopup="dialog" onClick={(event) => openGallery(event.currentTarget)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 6v14M3 4h4c2 0 3.5.8 5 2 1.5-1.2 3-2 5-2h4v13h-4c-2 0-3.5.8-5 2-1.5-1.2-3-2-5-2H3z" />
          </svg>
          <span>Examples</span>
        </button>
        <PlaygroundActions />
        <Settings />
      </>}
    />
    <PlaygroundContext />
  </>;
}
