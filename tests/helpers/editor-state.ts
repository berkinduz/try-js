import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { transform } from "sucrase";
import { signal, computed, batch, effect } from "@preact/signals";
import * as constants from "../../src/utils/constants.ts";
import * as sharing from "../../src/utils/share.ts";
import * as playground from "../../src/utils/playground.ts";
import * as library from "../../src/utils/library.ts";
import * as themes from "../../src/data/themes.ts";

/** Run the real state module with only browser APIs and unrelated visual services substituted. */
export function editorState(
  hash = "", pathname = "/", initial: [string, string][] = [], sessionInitial: [string, string][] = [],
  beforeSessionWrite?: (key: string, value: string) => void,
  beforeLocalWrite?: (key: string, value: string) => void,
) {
  const values = new Map(initial);
  const sessions = new Map(sessionInitial);
  const sessionStorage = {
    getItem: (key: string) => sessions.get(key) ?? null,
    setItem(key: string, value: string) { beforeSessionWrite?.(key, value); sessions.set(key, value); },
  };
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem(key: string, value: string) { beforeLocalWrite?.(key, value); values.set(key, value); },
  };
  const location = { hash, pathname, search: "" };
  const listeners = new Map<string, ((event?: unknown) => void)[]>();
  const modules: Record<string, unknown> = {
    "@preact/signals": { signal, computed, batch, effect }, "../utils/constants.ts": constants, "../utils/constants": constants,
    "../sandbox/type-checker": { preloadTypeScript() {} },
    "../data/themes": themes,
    "../utils/share": sharing, "../utils/playground": playground, "../utils/playground.ts": playground, "../utils/library": library,
    "../utils/analytics": { trackEvent() {} },
    "../utils/example-context": { clearGalleryExample() {} },
  };
  const history = { replaceState: updateLocation, pushState: updateLocation };
  function updateLocation(_: unknown, __: string, path: string) {
    const next = new URL(path, `https://tryjs.app${location.pathname}${location.search}${location.hash}`);
    Object.assign(location, { pathname: next.pathname, search: next.search, hash: next.hash });
  }
  const browser = { location, localStorage: storage, sessionStorage, addEventListener(type: string, listener: (event?: unknown) => void) {
    listeners.set(type, [...(listeners.get(type) ?? []), listener]);
  } };
  const context = vm.createContext({
    window: browser, history, localStorage: storage, sessionStorage,
    document: { documentElement: { dataset: {}, style: { setProperty() {} } } },
  });
  function loadModule(path: string) {
    const url = new URL(`../../src/${path}.ts`, import.meta.url);
    const { code } = transform(readFileSync(url, "utf8"), { transforms: ["typescript", "imports"] });
    const exports: Record<string, any> = {};
    const load = vm.runInContext(`(function (exports, require) { ${code}\n})`, context, { filename: url.pathname });
    load(exports, (id: string) => { assert.ok(id in modules, `Unexpected import: ${id}`); return modules[id]; });
    return exports;
  }
  modules["../utils/storage"] = loadModule("utils/storage");
  modules["./interface-theme"] = loadModule("state/interface-theme");
  modules["./settings"] = loadModule("state/settings");
  modules["./editor-document"] = loadModule("state/editor-document");
  modules["./editor-persistence"] = loadModule("state/editor-persistence");
  const editor = loadModule("state/editor");
  const dispatch = (type: string, event?: unknown) => { for (const listener of listeners.get(type) ?? []) listener(event); };
  const navigate = (nextHash: string, nextPath = location.pathname) => {
    const previousHash = location.hash;
    location.hash = nextHash;
    location.pathname = nextPath;
    dispatch("popstate");
    if (previousHash !== nextHash) dispatch("hashchange");
  };
  return { editor, values, sessions, storage, browser, location, navigate, dispatch };
}
