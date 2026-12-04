/**
 * Import Quick Fixes for the TryJS editor.
 *
 * Detects undefined identifiers in JS/TS/JSX code and offers
 * VS Code-like lightbulb quick fixes to auto-import them from
 * known npm packages or React.
 *
 * Uses CodeMirror's @codemirror/lint to show diagnostics with
 * actionable fixes that insert the correct import statement.
 */

import { linter } from "@codemirror/lint";
import type { Diagnostic, Action } from "@codemirror/lint";
import type { EditorView } from "@codemirror/view";

// ---------------------------------------------------------------------------
// Import knowledge base
// ---------------------------------------------------------------------------

interface ImportSuggestion {
  /** The module specifier (e.g. "react", "lodash") */
  module: string;
  /** If true, use `import name from "module"` */
  isDefault?: boolean;
  /** If true, use `import * as name from "module"` */
  isNamespace?: boolean;
  /** Override the imported name if different from the identifier */
  importName?: string;
  /** Description shown in the quick fix */
  description?: string;
}

/**
 * Maps identifier names to their import suggestions.
 * An identifier can have multiple possible imports.
 */
const IMPORT_MAP: Record<string, ImportSuggestion[]> = {
  // --- React hooks & API ---
  useState: [{ module: "react", description: "React hook" }],
  useEffect: [{ module: "react", description: "React hook" }],
  useRef: [{ module: "react", description: "React hook" }],
  useMemo: [{ module: "react", description: "React hook" }],
  useCallback: [{ module: "react", description: "React hook" }],
  useContext: [{ module: "react", description: "React hook" }],
  useReducer: [{ module: "react", description: "React hook" }],
  useLayoutEffect: [{ module: "react", description: "React hook" }],
  useId: [{ module: "react", description: "React hook" }],
  useTransition: [{ module: "react", description: "React hook" }],
  useDeferredValue: [{ module: "react", description: "React hook" }],
  useImperativeHandle: [{ module: "react", description: "React hook" }],
  useDebugValue: [{ module: "react", description: "React hook" }],
  useSyncExternalStore: [{ module: "react", description: "React hook" }],
  createContext: [{ module: "react", description: "React API" }],
  createRef: [{ module: "react", description: "React API" }],
  forwardRef: [{ module: "react", description: "React API" }],
  memo: [{ module: "react", description: "React API" }],
  lazy: [{ module: "react", description: "React API" }],
  Suspense: [{ module: "react", description: "React component" }],
  Fragment: [{ module: "react", description: "React component" }],
  StrictMode: [{ module: "react", description: "React component" }],
  Component: [{ module: "react", description: "React class" }],
  PureComponent: [{ module: "react", description: "React class" }],
  createElement: [{ module: "react", description: "React API" }],
  cloneElement: [{ module: "react", description: "React API" }],
  isValidElement: [{ module: "react", description: "React API" }],
  Children: [{ module: "react", description: "React.Children" }],
  React: [{ module: "react", isDefault: true, description: "React library" }],
  ReactDOM: [{ module: "react-dom", isDefault: true, description: "React DOM" }],

  // --- Popular npm packages (default imports) ---
  _: [{ module: "lodash", isDefault: true, description: "Lodash utility library" }],
  lodash: [{ module: "lodash", isDefault: true, importName: "_", description: "Lodash utility library" }],
  axios: [{ module: "axios", isDefault: true, description: "HTTP client" }],
  dayjs: [{ module: "dayjs", isDefault: true, description: "Date library" }],
  moment: [{ module: "moment", isDefault: true, description: "Date library" }],
  chalk: [{ module: "chalk", isDefault: true, description: "Terminal styling" }],
  Chance: [{ module: "chance", isDefault: true, description: "Random data generator" }],

  // --- Popular npm packages (named imports) ---
  z: [{ module: "zod", description: "Schema validation" }],
  v4: [{ module: "uuid", description: "UUID v4 generator" }],
  nanoid: [{ module: "nanoid", description: "Tiny ID generator" }],
  marked: [{ module: "marked", description: "Markdown parser" }],
  confetti: [{ module: "canvas-confetti", isDefault: true, description: "Confetti animation" }],
  gsap: [{ module: "gsap", isDefault: true, description: "Animation library" }],
  p5: [{ module: "p5", isDefault: true, description: "Creative coding" }],
  mitt: [{ module: "mitt", isDefault: true, description: "Event emitter" }],
  Fuse: [{ module: "fuse.js", isDefault: true, description: "Fuzzy search" }],
  immer: [{ module: "immer", isDefault: true, description: "Immutable state" }],
  produce: [{ module: "immer", description: "Immutable state helper" }],
  Tone: [{ module: "tone", isNamespace: true, description: "Web Audio framework" }],

  // --- date-fns ---
  format: [{ module: "date-fns", description: "Format date" }],
  parseISO: [{ module: "date-fns", description: "Parse ISO date" }],
  addDays: [{ module: "date-fns", description: "Add days to date" }],
  subDays: [{ module: "date-fns", description: "Subtract days" }],
  differenceInDays: [{ module: "date-fns", description: "Days between dates" }],
  isAfter: [{ module: "date-fns", description: "Date comparison" }],
  isBefore: [{ module: "date-fns", description: "Date comparison" }],

  // --- Ramda ---
  R: [{ module: "ramda", isNamespace: true, description: "Functional library" }],

  // --- RxJS ---
  Observable: [{ module: "rxjs", description: "RxJS Observable" }],
  Subject: [{ module: "rxjs", description: "RxJS Subject" }],
  BehaviorSubject: [{ module: "rxjs", description: "RxJS BehaviorSubject" }],
  of: [{ module: "rxjs", description: "RxJS observable creator" }],
  from: [{ module: "rxjs", description: "RxJS observable creator" }],
  map: [
    { module: "rxjs/operators", description: "RxJS operator" },
  ],
  filter: [
    { module: "rxjs/operators", description: "RxJS operator" },
  ],
  pipe: [{ module: "rxjs", description: "RxJS pipe" }],

  // --- Three.js ---
  THREE: [{ module: "three", isNamespace: true, description: "3D graphics" }],
  Scene: [{ module: "three", description: "Three.js Scene" }],
  PerspectiveCamera: [{ module: "three", description: "Three.js camera" }],
  WebGLRenderer: [{ module: "three", description: "Three.js renderer" }],
  BoxGeometry: [{ module: "three", description: "Three.js geometry" }],
  MeshBasicMaterial: [{ module: "three", description: "Three.js material" }],
  Mesh: [{ module: "three", description: "Three.js mesh" }],

  // --- D3 ---
  d3: [{ module: "d3", isNamespace: true, description: "Data visualization" }],

  // --- Zod ---
  ZodSchema: [{ module: "zod", description: "Zod schema type" }],

  // --- chart.js ---
  Chart: [{ module: "chart.js/auto", isDefault: true, description: "Chart library" }],

  // --- Color libraries ---
  chroma: [{ module: "chroma-js", isDefault: true, description: "Color manipulation" }],
  Color: [{ module: "color", isDefault: true, description: "Color conversion" }],

  // --- Math libraries ---
  math: [{ module: "mathjs", isNamespace: true, description: "Math library" }],
  Decimal: [{ module: "decimal.js", isDefault: true, description: "Decimal arithmetic" }],
  Big: [{ module: "big.js", isDefault: true, description: "Arbitrary precision" }],

  // --- Parsers ---
  Papa: [{ module: "papaparse", isDefault: true, description: "CSV parser" }],
  YAML: [{ module: "js-yaml", isDefault: true, description: "YAML parser" }],
  TOML: [{ module: "toml", isDefault: true, description: "TOML parser" }],

  // --- Luxon ---
  DateTime: [{ module: "luxon", description: "Luxon DateTime" }],
  Duration: [{ module: "luxon", description: "Luxon Duration" }],
  Interval: [{ module: "luxon", description: "Luxon Interval" }],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Check if an identifier is already imported in the source code. */
function isAlreadyImported(source: string, identifier: string): boolean {
  // Quick check: does any import line mention this identifier?
  const importRegex = new RegExp(
    `import\\s+(?:` +
    // default import: import X from
    `${escapeRegex(identifier)}\\s+from|` +
    // namespace import: import * as X from
    `\\*\\s+as\\s+${escapeRegex(identifier)}\\s+from|` +
    // named import: import { ..., X, ... } from  or  import { X } from
    `\\{[^}]*\\b${escapeRegex(identifier)}\\b[^}]*\\}\\s+from` +
    `)`,
  );
  return importRegex.test(source);
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Build the import statement string.
 */
function buildImportStatement(
  identifier: string,
  suggestion: ImportSuggestion,
): string {
  const name = suggestion.importName || identifier;
  const mod = suggestion.module;

  if (suggestion.isNamespace) {
    return `import * as ${name} from "${mod}";`;
  }
  if (suggestion.isDefault) {
    return `import ${name} from "${mod}";`;
  }
  return `import { ${name} } from "${mod}";`;
}

/**
 * Find the best position to insert a new import statement.
 * Returns the offset right after the last import statement,
 * or 0 if there are no imports.
 */
function findImportInsertPosition(source: string): number {
  // Find the end of the last import statement
  const importRegex = /^import\s+.+?(?:from\s+)?['"][^'"]*['"];?\s*$/gm;
  let lastMatch: RegExpExecArray | null = null;
  let match: RegExpExecArray | null;

  while ((match = importRegex.exec(source)) !== null) {
    lastMatch = match;
  }

  if (lastMatch) {
    return lastMatch.index + lastMatch[0].length;
  }

  return 0;
}

// ---------------------------------------------------------------------------
// Identifier extraction (lightweight, no TS needed)
// ---------------------------------------------------------------------------

/**
 * Extracts identifiers from JS/TS code that could be undefined.
 * Uses a simple regex-based approach to find identifiers that:
 * - Appear as standalone words (not after .)
 * - Are not declared locally (const/let/var/function/class)
 * - Are not in import statements
 * - Are not standard globals
 */

const STANDARD_GLOBALS = new Set([
  // JS built-ins
  "undefined", "null", "true", "false", "NaN", "Infinity",
  "console", "Math", "JSON", "Object", "Array", "String", "Number",
  "Boolean", "Symbol", "BigInt", "Date", "RegExp", "Error", "TypeError",
  "RangeError", "SyntaxError", "ReferenceError", "URIError", "EvalError",
  "Map", "Set", "WeakMap", "WeakSet", "WeakRef", "Promise",
  "Proxy", "Reflect", "ArrayBuffer", "DataView",
  "Int8Array", "Uint8Array", "Int16Array", "Uint16Array",
  "Int32Array", "Uint32Array", "Float32Array", "Float64Array",
  "Function", "Generator", "AsyncGenerator",
  // Global functions
  "parseInt", "parseFloat", "isNaN", "isFinite",
  "encodeURIComponent", "decodeURIComponent", "encodeURI", "decodeURI",
  "eval", "setTimeout", "setInterval", "clearTimeout", "clearInterval",
  "requestAnimationFrame", "cancelAnimationFrame", "queueMicrotask",
  "structuredClone", "atob", "btoa", "fetch", "alert", "confirm", "prompt",
  // DOM
  "document", "window", "self", "globalThis", "performance",
  "navigator", "location", "history", "localStorage", "sessionStorage",
  "URL", "URLSearchParams", "Headers", "Request", "Response",
  "FormData", "Blob", "File", "FileReader", "FileList",
  "Event", "CustomEvent", "MouseEvent", "KeyboardEvent",
  "HTMLElement", "Element", "Node", "NodeList",
  "MutationObserver", "IntersectionObserver", "ResizeObserver",
  "AbortController", "AbortSignal",
  "TextEncoder", "TextDecoder",
  "WebSocket", "EventSource", "Worker", "SharedWorker",
  "Intl", "Screen",
  // JS keywords
  "if", "else", "for", "while", "do", "switch", "case", "break",
  "continue", "return", "throw", "try", "catch", "finally",
  "new", "delete", "typeof", "instanceof", "void", "in", "of",
  "this", "super", "class", "extends", "function", "var", "let", "const",
  "import", "export", "default", "from", "as", "async", "await",
  "yield", "static", "get", "set", "with", "debugger",
  "type", "interface", "enum", "namespace", "declare", "abstract",
  "implements", "readonly", "private", "protected", "public",
  "any", "unknown", "never", "string", "number", "boolean", "object",
  "keyof", "infer", "extends", "satisfies",
  // Common patterns
  "arguments", "module", "exports", "require", "process", "__dirname", "__filename",
  // Common short names that shouldn't trigger
  "i", "j", "k", "x", "y", "n", "e", "el", "fn", "cb", "err", "res",
  "req", "val", "key", "idx", "len", "str", "num", "obj", "arr",
  "a", "b", "c", "d", "f", "g", "h", "m", "p", "q", "r", "s", "t", "u", "v", "w",
]);

interface IdentifierLocation {
  name: string;
  from: number;
  to: number;
}

function collectDeclarations(source: string, bindings: Set<string>) {
  const declarations = /(?:const|let|var)\s+(?:\{([^}]+)\}|\[([^\]]+)\]|(\w+))|(?:function\*?\s+(\w+))|(?:class\s+(\w+))/g;
  for (const [, object, array, variable, fn, className] of source.matchAll(declarations)) {
    let names = [variable || fn || className];
    if (object) {
      names = object.split(",").map(part => part.split(":").pop()!.split("=")[0].trim());
    } else if (array) {
      names = array.split(",").map(part => part.split("=")[0].trim().replace("...", ""));
    }
    for (const name of names) if (name) bindings.add(name);
  }
}

