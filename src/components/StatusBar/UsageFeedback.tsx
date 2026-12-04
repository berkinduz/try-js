import { signal } from "@preact/signals";
import { useEffect, useId } from "preact/hooks";
import { currentSurface } from "../../state/editor";
import {
  trackUsageIntentSelected,
  trackUsageInviteDismissed,
  trackUsageInviteViewed,
  trackUsageQuestionViewed,
} from "../../utils/analytics";
import { isUsageIntent, type UsageIntent } from "../../utils/analytics-policy";
import { readLocal, readSession, writeLocal, writeSession } from "../../utils/storage";
import { showToast } from "../Toast/Toast";
import "./UsageFeedback.css";

const ANSWER_KEY = "tryjs:usage-feedback:answer:v1";
const LEGACY_ANSWER_KEY = "tryjs:usage-feedback:v1";
const SHOWN_KEY = "tryjs:usage-feedback:shown";
const RUN_COUNT_KEY = "tryjs:usage-feedback:runs";
const RUNS_BEFORE_PROMPT = 3;
const options: { intent: UsageIntent; label: string }[] = [
  { intent: "check_snippet", label: "Check a code snippet" },
  { intent: "learn_js_ts", label: "Learn JavaScript or TypeScript" },
  { intent: "try_web_ui", label: "Try a small web interface" },
  { intent: "other", label: "Something else" },
];

const arm = signal(false);
let shown = readSession(SHOWN_KEY) === "true";
let runCount = Number(readSession(RUN_COUNT_KEY)) || 0;
const previousAnswer = readSession(LEGACY_ANSWER_KEY);
if (isUsageIntent(previousAnswer) && !isUsageIntent(readLocal(ANSWER_KEY))) writeLocal(ANSWER_KEY, previousAnswer);

export function noteWorkspaceRun() {
  if (shown || previousAnswer === "skipped" || isUsageIntent(readLocal(ANSWER_KEY))) return;
  runCount = Math.min(runCount + 1, RUNS_BEFORE_PROMPT);
  writeSession(RUN_COUNT_KEY, String(runCount));
  if (runCount < RUNS_BEFORE_PROMPT) return;
  shown = true;
  writeSession(SHOWN_KEY, "true");
  arm.value = true;
}

export function UsageFeedback() {
  const title = useId();
  const open = arm.value;
  useEffect(() => {
    if (!open) return;
    trackUsageInviteViewed(currentSurface.peek());
    trackUsageQuestionViewed(currentSurface.peek());
  }, [open]);

  if (!open) return null;

  function finish(intent?: UsageIntent) {
    if (intent) {
      writeLocal(ANSWER_KEY, intent);
      trackUsageIntentSelected(currentSurface.value, intent);
      showToast("Thanks for the feedback.");
    } else {
      trackUsageInviteDismissed(currentSurface.value);
    }
    arm.value = false;
  }

  return <aside class="usage-feedback" aria-labelledby={title}>
    <div class="usage-feedback__card">
      <h2 id={title}>What are you trying today?</h2>
      <div class="usage-feedback__options">
        {options.map(({ intent, label }) => (
          <button key={intent} type="button" class="ui-button ui-button--quiet" onClick={() => finish(intent)}>{label}</button>
        ))}
      </div>
      <button type="button" class="ui-button ui-button--quiet" onClick={() => finish()}>Not now</button>
    </div>
  </aside>;
}
