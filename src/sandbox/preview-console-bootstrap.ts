import { PREVIEW_CONSOLE_FORMATTER } from "./preview-console-formatter.ts";
import { PREVIEW_SCHEME_MESSAGE } from "./preview-document.ts";

export type PreviewSurface = "web" | "react";

/** Observe console output and readiness inside the isolated preview document. */
export function buildPreviewConsoleBootstrap(surface: PreviewSurface): string {
  const registerSuccess = surface === "react"
    ? "window.__tryjsReportReactSuccess = reportSuccess;"
    : 'window.addEventListener("load", reportSuccess);';

  return `
(function() {
  var generation = __TRYJS_GENERATION__;
  var source = ${JSON.stringify(`tryjs-${surface}`)};
  var hadError = false;
${PREVIEW_CONSOLE_FORMATTER}
  var methods = ["log", "warn", "error", "info"];
  methods.forEach(function(method) {
    var original = console[method];
    console[method] = function() {
      if (method === "error") hadError = true;
      var args = [];
      for (var i = 0; i < arguments.length; i++) {
        var value = arguments[i];
        var type = typeof value;
        if (value === null || type === "number" || type === "boolean" || type === "undefined" || type === "bigint") {
          args.push(value);
        } else {
          args.push(formatConsoleArg(value));
        }
      }
      sendConsole(method, args);
      original.apply(console, arguments);
    };
  });
  function sendConsole(method, args) {
    parent.postMessage({ source: source, generation: generation, type: "console", method: method, args: args }, "*");
  }
  function reportError(message, error, category, filename, lineno, colno, errorType) {
    hadError = true;
    var text = String(message);
    if (text === "Script error." || text === "Script error") {
      text = "Script error. The browser did not provide the error message or source location. Check the code that ran just before the error.";
    }
    parent.postMessage({ source: source, generation: generation, type: "error", errorType: errorType || "error",
      category: category, message: text, stack: error && error.stack, filename: filename,
      errorName: error && error.name, lineno: lineno, colno: colno }, "*");
  }
  window.__tryjsReportPreviewError = function(error, category) {
    reportError(error && error.message || String(error), error, category || "runtime");
  };
  window.onerror = function(message, filename, lineno, colno, error) {
    var noFrames = !/^(?:\\s*at\\s|[^\\r\\n]*@)/m.test(error && error.stack || "");
    var syntax = noFrames && (error && error.name === "SyntaxError" || /SyntaxError/.test(String(message)));
    reportError(message, error, syntax ? "syntax" : "runtime", filename, lineno, colno);
  };
  window.addEventListener("unhandledrejection", function(event) {
    reportError("Unhandled rejection: " + String(event.reason), event.reason, "runtime", undefined, undefined, undefined, "unhandledrejection");
  });
  window.addEventListener("message", function(event) {
    var data = event.data;
    if (event.source !== parent || !data || data.type !== "${PREVIEW_SCHEME_MESSAGE}" ||
        (data.scheme !== "light" && data.scheme !== "dark")) return;
    var preference = document.querySelector("meta[data-tryjs-preview-scheme]");
    if (preference && preference.content !== data.scheme) preference.content = data.scheme;
  });
  function reportSuccess() {
    setTimeout(function() {
      if (!hadError) {
        parent.postMessage({ source: source, generation: generation, type: "preview-success" }, "*");
      }
    }, 0);
  }
  ${registerSuccess}
})();
`;
}