function collectParameters(source: string, bindings: Set<string>) {
  const parameters = /(?:\(([^)]*)\)\s*(?:=>|{))|(?:(\w+)\s*=>)/g;
  for (const [, group, single] of source.matchAll(parameters)) {
    for (const parameter of (group || single || "").split(",")) {
      // Match the editor's lightweight treatment of type annotations, defaults and destructuring.
      const cleaned = parameter.split(":")[0].split("=")[0].replace(/[{}[\].]/g, " ").trim();
      for (const name of cleaned.split(/\s+/)) {
        if (/^\w+$/.test(name)) bindings.add(name);
      }
    }
  }
}

function collectImports(source: string, bindings: Set<string>) {
  const imports = /import\s+(?:(\w+)|(\*\s+as\s+(\w+))|(?:\{([^}]+)\}))\s+from/g;
  for (const [, defaultName, , namespace, named] of source.matchAll(imports)) {
    if (defaultName) bindings.add(defaultName);
    if (namespace) bindings.add(namespace);
    if (!named) continue;
    for (const part of named.split(",")) {
      const name = part.trim().match(/(?:\w+\s+as\s+)?(\w+)/)?.[1];
      if (name) bindings.add(name);
    }
  }
}

const IGNORED_LINE_PREFIXES = ["import ", "//", "/*", "*"];
const DECLARATION_KEYWORDS = ["const", "let", "var", "function", "class", "type", "interface", "enum"];
const QUOTE_MARKS = ["'", '"', "`"];

