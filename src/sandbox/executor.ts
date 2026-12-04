import { batch } from "@preact/signals";
import { SANDBOX_BOOTSTRAP, SANDBOX_BOOTSTRAP_MODULE } from "./sandbox-bootstrap";
import { prepareExecution, moduleLoader, loadTranspiler, locateSyntaxError } from "./execution-source";
import type { ExecutionError } from "./execution-source";
import type { TranspileResult } from "./transpiler";
import { readExecutionMessage } from "./execution-messages";
import type { SourceLocation, SourceSnapshot } from "./source-location";
import { sourceLocation } from "./source-location";
import { checkTypes, type TypeDiagnostic } from "./type-checker";
import type { SerializedValue } from "../utils/format";
import type { ErrorCategory, ErrorEntry } from "../state/console";
import type { ConsoleMethod, ExecutionMessage } from "./execution-messages";
import { EXECUTION_TIMEOUT, MODULE_EXECUTION_TIMEOUT } from "../utils/constants";
import {
  isSuccessfulRunEligible,
  trackSuccessfulRun,
  type RunTrigger,
} from "../utils/analytics";

export type TypeCheckStatus = "available" | "unavailable" | "retrying";
type ExecutionTrigger = RunTrigger | "starter";

interface ExecutionOutput {
  addConsoleEntry: (method: ConsoleMethod | "result", args: SerializedValue[], location?: SourceLocation) => void;
  addErrorEntry: (
    kind: "error" | "unhandledrejection", message: string, stack?: string,
    line?: number, column?: number, location?: SourceLocation,
    category?: ErrorCategory, severity?: ErrorEntry["severity"],
  ) => number;
  locateError: (id: number, location: SourceLocation, category: ErrorCategory) => void;
  beginRun: (trigger: ExecutionTrigger) => () => void;
  setRunning: (running: boolean) => void;
  setTime: (ms: number | null) => void;
  setLoadingModules: (loading: boolean) => void;
  setTypeCheckStatus: (status: TypeCheckStatus) => void;
}

// Short executions finish before the loading indicator would become visible.
const RUNNING_INDICATOR_DELAY = 150;

