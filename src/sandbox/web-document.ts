import type { UiTheme } from "../data/themes.ts";
import { locateSyntaxError } from "./execution-source.ts";
import { hasImports, rewriteImportsWithMapping } from "./module-imports.ts";
import { beforeRewrites, namedScriptPosition, positionAt, previewSchemeMeta, type PreviewDocument } from "./preview-document.ts";
import { sourceOffset, type SourcePosition } from "./source-location.ts";

export function buildWebDocument(html: string, css: string, code: string, generation: number, consoleBootstrap: string): string {
  return prepareWebPreview(html, css, code, generation, consoleBootstrap).html;
}

export function prepareWebPreview(html: string, css: string, code: string, generation: number, consoleBootstrap: string, scheme: UiTheme = "light"): PreviewDocument {
  const bootstrap = consoleBootstrap.replace(/__TRYJS_GENERATION__/g, String(generation)).replace(/<\/script/gi, "<\\/script");
  const isModule = hasImports(code);
  const rewritten = isModule ? rewriteImportsWithMapping(code) : { code, changes: [] };
  const escaping: { from: number; to: number; replacement: string }[] = [];
  const js = rewritten.code.replace(/<\/script/gi, (match, offset: number) => {
    // Only the inserted backslash lacks an original column.
    escaping.push({ from: offset + 1, to: offset + 1, replacement: "\\" });
    return `<\\${match.slice(1)}`;
  });
  const safeCss = css.replace(/<\/style/gi, "<\\/style");
  const prefix = `<!doctype html><html><head><meta charset="utf-8">${previewSchemeMeta(scheme)}<meta name="viewport" content="width=device-width, initial-scale=1"><style>${safeCss}</style><script>${bootstrap}</script></head><body>${html}<script${isModule ? ' type="module"' : ""}>`;
  const normalizedPrefix = prefix.replace(/\r\n?/g, "\n");
  const start = positionAt(normalizedPrefix, normalizedPrefix.length);
  const filename = `tryjs-web-${generation}.js`;
  const map = (position: SourcePosition) => {
    const offset = sourceOffset(js, position);
    const unescaped = offset === null ? undefined : beforeRewrites(offset, escaping);
    const original = unescaped === undefined ? undefined : beforeRewrites(unescaped, rewritten.changes);
    return original === undefined ? undefined : positionAt(code, original);
  };
  return {
    html: `${prefix}${js}\n//# sourceURL=${filename}\n</script></body></html>`,
    locate(error, category) {
      const fromNamedScript = namedScriptPosition(error, filename, map);
      if (fromNamedScript) return fromNamedScript;
      if (error.filename === "about:srcdoc" && error.lineno && error.colno) {
        const line = error.lineno - start.line + 1;
        const column = error.colno - (line === 1 ? start.column - 1 : 0);
        const fromDocument = map({ line, column });
        if (fromDocument) return fromDocument;
      }
      if (category === "syntax") return locateSyntaxError(code);
    },
  };
}