function canSuggestImport(source: string, name: string, linePrefix: string, bindings: Set<string>): boolean {
  if (!Object.prototype.hasOwnProperty.call(IMPORT_MAP, name) || STANDARD_GLOBALS.has(name) || bindings.has(name)) {
    return false;
  }
  if (linePrefix.endsWith(".") || isAlreadyImported(source, name)) return false;

  const trimmed = linePrefix.trimEnd();
  if (DECLARATION_KEYWORDS.some(keyword => trimmed.endsWith(keyword))) return false;

  // An unclosed quote on this line likely puts the identifier inside a string.
  return QUOTE_MARKS.every(quote => linePrefix.split(quote).length % 2 === 1);
}

/** Find the first source occurrence of each unresolved identifier with a known import. */
function findUndefinedIdentifiers(source: string): IdentifierLocation[] {
  const bindings = new Set<string>();
  collectDeclarations(source, bindings);
  collectParameters(source, bindings);
  collectImports(source, bindings);

  const results: IdentifierLocation[] = [];
  const seen = new Set<string>();
  let offset = 0;
  for (const line of source.split("\n")) {
    const lineOffset = offset;
    offset += line.length + 1;
    const trimmed = line.trim();
    if (IGNORED_LINE_PREFIXES.some(prefix => trimmed.startsWith(prefix))) continue;

    for (const { 1: name, index } of line.matchAll(/\b([A-Z_$][\w$]*)\b/g)) {
      if (seen.has(name) || !canSuggestImport(source, name, line.slice(0, index), bindings)) continue;
      const from = lineOffset + index;
      results.push({ name, from, to: from + name.length });
      seen.add(name);
    }
  }
  return results;
}

