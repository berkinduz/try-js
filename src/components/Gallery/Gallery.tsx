import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Example } from "../../data/examples";
import { exampleLabel } from "../../data/examples";
import { applyPlayground, previousPlayground, restorePreviousDraft } from "../../state/editor";
import { clearConsole } from "../../state/console";
import { trackEvent, trackExampleActivity } from "../../utils/analytics";
import { startGalleryExample } from "../../utils/example-context";
import { showToast } from "../Toast/Toast";
import { ExampleSearch, useExampleSearch } from "../Snippets/ExampleSearch";
import "../Snippets/SnippetsPage.css";
import { closeGallery, galleryOpen, requestGalleryEditorFocus, restoreGalleryFocus } from "./gallery-state";
import "./Gallery.css";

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
  const isOpen = galleryOpen.value;
  const search = useExampleSearch();
  const [error, setError] = useState("");
  const modalRef = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    if (!isOpen) return;
    const dialog = modalRef.current;
    if (!dialog) return;
    setError("");
    dialog.showModal();
    dialog.querySelector("input")?.focus();
    return () => {
      dialog.close();
      restoreGalleryFocus();
    };
  }, [isOpen]);
  if (!isOpen) return null;
  return (
    <dialog class="gallery-modal" aria-labelledby="gallery-title" ref={modalRef}
      onCancel={event => { event.preventDefault(); closeGallery(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closeGallery();
      }}>
        <div class="gallery-header">
          <h2 id="gallery-title" class="gallery-title">
            Examples
          </h2>
          <button
            type="button"
            class="gallery-close"
            onClick={closeGallery}
            aria-label="Close examples"
          >
            ×
          </button>
        </div>
        <div class="gallery-search">
          <ExampleSearch search={search} compact autoFocus />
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
                    onClick={() => loadExample(example, setError)}
                  >
                    <span class="gallery-card-title">{example.title}</span>
                    <span class="gallery-card-desc">{example.description}</span>
                    <span class="gallery-card-lang">
                      {exampleLabel(example)} · Load example →
                    </span>
                  </button>
                  <a href={`/snippets/${example.slug}`} class="gallery-details">
                    Live page & explanation ↗
                  </a>
                </div>
              ))}
            </div>
          ) : (
            <p class="gallery-empty">
              No examples found.{" "}
              <button
                type="button"
                class="examples-text-button"
                onClick={search.reset}
              >
                Clear filters
              </button>
            </p>
          )}
        </div>
        <div class="gallery-footer">
          <a href="/snippets">Explore the example library ↗</a>
        </div>
    </dialog>
  );
}
