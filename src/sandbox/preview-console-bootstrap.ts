import { PREVIEW_CONSOLE_FORMATTER } from "./preview-console-formatter.ts";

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
        args.push(formatConsoleArg(arguments[i]));
      }
      sendConsole(method, args);
      original.apply(console, arguments);
    };
  });
  function sendConsole(method, args) {
    parent.postMessage({ source: source, generation: generation, type: "console", method: method, args: args }, "*");
  }
  window.onerror = function(message) {
    hadError = true;
    var text = String(message);
    if (text === "Script error." || text === "Script error") {
      text = "Script error. The browser did not provide the error message or source location. Check the code that ran just before the error.";
    }
    sendConsole("error", [text]);
  };
  window.addEventListener("unhandledrejection", function(event) {
    hadError = true;
    sendConsole("error", ["Unhandled rejection: " + String(event.reason)]);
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
