import { useEffect, useId, useRef } from "preact/hooks";
import type { EditorView } from "@codemirror/view";
import { completionStatus } from "@codemirror/autocomplete";
import { getUiModeForSyntax } from "../../data/themes";
import { syntaxTheme } from "../../state/settings";
import type { PlaygroundSurface } from "../../utils/playground";
import { openGallery } from "../Gallery/gallery-state";
import { trackEmptyEditorViewed } from "../../utils/analytics";
import { editorStarters, type EditorStarter } from "./editor-starters";
import "./EditorEmptyState.css";

export function EditorEmptyState({ surface, editor, onLoad }: {
  surface: PlaygroundSurface;
  editor: { current: EditorView | null };
  onLoad: (example: EditorStarter) => void;
}) {
  const region = useRef<HTMLDivElement>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const label = useId();
  const examples = editorStarters[surface];

  useEffect(() => {
    const view = editor.current;
    const element = region.current;
    const container = element?.parentElement;
    if (!view || !element || !container) return;
    const measure = {
      read() {
        const line = view.contentDOM.querySelector<HTMLElement>(".cm-line");
        if (!line) return;
        const bounds = line.getBoundingClientRect();
        const parent = container.getBoundingClientRect();
        return {
          left: bounds.left - parent.left + (parseFloat(getComputedStyle(line).paddingLeft) || 0),
          top: bounds.top - parent.top + 2 * view.defaultLineHeight,
        };
      },
      write(position: { left: number; top: number } | undefined) {
        if (!position) return;
        element.style.left = `${position.left}px`;
        element.style.top = `${position.top}px`;
        element.style.visibility = "visible";
      },
    };
    const align = () => view.requestMeasure(measure);
    const resize = new ResizeObserver(align);
    resize.observe(view.contentDOM);
    const gutter = view.scrollDOM.querySelector(".cm-gutters");
    if (gutter) resize.observe(gutter);
    align();

    const enterSuggestions = (event: KeyboardEvent) => {
      if (event.key !== "ArrowDown" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.isComposing || view.state.doc.length || completionStatus(view.state) || !buttons.current[0]) return;
      event.preventDefault();
      event.stopPropagation();
      buttons.current[0].focus();
    };
    view.contentDOM.addEventListener("keydown", enterSuggestions, true);

    let exposure: IntersectionObserver | undefined;
    if (surface === "javascript" || surface === "typescript") {
      exposure = new IntersectionObserver((entries, observer) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        trackEmptyEditorViewed(surface);
        observer.disconnect();
      });
      exposure.observe(element);
    }

    return () => {
      resize.disconnect();
      exposure?.disconnect();
      view.contentDOM.removeEventListener("keydown", enterSuggestions, true);
    };
  }, [editor, surface]);

  return <div class="editor-empty" ref={region} role="group" aria-labelledby={label} data-syntax-mode={getUiModeForSyntax(syntaxTheme.value)}>
    <p class="editor-empty__label" id={label}>Start from</p>
    <ul class="editor-empty__options" role="list">
      {examples.map((example, index) => <li key={example.name}>
        <button ref={(button) => { buttons.current[index] = button; }} type="button"
          aria-label={example.name} aria-describedby={`${label}-description-${index}`}
          onClick={() => onLoad(example)}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            const next = index + (event.key === "ArrowDown" ? 1 : -1);
            buttons.current[(next + examples.length) % examples.length]?.focus();
          }}>
          <span class="editor-empty__name">{example.name}</span>
          <span class="editor-empty__description" id={`${label}-description-${index}`}>{example.description}</span>
        </button>
      </li>)}
    </ul>
    <button type="button" class="editor-empty__browse" aria-haspopup="dialog" onClick={(event) => openGallery(event.currentTarget)}>
      Browse all examples <span aria-hidden="true">→</span>
    </button>
  </div>;
}