// ---------------------------------------------------------------------------
// CodeMirror Lint Source
// ---------------------------------------------------------------------------

function applyImportFix(
  view: EditorView,
  identifier: string,
  suggestion: ImportSuggestion,
) {
  const source = view.state.doc.toString();
  const importStatement = buildImportStatement(identifier, suggestion);

  // Find where to insert
  const insertPos = findImportInsertPosition(source);

  let insertText: string;
  if (insertPos === 0) {
    // No existing imports — insert at top with trailing newline
    insertText = importStatement + "\n";
  } else {
    // After existing imports — insert on new line
    insertText = "\n" + importStatement;
  }

  view.dispatch({
    changes: { from: insertPos, to: insertPos, insert: insertText },
  });
}

/**
 * CodeMirror linter extension that detects undefined identifiers
 * with available import suggestions and provides quick-fix actions.
 */
export const importQuickFixLinter = linter(
  (view) => {
    const source = view.state.doc.toString();
    if (!source.trim()) return [];

    const undefinedIdents = findUndefinedIdentifiers(source);
    const diagnostics: Diagnostic[] = [];

    for (const ident of undefinedIdents) {
      const suggestions = IMPORT_MAP[ident.name];
      if (!suggestions || suggestions.length === 0) continue;

      const actions: Action[] = suggestions.map((suggestion) => {
        const importStmt = buildImportStatement(ident.name, suggestion);
        return {
          name: `Add ${importStmt}`,
          apply(view: EditorView) {
            applyImportFix(view, ident.name, suggestion);
          },
        };
      });

      diagnostics.push({
        from: ident.from,
        to: ident.to,
        severity: "info",
        message: `'${ident.name}' is not imported. Did you mean to import it?`,
        actions,
      });
    }

    return diagnostics;
  },
  {
    delay: 800,
  },
);
