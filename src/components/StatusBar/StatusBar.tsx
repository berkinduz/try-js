import { consoleOutput, executionTime, isLoadingModules, isRunning } from "../../state/console";
import { mode } from "../../state/editor";
import { activePlayground, hasUnsavedChanges, savedElsewhere } from "../../state/playgrounds";
import { previewConsoles, previewRunStatus } from "../../state/preview-console";
import { autoRunEnabled, setAutoRunEnabled } from "../../state/settings";
import { trackSupportClick } from "../../utils/analytics";
import { ToastContainer } from "../Toast/Toast";
import { UsageFeedback } from "./UsageFeedback";
import "./StatusBar.css";

export function StatusBar() {
  const current = mode.value;
  const preview = current === "js" ? null : previewRunStatus[current].value;
  const running = preview ? preview.running : isRunning.value || isLoadingModules.value;
  const time = preview ? preview.duration : executionTime.value;
  const elapsed = time === null ? "" : time < 1 ? "<1 ms" : `${Math.round(time)} ms`;
  const entries = current === "js" ? consoleOutput.value : previewConsoles[current].value;
  let errors = 0;
  let warnings = 0;
  for (const entry of entries) {
    if (entry.previous) continue;
    if (entry.kind === "error" ? entry.severity === "warning" : entry.method === "warn") warnings++;
    else if (entry.kind === "error" || entry.method === "error") errors++;
  }
  const saved = activePlayground.value && !hasUnsavedChanges.value && !savedElsewhere.value;

  return <>
    <div class="workspace-overlays">
      <ToastContainer />
      <UsageFeedback />
    </div>
    <footer class="statusbar" aria-label="Workspace status">
      <div class="statusbar__start">
        <a class="statusbar__support" href="https://buymeacoffee.com/berkinduz" target="_blank" rel="noopener noreferrer"
          onClick={() => trackSupportClick("footer")}>
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25"
            stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M2.5 6h8v3a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3V6Zm8 .5h1.25a1.75 1.75 0 1 1 0 3.5h-1.5M2 14h11M5 4V2m3 2V2" />
          </svg>
          Support TryJS
        </a>
        <div class="statusbar__details" role="status">
          {running ? <span>Running…</span> : elapsed && <span class="statusbar__elapsed" aria-label={`Execution time ${elapsed}`}>{elapsed}</span>}
          {errors > 0 && <span class="statusbar__errors">{errors} {errors === 1 ? "error" : "errors"}</span>}
          {warnings > 0 && <span class="statusbar__warnings">{warnings} {warnings === 1 ? "warning" : "warnings"}</span>}
          {saved && <span>Saved</span>}
        </div>
      </div>
      <label class="statusbar__automatic">
        Auto-run
        <input class="ui-switch" type="checkbox" role="switch" checked={autoRunEnabled.value}
          onChange={(event) => setAutoRunEnabled(event.currentTarget.checked)} />
      </label>
    </footer>
  </>;
}
