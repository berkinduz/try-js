import { useEffect, useRef, useState } from "preact/hooks";
import {
  capturePlayground, captureSavedPlayground, openedSavedPlayground, previousPlayground,
} from "../../state/editor";
import {
  activePlayground, beginPlaygroundSave, canSavePlayground, completePlaygroundTransition,
  duplicateSavedPlayground, hasPendingSavedChanges, libraryError, openedChangedElsewhere,
  playgroundDialog, renameSavedPlayground, requestPlaygroundTransition,
  savedPlaygrounds, savePlaygroundAs, updateSavedPlayground,
} from "../../state/playgrounds";
import type { PlaygroundDialog } from "../../state/playgrounds";
import { newSavedPlayground } from "../../utils/library";
import { playgroundLabel, playgroundText, samePlayground } from "../../utils/playground";
import { showToast } from "../Toast/Toast";
import { downloadPlayground, downloadPlaygroundLibrary, importPlaygroundBackup, removePlaygroundWithUndo } from "./playground-library-actions";
import { usePlaygroundDialog } from "./usePlaygroundDialog";
import "./Playgrounds.css";

type SaveView = Extract<PlaygroundDialog, { kind: "save" | "copy" } | { kind: "rename" }>;

const relativeDate = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const dateUnits = [
  ["year", 365 * 86_400_000], ["month", 30 * 86_400_000], ["day", 86_400_000],
  ["hour", 3_600_000], ["minute", 60_000],
] as const;

function relativeTime(timestamp: number) {
  const elapsed = Date.now() - timestamp;
  const step = dateUnits.find(([, duration]) => elapsed >= duration);
  return step ? relativeDate.format(-Math.floor(elapsed / step[1]), step[0]) : relativeDate.format(0, "second");
}

function message(cause: unknown) {
  return cause instanceof Error ? cause.message : "Changes could not be saved. Download your playground to keep a copy.";
}

function SaveForm({ view }: { view: SaveView }) {
  const renaming = view.kind === "rename";
  const target = renaming ? savedPlaygrounds.value.find(entry => entry.id === view.id)
    : view.next ? openedSavedPlayground.value : activePlayground.value;
  const [name, setName] = useState(renaming ? target?.name ?? "" : view.kind === "copy" && target ? `${target.name.slice(0, 75)} copy` : "");
  const [error, setError] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  useEffect(() => { nameRef.current?.focus(); nameRef.current?.select(); }, []);

  const cancel = () => {
    playgroundDialog.value = view.kind !== "rename" && view.next ? { kind: "confirm", next: view.next } : { kind: "browse" };
  };
  const submit = (event: Event) => {
    event.preventDefault();
    try {
      if (view.kind === "rename") {
        renameSavedPlayground(view.id, name);
        playgroundDialog.value = { kind: "browse" };
        showToast("Playground renamed.");
      } else {
        const entry = savePlaygroundAs(name, view.next ? captureSavedPlayground()! : capturePlayground());
        if (view.next) completePlaygroundTransition(view.next);
        else playgroundDialog.value = null;
        showToast(`Saved “${entry.name}” in My playgrounds, in this browser.`);
      }
    } catch (cause) { setError(message(cause)); }
  };
  return <form class="playgrounds-save" onSubmit={submit}>
    <label for="playground-name">Playground name</label>
    <input id="playground-name" ref={nameRef} type="text" maxLength={80} required value={name}
      placeholder="e.g. Fetch example" autoComplete="off" aria-describedby="playground-save-help"
      onInput={event => setName(event.currentTarget.value)} />
    <p id="playground-save-help" class="playgrounds-help">{renaming
      ? "Your code stays as it is."
      : "Open it again from My playgrounds in this browser. No account needed."}</p>
    {error && <div class="playgrounds-error" role="alert"><p>{error}</p><button type="button" class="ui-button playgrounds-button" onClick={() => {
      try {
        const state = view.kind !== "rename" && view.next ? captureSavedPlayground()! : capturePlayground();
        downloadPlayground(newSavedPlayground(name || "Untitled playground", state));
      } catch (cause) { setError(message(cause)); }
    }}>Download playground (.json)</button></div>}
    <div class="playgrounds-form-actions">
      <button type="button" class="ui-button playgrounds-button" onClick={cancel}>Cancel</button>
      <button type="submit" class="ui-button ui-button--primary playgrounds-button" disabled={!name.trim()}>{renaming ? "Rename" : view.kind === "copy" ? "Save copy" : "Save playground"}</button>
    </div>
  </form>;
}

