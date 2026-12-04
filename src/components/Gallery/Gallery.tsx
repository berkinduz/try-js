import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Example } from "../../data/examples";
import { exampleLabel, exampleSources } from "../../data/examples";
import { applyPlayground, language, mode, previousPlayground, restorePreviousDraft } from "../../state/editor";
import { clearConsole } from "../../state/console";
import { trackEvent, trackExampleActivity } from "../../utils/analytics";
import { startGalleryExample } from "../../utils/example-context";
import { showToast } from "../Toast/Toast";
import { ExampleSearch, useExampleSearch } from "../Snippets/ExampleSearch";
import { ExternalArrow } from "../Snippets/ExternalArrow";
import "../Snippets/SnippetsPage.css";
import { closeGallery, galleryOpen, requestGalleryEditorFocus, restoreGalleryFocus } from "./gallery-state";
import "./Gallery.css";

const technologyByMode = { javascript: "JavaScript", typescript: "TypeScript", web: "Web", react: "React" } as const;

function previewCode(example: Example) {
  const code = example.code.trim() || exampleSources(example).find((file) => file.code.trim())?.code || "";
  return code.split(/\r?\n/).filter((line) => line.trim()).slice(0, 3).join("\n");
}

function loadExample(example: Example, setError: (message: string) => void) {
  const previous = previousPlayground.value;
  try {
    applyPlayground(example.state);
  } catch (cause) {
    setError(cause instanceof Error ? cause.message : "This example could not be opened.");

    return;
  }
  clearConsole();
  startGalleryExample(example.slug);
  trackEvent("snippet_load", {
    title: example.title,
    language: example.language,
  });
  trackExampleActivity("loaded", example.slug, "gallery");
  requestGalleryEditorFocus();
  closeGallery();
  const recovery = previousPlayground.value;
  if (!recovery || recovery === previous) {
    showToast("Example loaded.");
    return;
  }
  showToast("Example loaded. Your previous code is in My playgrounds.", "success", 6500, {
    label: "Restore code",
    onClick() {
      try {
        if (previousPlayground.value !== recovery) throw new Error("Open My playgrounds to see the latest recovery copy.");
        restorePreviousDraft();
        showToast("Previous code restored.");
      } catch (cause) {
        showToast(cause instanceof Error ? cause.message : "Could not restore the previous code.", "error");
      }
    },
  });
}

export function Gallery() {
  return galleryOpen.value ? <GalleryDialog /> : null;
}

function GalleryDialog() {
  const surface = mode.peek();
  const search = useExampleSearch({ initialTechnology: technologyByMode[surface === "js" ? language.peek() : surface] });
  const [error, setError] = useState("");
  const modalRef = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
    return () => {
      dialog.close();
      restoreGalleryFocus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent) {
    if (event.isComposing || !(event.target instanceof HTMLElement)) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeGallery();
      return;
    }
    const fromSearch = event.target.matches('input[type="search"]');
    const card = event.target.closest<HTMLButtonElement>(".gallery-card");
    if (!fromSearch && !card) return;
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && !(fromSearch && event.key === "Enter")) return;
    const cards = Array.from(modalRef.current?.querySelectorAll<HTMLButtonElement>(".gallery-card") ?? []);
    if (!cards.length) return;

    event.preventDefault();
    if (event.key === "Enter") cards[0].click();
    else {
      const step = event.key === "ArrowDown" ? 1 : -1;
      const index = card ? cards.indexOf(card) : step === 1 ? -1 : 0;
      cards[(index + step + cards.length) % cards.length].focus();
    }
  }

  return (
    <dialog class="surface-panel gallery-modal" aria-labelledby="gallery-title" ref={modalRef}
      onKeyDown={handleKeyDown}
      onCancel={event => { event.preventDefault(); closeGallery(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closeGallery();
      }}>
        <div class="gallery-header">
          <h2 id="gallery-title" class="surface-panel__title">
            Examples
          </h2>
          <button
            type="button"
            class="ui-button ui-button--quiet gallery-close"
            onClick={closeGallery}
            aria-label="Close examples"
            title="Close examples"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
              <path d="m4 4 8 8m0-8-8 8" />
            </svg>
          </button>
        </div>
        <div class="gallery-search">
          <ExampleSearch search={search} compact />
        </div>
        {error && <p class="gallery-error" role="alert">{error}</p>}
        <div class="gallery-body">
          {search.results.length ? (
            <div class="gallery-grid">
              {search.results.map((example) => (
                <div class="gallery-example" key={example.slug}>
                  <button
                    type="button"
                    class="gallery-card"
                    aria-labelledby={`gallery-card-${example.slug}`}
                    aria-describedby={`gallery-card-desc-${example.slug}`}
                    onClick={() => loadExample(example, setError)}
                  >
                    <span class="gallery-card-lang">{exampleLabel(example)}</span>
                    <span class="gallery-card-title" id={`gallery-card-${example.slug}`}>{example.title}</span>
                    <span class="gallery-card-desc" id={`gallery-card-desc-${example.slug}`}>{example.description}</span>
                    <span class="gallery-card-code" aria-hidden="true"><code>{previewCode(example)}</code></span>
                  </button>
                  <a href={`/snippets/${example.slug}`} class="ui-button ui-button--quiet gallery-details" title="Live page & explanation"
                    aria-label={`Live page & explanation for ${example.title}`}>
                    <ExternalArrow />
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <div class="gallery-empty">
              <h3>No examples found</h3>
              <p>Try another search or clear the filters.</p>
            </div>
          )}
        </div>
        <div class="gallery-footer">
          <a href="/snippets">Explore the example library ↗</a>
        </div>
    </dialog>
  );
}
