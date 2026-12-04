import type { JSX } from "preact";
import { language, mode, navigatePlayground } from "../../state/editor";
import { Settings } from "./Settings";
import { PlaygroundActions, PlaygroundContext } from "../Playgrounds/PlaygroundActions";
import { Brand } from "../Brand/Brand";
import { openGallery } from "../Gallery/gallery-state";
import "./Toolbar.css";

function followWorkspace(event: JSX.TargetedMouseEvent<HTMLAnchorElement>, surface: "javascript" | "web" | "react") {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigatePlayground(surface);
}

export function Toolbar() {
  const currentLang = language.value;
  const currentMode = mode.value;
  const active = currentMode === "js" ? currentLang : currentMode;
  return <>
    <header class="toolbar">
      <div class="toolbar__left">
        <Brand onClick={event => followWorkspace(event, "javascript")} />
        <nav class="toolbar__modes" aria-label="Playground modes">
          <button type="button" class="toolbar__logo toolbar__logo--js"
            title="JavaScript" aria-pressed={active === "javascript"} onClick={() => navigatePlayground("javascript")}>
            <span class="toolbar__long-label">JavaScript</span><span class="toolbar__short-label">JS</span>
          </button>
          <button type="button" class="toolbar__logo toolbar__logo--ts"
            title="TypeScript" aria-pressed={active === "typescript"} onClick={() => navigatePlayground("typescript")}>
            <span class="toolbar__long-label">TypeScript</span><span class="toolbar__short-label">TS</span>
          </button>
          <a class="toolbar__logo toolbar__logo--web" href="/web" aria-current={active === "web" ? "page" : undefined}
            onClick={event => followWorkspace(event, "web")}>Web</a>
          <a class="toolbar__logo toolbar__logo--react" href="/react" aria-current={active === "react" ? "page" : undefined}
            onClick={event => followWorkspace(event, "react")}>React</a>
        </nav>
      </div>
      <div class="toolbar__utilities">
        <button type="button" class="ui-button ui-button--quiet toolbar__examples" aria-label="Browse examples" aria-haspopup="dialog" onClick={(event) => openGallery(event.currentTarget)}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M12 6v14M3 4h4c2 0 3.5.8 5 2 1.5-1.2 3-2 5-2h4v13h-4c-2 0-3.5.8-5 2-1.5-1.2-3-2-5-2H3z" />
          </svg>
          <span>Examples</span>
        </button>
        <PlaygroundActions />
        <Settings />
      </div>
    </header>
    <PlaygroundContext />
  </>;
}
