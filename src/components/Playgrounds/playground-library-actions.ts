import { currentSurface, openedSavedPlayground, playgroundVersion, setActiveSavedPlayground } from "../../state/editor";
import { importPlaygrounds, removeSavedPlayground, restoreSavedPlayground } from "../../state/playgrounds";
import { trackEvent } from "../../utils/analytics";
import { downloadText } from "../../utils/download";
import { exportBackup, MAX_BACKUP_BYTES, parseBackup, readLibrary, type SavedPlayground } from "../../utils/library";

export function downloadPlayground(entry: SavedPlayground, scope: "single" | "current" = "single") {
  downloadText(exportBackup([entry]), "tryjs-playground.json");
  trackEvent("playground_backup_exported", { scope });
}

export function downloadPlaygroundLibrary() {
  downloadText(exportBackup(readLibrary(window.localStorage)), "tryjs-playgrounds.json");
  trackEvent("playground_backup_exported", { scope: "all" });
}

export async function importPlaygroundBackup(file: File): Promise<number> {
  if (file.size > MAX_BACKUP_BYTES) throw new Error("Choose a TryJS file smaller than 2 MB.");
  const incoming = parseBackup(await file.text());
  importPlaygrounds(incoming);
  return incoming.length;
}

export function removePlaygroundWithUndo(id: string) {
  const previous = openedSavedPlayground.value;
  const revision = playgroundVersion.value;
  const surface = currentSurface.value;
  const removed = removeSavedPlayground(id);
  let restoredAlready = false;

  return {
    name: removed.name,
    restore() {
      if (restoredAlready) return false;
      const restored = restoreSavedPlayground(removed);
      restoredAlready = true;
      // Reattach the saved record only if the editor is still on the same working copy.
      if (
        previous?.id === removed.id &&
        playgroundVersion.value === revision &&
        currentSurface.value === surface &&
        openedSavedPlayground.value?.id === removed.id
      ) {
        setActiveSavedPlayground({ ...restored, updatedAt: previous.updatedAt });
      }
      return true;
    },
  };
}