function SaveBeforeLeaving({ view }: { view: Extract<PlaygroundDialog, { kind: "confirm" }> }) {
  const [error, setError] = useState("");
  const conflict = openedChangedElsewhere.value;
  const leaving = view.next.kind === "close" ? "close this playground" : view.next.kind === "recover" ? "open the earlier code" : "open another playground";
  const complete = (save: boolean) => {
    try {
      if (save && hasPendingSavedChanges.value) updateSavedPlayground();
      completePlaygroundTransition(view.next, !save);
      showToast(view.next.kind === "close" ? "Back to your previous code." : "Playground opened.");
    } catch (cause) { setError(message(cause)); }
  };
  return <div class="playgrounds-save">
    <p class="playgrounds-help playgrounds-help--first">{conflict
      ? "The saved copy changed or was removed. Save your edits as a separate playground to keep both versions."
      : `Save your changes before you ${leaving}?`}</p>
    {error && <p class="playgrounds-error" role="alert">{error}</p>}
    <div class="playgrounds-leave-actions">
      <button type="button" class="ui-button ui-button--primary playgrounds-button" onClick={() => {
        if (conflict) playgroundDialog.value = { kind: "copy", next: view.next };
        else complete(true);
      }}>{conflict ? "Save a copy…" : view.next.kind === "close" ? "Save and close" : "Save and open"}</button>
      <button type="button" class="ui-button playgrounds-button" onClick={() => complete(false)}>{view.next.kind === "close" ? "Close without saving" : "Open without saving"}</button>
      <button type="button" class="ui-button playgrounds-button" onClick={() => { playgroundDialog.value = null; }}>Keep editing</button>
    </div>
  </div>;
}

function dialogCopy(kind: PlaygroundDialog["kind"], openedName?: string) {
  switch (kind) {
    case "browse":
      return { title: "My playgrounds", description: "Saved in this browser" };
    case "rename":
      return { title: "Rename playground", description: "Give this playground a new name." };
    case "confirm":
      return {
        title: `Changes to “${openedName ?? "your playground"}”`,
        description: "Your saved version has not been updated.",
      };
    default:
      return {
        title: kind === "copy" ? "Save a copy" : "Save playground",
        description: "Keep this code so you can open it again.",
      };
  }
}

