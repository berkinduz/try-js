import type { Ref } from "preact";
import { navigatePlayground } from "../../state/editor";
import { PLAYGROUND_PATHS, type PlaygroundSurface } from "../../utils/playground";
import { openGallery } from "../Gallery/gallery-state";
import "./EditorEmptyState.css";

const titles: Record<PlaygroundSurface, string> = {
  javascript: "Start with JavaScript",
  typescript: "Start with TypeScript",
  web: "Start a web page",
  react: "Start a React component",
};

const alternate: Record<PlaygroundSurface, { surface: PlaygroundSurface; label: string }> = {
  javascript: { surface: "typescript", label: "Try TypeScript" },
  typescript: { surface: "javascript", label: "Try JavaScript" },
  web: { surface: "react", label: "Try React" },
  react: { surface: "web", label: "Try Web" },
};

export function EditorEmptyState({ surface, onLoad, loadRef }: {
  surface: PlaygroundSurface;
  onLoad: () => void;
  loadRef?: Ref<HTMLButtonElement>;
}) {
  const other = alternate[surface];
  return <div class="editor-empty">
    <div class="editor-empty__content">
      <h2>{titles[surface]}</h2>
      <button ref={loadRef} type="button" class="ui-button ui-button--primary" data-brand-action="starter" onClick={onLoad}>
        Load example
      </button>
      <div class="editor-empty__links">
        <button type="button" onClick={(event) => openGallery(event.currentTarget)}>See examples</button>
        <a href={PLAYGROUND_PATHS[other.surface]} onClick={(event) => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          navigatePlayground(other.surface);
        }}>{other.label}</a>
        <a href="/features">Features</a>
      </div>
    </div>
  </div>;
}
