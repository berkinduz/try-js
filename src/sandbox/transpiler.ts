import { transform } from "sucrase";
import type { TransformResult } from "sucrase";
import type { Language } from "../utils/playground.ts";
import type { SourcePosition } from "./source-location.ts";

export interface TranspileResult {
  code: string;
  error: null;
  sourceMap?: TransformResult["sourceMap"];
}

interface TranspileError {
  code: null;
  error: string;
  location?: SourcePosition;
}

function errorPosition(error: unknown): SourcePosition | undefined {
  const loc = (error as { loc?: { line: number; column: number } })?.loc;
  return loc ? { line: loc.line, column: loc.column } : undefined;
}

function transpileError(error: unknown, filename: string): TranspileError {
  const location = errorPosition(error);
  const message = error instanceof Error ? error.message : String(error);
  const prefix = `Error transforming ${filename}: `;
  const suffix = location ? ` (${location.line}:${location.column})` : "";
  const detail = message.startsWith(prefix) ? message.slice(prefix.length) : message;
  return { code: null, error: suffix && detail.endsWith(suffix) ? detail.slice(0, -suffix.length) : detail, location };
}

/** Browsers often omit eval/module syntax-error coordinates. Only use a parser location
 * after the browser has rejected the JavaScript, so new browser syntax still works. */
export function syntaxErrorPosition(source: string): SourcePosition | undefined {
  try {
    transform(source, { transforms: [], disableESTransforms: true });
  } catch (error) {
    return errorPosition(error);
  }
}

export function transpile(
  source: string,
  lang: Language
): TranspileResult | TranspileError {
  if (lang === "javascript") {
    return { code: source, error: null };
  }

  try {
    const result = transform(source, {
      transforms: ["typescript"],
      disableESTransforms: true,
      filePath: "playground.ts",
      sourceMapOptions: { compiledFilename: "playground.js" },
    });
    return { code: result.code, sourceMap: result.sourceMap, error: null };
  } catch (e) {
    return transpileError(e, "playground.ts");
  }
}

/** Transpile JSX code (for React playground). */
export function transpileJsx(source: string): TranspileResult | TranspileError {
  try {
    const result = transform(source, {
      transforms: ["jsx"],
      jsxRuntime: "automatic",
      production: true,
      disableESTransforms: false,
      filePath: "App.jsx",
      sourceMapOptions: { compiledFilename: "react-preview.js" },
    });
    return { code: result.code, sourceMap: result.sourceMap, error: null };
  } catch (e) {
    return transpileError(e, "App.jsx");
  }
}