export function PlaygroundLibrary() {
  const view = playgroundDialog.value;
  const isOpen = view !== null;
  const { dialogRef, headingRef } = usePlaygroundDialog(view?.kind);
  const importRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [pendingDeletion, setPendingDeletion] = useState<string | null>(null);
  const cancelDelete = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState("");
  const [deletion, setDeletion] = useState<{ name: string; undo: () => void } | null>(null);
  const entries = savedPlaygrounds.value;
  const previous = previousPlayground.value;
  const matching = entries.filter(entry => `${entry.name} ${playgroundLabel(entry.state)}`.toLocaleLowerCase().includes(query.toLocaleLowerCase().trim()));

  useEffect(() => {
    if (!isOpen) return;
    setQuery("");
    setExpandedId(null);
    setPendingDeletion(null);
    setDeletion(null);
  }, [isOpen]);
  useEffect(() => {
    setError("");
    if (view?.kind !== "browse") setPendingDeletion(null);
  }, [view?.kind]);
  useEffect(() => { if (pendingDeletion) cancelDelete.current?.focus(); }, [pendingDeletion]);

  const attempt = (action: () => void) => {
    try { action(); setError(""); } catch (cause) { setError(message(cause)); }
  };
  const remove = (id: string) => attempt(() => {
    const { name, restore } = removePlaygroundWithUndo(id);
    setExpandedId(null);
    setPendingDeletion(null);
    headingRef.current?.focus();
    const undo = () => {
      try {
        if (!restore()) return;
        setDeletion(null);
        showToast("Playground restored.");
      } catch (cause) {
        const errorMessage = message(cause);
        setError(errorMessage);
        showToast(errorMessage, "error");
      }
    };
    setDeletion({ name, undo });
    showToast(`Deleted “${name}”.`, "success", 8000, { label: "Undo", onClick: undo });
  });
  const importFile = async (file?: File) => {
    if (!file) return;
    try {
      const count = await importPlaygroundBackup(file);
      setQuery(""); setError("");
      showToast(`Imported ${count} playground${count === 1 ? "" : "s"}.`);
    } catch (cause) { setError(`${message(cause)} Choose a JSON backup exported from TryJS.`); }
    if (importRef.current) importRef.current.value = "";
  };

  if (!view) return null;
  const { title, description } = dialogCopy(view.kind, view.kind === "confirm" ? openedSavedPlayground.value?.name : undefined);
  return <dialog id="playground-dialog" class={`surface-panel playgrounds-dialog${view.kind === "browse" ? " playgrounds-dialog--panel" : " playgrounds-dialog--save"}`}
    ref={dialogRef} aria-labelledby="playgrounds-title" aria-describedby="playgrounds-description"
    onKeyDown={event => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      playgroundDialog.value = null;
    }}
    onCancel={event => { event.preventDefault(); playgroundDialog.value = null; }}
    onClick={event => { if (event.target === event.currentTarget) playgroundDialog.value = null; }}>
    <div class="playgrounds-shell">
      <header class="playgrounds-header">
        <div><h2 class="surface-panel__title" id="playgrounds-title" ref={headingRef} tabIndex={-1}>{title}</h2>
          {view.kind !== "browse" && <p id="playgrounds-description">{description}</p>}</div>
        <button type="button" class="playgrounds-close" aria-label="Close My playgrounds" onClick={() => { playgroundDialog.value = null; }}>×</button>
      </header>
      {view.kind === "confirm" ? <SaveBeforeLeaving view={view} /> : view.kind !== "browse" ? <SaveForm key={`${view.kind}:${view.kind === "rename" ? view.id : ""}`} view={view} /> : <>
        <div class="playgrounds-body">
          <p id="playgrounds-description" class="playgrounds-info" role="note">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" aria-hidden="true">
              <circle cx="8" cy="8" r="6" /><path d="M8 7.5v3M8 5.25h.01" />
            </svg>
            {description}
          </p>
          {(error || libraryError.value) && <p class="playgrounds-error" role="alert">{error || libraryError.value}</p>}
          {deletion && <p class="playgrounds-notice" role="status">Deleted “{deletion.name}”. <button type="button" onClick={deletion.undo}>Undo</button></p>}
          <div class="playgrounds-create">
            <button type="button" class="ui-button ui-button--primary playgrounds-button" disabled={!canSavePlayground.value} onClick={() => beginPlaygroundSave(Boolean(activePlayground.value))}>
              {activePlayground.value ? "Save a copy…" : "Save current code…"}
            </button>
            {!canSavePlayground.value && <span>Write some code first.</span>}
          </div>
          {entries.length > 5 && <div class="playgrounds-search">
            <label class="sr-only" for="playground-search">Find a saved playground</label>
            <input id="playground-search" type="search" value={query} placeholder="Find a playground…" onInput={event => setQuery(event.currentTarget.value)} />
          </div>}
          {entries.length > 0 && <ul class="playgrounds-list" aria-label="Saved playgrounds">
            {matching.map(entry => <li key={entry.id}>
              <div class="playgrounds-row">
                <button type="button" class="playgrounds-open" aria-label={`Open ${entry.name}`} onClick={() => attempt(() => { requestPlaygroundTransition({ kind: "open", id: entry.id }); })}>
                  <span class="playgrounds-entry">
                    <strong>{entry.name}</strong>
                    <span class="playgrounds-entry__meta">
                      <span class="playgrounds-mode">{playgroundLabel(entry.state)}</span>
                      <time dateTime={new Date(entry.updatedAt).toISOString()} title={new Date(entry.updatedAt).toLocaleString()}>{relativeTime(entry.updatedAt)}</time>
                    </span>
                  </span>
                </button>
                <button type="button" class="ui-button ui-button--quiet playgrounds-row__icon" aria-label={`Rename ${entry.name}`} title="Rename"
                  onClick={() => { playgroundDialog.value = { kind: "rename", id: entry.id }; }}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true">
                    <path d="m3 10.5-.5 3 3-.5 7.25-7.25-2.5-2.5L3 10.5Zm6.25-6.25 2.5 2.5" />
                  </svg>
                </button>
                <button type="button" class="ui-button ui-button--quiet playgrounds-row__icon" aria-label={`Delete ${entry.name}`} title="Delete"
                  onClick={() => { setExpandedId(null); setPendingDeletion(entry.id); }}>
                  <svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M3 4.5h10m-8.5 0 .5 9h6l.5-9M6.25 4.5V2.75h3.5V4.5M7 7v4m2-4v4" />
                  </svg>
                </button>
                <button type="button" class="playgrounds-more" aria-label={`Actions for ${entry.name}`} aria-expanded={expandedId === entry.id}
                  aria-controls={expandedId === entry.id ? `playground-actions-${entry.id}` : undefined}
                  title="More actions" onClick={() => { setPendingDeletion(null); setExpandedId(expandedId === entry.id ? null : entry.id); }}>•••</button>
              </div>
              {pendingDeletion === entry.id && <div class="playgrounds-row-actions" role="group" aria-label={`Confirm deletion of ${entry.name}`}>
                <p>Delete “{entry.name}”?</p>
                <button ref={cancelDelete} type="button" class="ui-button playgrounds-button" onClick={() => {
                  setPendingDeletion(null);
                  headingRef.current?.focus();
                }}>Cancel</button>
                <button type="button" class="ui-button playgrounds-button playgrounds-button--danger" onClick={() => remove(entry.id)}>Delete</button>
              </div>}
              {expandedId === entry.id && <div class="playgrounds-row-actions" id={`playground-actions-${entry.id}`}>
                <button type="button" class="ui-button playgrounds-button" onClick={() => attempt(() => {
                  duplicateSavedPlayground(entry.id); setExpandedId(null); showToast("Playground duplicated.");
                })}>Duplicate</button>
                <button type="button" class="ui-button playgrounds-button" onClick={() => attempt(() => downloadPlayground(entry))}>Export backup (.json)</button>
              </div>}
            </li>)}
          </ul>}
          {entries.length > 0 && matching.length === 0 && <p class="playgrounds-no-results" role="status">No playgrounds match “{query}”.</p>}
          {entries.length === 0 && !libraryError.value && <div class="playgrounds-empty">
            <h3>No saved playgrounds yet</h3><p>Save code with a name to open it here later.</p>
          </div>}
          {previous && !samePlayground(previous, capturePlayground()) && <div class="playgrounds-earlier">
            <span>Code replaced earlier · {playgroundLabel(previous)}</span>
            <code>{playgroundText(previous).trim().split("\n", 1)[0].slice(0, 90)}</code>
            <button type="button" class="playgrounds-file-action" onClick={() => attempt(() => requestPlaygroundTransition({ kind: "recover" }))}>Open this code</button>
          </div>}
        </div>
        <footer class="playgrounds-footer">
          <input type="file" ref={importRef} accept=".json,application/json" hidden onChange={event => { void importFile(event.currentTarget.files?.[0]); }} />
          <button type="button" class="playgrounds-file-action" onClick={() => importRef.current?.click()}>Import (.json)</button>
          <button type="button" class="playgrounds-file-action" disabled={!canSavePlayground.value} onClick={() => attempt(() => {
            const state = capturePlayground();
            const active = activePlayground.value;
            downloadPlayground(newSavedPlayground(active?.name ?? "Untitled playground", state), "current");
          })}>Export (.json)</button>
          {entries.length > 0 && <button type="button" class="playgrounds-file-action" onClick={() => attempt(downloadPlaygroundLibrary)}>Export library (.json)</button>}
        </footer>
      </>}
    </div>
  </dialog>;
}
