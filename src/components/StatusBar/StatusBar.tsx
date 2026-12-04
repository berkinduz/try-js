import { consoleOutput, executionTime, isLoadingModules, isRunning } from "../../state/console";
import { mode } from "../../state/editor";
import { activePlayground, hasUnsavedChanges, savedElsewhere } from "../../state/playgrounds";
import { previewConsoles, previewRunStatus } from "../../state/preview-console";
import { autoRunEnabled, setAutoRunEnabled } from "../../state/settings";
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
      <div class="statusbar__details" role="status">
        {running ? <span>Running…</span> : elapsed && <span class="statusbar__elapsed" aria-label={`Execution time ${elapsed}`}>{elapsed}</span>}
        {errors > 0 && <span class="statusbar__errors">{errors} {errors === 1 ? "error" : "errors"}</span>}
        {warnings > 0 && <span class="statusbar__warnings">{warnings} {warnings === 1 ? "warning" : "warnings"}</span>}
        {saved && <span>Saved</span>}
      </div>
      <label class="statusbar__automatic">
        Auto-run
        <input class="ui-switch" type="checkbox" role="switch" checked={autoRunEnabled.value}
          onChange={(event) => setAutoRunEnabled(event.currentTarget.checked)} />
      </label>
    </footer>
  </>;
}