/** One runtime instance owns the iframe, timers and diagnostics of a document. */
export function createExecutor(output: ExecutionOutput) {
  let currentIframe: HTMLIFrameElement | null = null;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let runningIndicatorId: ReturnType<typeof setTimeout> | null = null;
  let executionDone = false;
  let executionHadError = false;
  let activeRun: {
    surface: SourceSnapshot["language"];
    trigger: RunTrigger;
    eligibleAtStart: boolean;
    editedAtStart: boolean;
  } | null = null;

  let nextExecutionId = 0;
  let currentExecution: (ReturnType<typeof prepareExecution> & { source: SourceSnapshot }) | null = null;
  let typeCheckSource: SourceSnapshot | null = null;
  let typeCheckStatus: TypeCheckStatus = "available";

  function updateTypeCheckStatus(status: TypeCheckStatus) {
    typeCheckStatus = status;
    output.setTypeCheckStatus(status);
  }

  function errorLocation(error: ExecutionError): SourceLocation | undefined {
    const position = currentExecution?.locate(error);
    return currentExecution ? sourceLocation(currentExecution.source, position) : undefined;
  }
  // Code to run when iframe sends "ready" (avoids srcdoc/onload race).
  let pendingCode: string | null = null;
  let transitionOutput: (() => void) | null = null;
  // Type-checking state: run id prevents stale results from a previous run.
  let typeCheckRunId = 0;
  let typeCheckPromise: Promise<TypeDiagnostic[] | null> | null = null;

  function transitionConsole() {
    const transition = transitionOutput;
    transitionOutput = null;
    transition?.();
  }

  function publishOutput<Result>(write: () => Result): Result {
    return batch(() => {
      transitionConsole();
      return write();
    });
  }

  /** Publish pending type diagnostics and report whether the run type-checked. */
  async function flushTypeErrors(): Promise<boolean> {
    if (!typeCheckPromise) return true;
    const capturedRunId = typeCheckRunId;
    const source = typeCheckSource;
    const promise = typeCheckPromise;
    typeCheckPromise = null;
    const diagnostics = await promise;
    if (typeCheckRunId !== capturedRunId) return false; // stale
    updateTypeCheckStatus(diagnostics === null ? "unavailable" : "available");
    if (diagnostics === null) return false;
    let passed = true;
    for (const d of diagnostics) {
      const { category } = d;
      if (category === "error" || category === "warning") {
        passed = false;
        const location = source ? sourceLocation(source, { line: d.line, column: d.col }) : undefined;
        publishOutput(() => output.addErrorEntry("error", d.message, undefined, d.line, d.col, location, "type", category));
      }
    }
    return passed;
  }

  function beginTypeCheck(source: SourceSnapshot) {
    typeCheckSource = source;
    if (typeCheckStatus === "unavailable") updateTypeCheckStatus("retrying");
    typeCheckPromise = checkTypes(source.code).catch(() => null);
  }

  /** Retry diagnostics without running the user's code again. */
  function retryTypeChecking(source: SourceSnapshot) {
    if (source.language !== "typescript" || typeCheckStatus !== "unavailable") return;
    ++typeCheckRunId;
    beginTypeCheck(source);
    void flushTypeErrors();
  }

  function cleanup() {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (runningIndicatorId) {
      clearTimeout(runningIndicatorId);
      runningIndicatorId = null;
    }
    if (currentIframe) {
      currentIframe.remove();
      currentIframe = null;
    }
    pendingCode = null;
    currentExecution = null;
    output.setLoadingModules(false);
  }

  type RuntimeError = Extract<ExecutionMessage, { type: "error" }>;

  function appendRuntimeError(error: RuntimeError, location?: SourceLocation, category: ErrorCategory = "runtime") {
    const stack = error.stack && !/__jspark|postMessage|about:srcdoc|tryjs-run-|blob:/.test(error.stack)
      ? error.stack : undefined;
    let message = error.message;
    if (!location && !error.errorName && !error.filename && message === "Script error.") {
      message += " Error details are unavailable in this browser.";
    } else if (!location && /(?:^|\n)eval code@(?:\n|$)/.test(error.stack ?? "")) {
      message += " Source location is unavailable in this browser.";
    }
    return publishOutput(() => output.addErrorEntry(error.errorType, message, stack, location?.line, location?.column, location, category));
  }

  function reportRuntimeError(error: RuntimeError) {
    executionHadError = true;
    const execution = currentExecution;
    const location = errorLocation(error);
    if (execution && error.errorName === "SyntaxError" && error.errorType === "error") {
      const id = appendRuntimeError(error, location, location ? "runtime" : "syntax");
      void locateSyntaxError(execution.source.code).then((position) => {
        const parsed = sourceLocation(execution.source, position);
        if (execution === currentExecution && parsed) output.locateError(id, parsed, "syntax");
      });
      return;
    }
    appendRuntimeError(error, location);
  }

  function completeExecution(duration: number) {
    if (executionDone) return;
    executionDone = true;
    clearTimeout(runningIndicatorId ?? undefined);
    runningIndicatorId = null;
    clearTimeout(timeoutId ?? undefined);
    timeoutId = null;
    output.setRunning(false);
    output.setLoadingModules(false);
    output.setTime(duration);
    const completedRun = activeRun;
    const completedId = nextExecutionId;
    const runtimeSucceeded = !executionHadError;
    activeRun = null;
    void flushTypeErrors().then((typeCheckSucceeded) => {
      if (completedId !== nextExecutionId) return;
      transitionConsole();
      if (runtimeSucceeded && typeCheckSucceeded && completedRun) {
        trackSuccessfulRun(
          completedRun.surface,
          completedRun.trigger,
          completedRun.eligibleAtStart,
          completedRun.editedAtStart,
        );
      }
    });
  }

  function handleMessage(event: MessageEvent) {
    const frame = currentIframe?.contentWindow;
    const data = readExecutionMessage(event, frame);
    if (!data || !frame) return;
    switch (data.type) {
      case "console": {
        const error = data.args.find((argument) => argument.type === "error");
        publishOutput(() => output.addConsoleEntry(data.method, data.args, error ? errorLocation(error) : undefined));
        break;
      }
      case "result":
        publishOutput(() => output.addConsoleEntry("result", [data.value]));
        break;
      case "error":
        reportRuntimeError(data);
        break;
      case "ready":
        if (pendingCode !== null) {
          // The validated frame has an opaque origin, so it requires a wildcard target.
          frame.postMessage({ source: "jspark", type: "run", code: pendingCode }, "*");
          pendingCode = null;
        }
        break;
      case "done":
        completeExecution(data.executionTime);
        break;
    }
  }

  function executeCode(snapshot: SourceSnapshot, trigger: ExecutionTrigger = "auto") {
    const { code: source, language: lang } = snapshot;
    const executionId = ++nextExecutionId;
    window.addEventListener("message", handleMessage);
    cleanup();
    transitionOutput = output.beginRun(trigger);
    executionDone = false;
    executionHadError = false;
    activeRun = trigger === "starter" ? null : {
      surface: lang,
      trigger,
      eligibleAtStart: isSuccessfulRunEligible(trigger),
      editedAtStart: isSuccessfulRunEligible("auto"),
    };

    // Start type checking for TypeScript (non-blocking, results shown after execution)
    ++typeCheckRunId;
    if (lang === "typescript") {
      beginTypeCheck(snapshot);
    } else {
      typeCheckPromise = null;
      updateTypeCheckStatus("available");
    }

    // Don't set isRunning = true immediately.
    // Instead, wait RUNNING_INDICATOR_DELAY ms. If execution finishes
    // before then, we never show "Running..." → no flicker.
    runningIndicatorId = setTimeout(() => {
      if (!executionDone) {
        output.setRunning(true);
      }
      runningIndicatorId = null;
    }, RUNNING_INDICATOR_DELAY);

    if (lang === "javascript") {
      startExecution(snapshot, { code: source, error: null }, executionId);
    } else {
      void transpileAndExecute(snapshot, executionId);
    }
  }

  async function transpileAndExecute(snapshot: SourceSnapshot, executionId: number) {
    let compiler: Awaited<ReturnType<typeof loadTranspiler>>;
    try {
      compiler = await loadTranspiler();
    } catch {
      if (executionId === nextExecutionId) {
        failExecution("Could not load the TypeScript compiler. Check your connection and reload the editor to try again.");
      }
      return;
    }
    if (executionId !== nextExecutionId) return;

    const result = compiler.transpile(snapshot.code, "typescript");
    if (result.error !== null) {
      const location = sourceLocation(snapshot, result.location);
      failExecution(result.error, location, "syntax");
      return;
    }
    startExecution(snapshot, result, executionId);
  }

  function failExecution(message: string, location?: SourceLocation, category: ErrorCategory = "runtime") {
    executionHadError = true;
    activeRun = null;
    publishOutput(() => {
      output.addErrorEntry("error", message, undefined, location?.line, location?.column, location, category);
      output.setTime(null);
    });
    executionDone = true;
    clearTimeout(runningIndicatorId ?? undefined);
    runningIndicatorId = null;
    output.setRunning(false);
    void flushTypeErrors();
  }

  function startExecution(snapshot: SourceSnapshot, result: TranspileResult, executionId: number) {
    currentExecution = { ...prepareExecution(snapshot.code, result, executionId), source: snapshot };
    if (currentExecution.module) {
      executeModuleCode(currentExecution.code);
    } else {
      executeEvalCode(currentExecution.code);
    }
  }

  /** Standard eval()-based execution path (no imports). */
  function executeEvalCode(codeToRun: string) {
    pendingCode = codeToRun;

    const bootstrapForHtml = SANDBOX_BOOTSTRAP.replace(/<\/script/gi, "<\\/script");
    const srcdoc =
      "<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body><script>" +
      bootstrapForHtml +
      "</script></body></html>";

    const iframe = document.createElement("iframe");
    iframe.sandbox.add("allow-scripts");
    iframe.style.display = "none";
    currentIframe = iframe;
    iframe.srcdoc = srcdoc;
    document.body.appendChild(iframe);

    // Execution timeout
    timeoutId = setTimeout(() => {
      cleanup();
      failExecution(`Execution timed out after ${EXECUTION_TIMEOUT / 1000}s. Possible infinite loop?`);
    }, EXECUTION_TIMEOUT);
  }

  /** Module-based execution path (code has imports, uses esm.sh). */
  function executeModuleCode(moduleCode: string) {
    output.setLoadingModules(true);
    const bootstrapForHtml = SANDBOX_BOOTSTRAP_MODULE.replace(/<\/script/gi, "<\\/script");
    const loaderForHtml = moduleLoader(moduleCode).replace(/<\/script/gi, "<\\/script");
    const srcdoc =
      "<!DOCTYPE html><html><head><meta charset=\"utf-8\"></head><body>" +
      "<script>" + bootstrapForHtml + "</script>" +
      "<script type=\"module\">" + loaderForHtml + "</script></body></html>";

    const iframe = document.createElement("iframe");
    iframe.sandbox.add("allow-scripts");
    iframe.style.display = "none";
    currentIframe = iframe;
    iframe.srcdoc = srcdoc;
    document.body.appendChild(iframe);

    // Longer timeout for module execution (network fetches)
    timeoutId = setTimeout(() => {
      cleanup();
      failExecution(`Execution timed out after ${MODULE_EXECUTION_TIMEOUT / 1000}s. Check your imports or network connection.`);
    }, MODULE_EXECUTION_TIMEOUT);
  }

  function stopExecution() {
    ++nextExecutionId;
    window.removeEventListener("message", handleMessage);
    cleanup();
    ++typeCheckRunId;
    typeCheckPromise = null;
    transitionOutput = null;
    executionDone = true;
    activeRun = null;
    output.setRunning(false);
    output.setTime(null);
    updateTypeCheckStatus("available");
  }

  return { executeCode, retryTypeChecking, stopExecution };
}
