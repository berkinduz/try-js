import test from "node:test";
import assert from "node:assert/strict";
import * as sharing from "../src/utils/share.ts";
import type * as playground from "../src/utils/playground.ts";
import * as constants from "../src/utils/constants.ts";
import * as library from "../src/utils/library.ts";
import { editorState } from "./helpers/editor-state.ts";

function savedEntry(id: string, surface: "javascript" | "typescript" | "react" = "javascript") {
  return { id, name: id, updatedAt: 1, state: surface === "react"
    ? { mode: "react" as const, language: "javascript" as const, code: constants.DEFAULT_REACT_CODE, css: constants.DEFAULT_REACT_CSS }
    : { mode: "js" as const, language: surface, code: "" } };
}

const pendingNamed = { mode: "js", language: "javascript", code: "// unsaved named edits" } as const;
const incomingShare = { mode: "js", language: "javascript", code: "// incoming share" } as const;
const namedState: [string, string][] = [["tryjs:saved-workspace:v1", JSON.stringify({
  saved: savedEntry("protected-named"), working: pendingNamed, returnSurface: "javascript",
})]];

test("missing scratch drafts open a starter and persist it without replacing empty drafts", () => {
  const state = editorState();
  assert.match(state.editor.code.value, /const number = 2;/);
  state.editor.setLanguage("typescript");
  assert.match(state.editor.code.value, /const number: number = 2;/);
  assert.match(state.values.get("jspark:code:javascript") ?? "", /const number = 2;/);

  state.editor.setCode("");
  state.dispatch("pagehide");
  const reopened = editorState("", "/typescript", [...state.values], [...state.sessions]);
  assert.equal(reopened.editor.code.value, "");
});

test("opening a share does not save an untouched starter as recovery", () => {
  const state = editorState();
  const olderDraft = JSON.stringify({ mode: "js", language: "javascript", code: "const earlier = 5;" });
  state.values.set(state.editor.PREVIOUS_PLAYGROUND_KEY, olderDraft);
  state.navigate(sharing.encodeToHash(incomingShare));
  assert.equal(state.editor.code.value, incomingShare.code);
  assert.equal(state.values.get(state.editor.PREVIOUS_PLAYGROUND_KEY), olderDraft);
});

function blockRecovery(key: string) {
  if (key === "jspark:previous-playground:v1") throw new Error("Recovery quota exceeded");
}

test("a same-tab share cannot release named edits when their recovery write fails", () => {
  const state = editorState("", "/", [], namedState, undefined, blockRecovery);
  state.navigate(sharing.encodeToHash(incomingShare));

  assert.equal(state.editor.code.value, pendingNamed.code);
  assert.equal(state.editor.openedSavedPlayground.value?.id, "protected-named");
  assert.equal(state.editor.draftStorageUnavailable.value, true);
  assert.equal(state.editor.playgroundVersion.value, 0);
  const reloaded = editorState("", "/", [...state.values], [...state.sessions]);
  assert.equal(reloaded.editor.code.value, pendingNamed.code);
});

test("a startup share cannot release named edits when their recovery write fails", () => {
  const state = editorState(sharing.encodeToHash(incomingShare), "/", [], namedState, undefined, blockRecovery);
  assert.equal(state.editor.code.value, pendingNamed.code);
  assert.equal(state.editor.openedSavedPlayground.value?.id, "protected-named");
  assert.equal(state.editor.draftStorageUnavailable.value, true);
  assert.equal(editorState("", "/", [...state.values], [...state.sessions]).editor.code.value, pendingNamed.code);
});

test("identical shared code still protects unsaved named edits before releasing their identity", () => {
  const hash = sharing.encodeToHash(pendingNamed);
  for (const initial of [true, false]) {
    const state = editorState(initial ? hash : "", "/", [], namedState, undefined, (key) => {
      blockRecovery(key);
      if (key === "jspark:code:javascript") throw new Error("Scratch quota exceeded");
    });
    if (!initial) state.navigate(hash);

    const reloaded = editorState("", "/", [...state.values], [...state.sessions]);
    assert.equal(reloaded.editor.code.value, pendingNamed.code);
    assert.equal(reloaded.editor.openedSavedPlayground.value?.id, "protected-named");
  }
});

test("startup and same-tab shares protect scratch drafts when recovery storage is full", () => {
  for (const initial of [true, false]) {
    const hash = sharing.encodeToHash(incomingShare);
    const scratch = "// existing scratch";
    const state = editorState(initial ? hash : "", "/", [["jspark:code:javascript", scratch]], [], undefined, blockRecovery);
    if (!initial) state.navigate(hash);

    assert.equal(state.editor.code.value, scratch);
    assert.equal(state.editor.draftStorageUnavailable.value, true);
    assert.equal(state.values.get("jspark:code:javascript"), scratch);
  }
});

test("a shared replacement keeps the named workspace when its durable clear fails", () => {
  for (const initial of [true, false]) {
    const hash = sharing.encodeToHash(incomingShare);
    let blocked = true;
    const state = editorState(initial ? hash : "", "/", [], namedState, (_key, value) => {
      if (blocked && value === "null") throw new Error("Workspace clear failed");
    });
    if (!initial) state.navigate(hash);

    assert.equal(state.editor.code.value, pendingNamed.code);
    assert.equal(state.editor.draftStorageUnavailable.value, true);
    assert.equal(state.editor.openedSavedPlayground.value?.id, "protected-named");
    blocked = false;
    assert.equal(state.editor.saveDraft(), true);
    assert.equal(editorState("", "/", [...state.values], [...state.sessions]).editor.code.value, pendingNamed.code);

    state.navigate(hash);
    assert.equal(state.editor.code.value, incomingShare.code);
    assert.equal(state.editor.openedSavedPlayground.value, null);
    assert.equal(state.editor.playgroundVersion.value, 1);
    assert.equal(state.sessions.get("tryjs:saved-workspace:v1"), "null");
  }
});

test("applying a replacement cannot release named edits after recovery fails to persist", () => {
  const state = editorState("", "/", [], namedState, undefined, blockRecovery);
  assert.throws(() => state.editor.applyPlayground(incomingShare), /Autosave is unavailable/);
  assert.equal(state.editor.code.value, pendingNamed.code);
  assert.equal(state.editor.openedSavedPlayground.value?.id, "protected-named");
  assert.equal(state.editor.draftStorageUnavailable.value, true);
});

test("switching language after opening a shared link preserves edits and the other language draft", () => {
  const hash = sharing.encodeToHash({ code: 'console.log("shared")', language: "javascript" });
  const { editor, values } = editorState(hash, "/", [["jspark:code:typescript", "const saved: number = 123;"]]);
  editor.setCode('console.log("edited")');
  editor.setLanguage("typescript");
  assert.equal(editor.code.value, "const saved: number = 123;");
  editor.setLanguage("javascript");
  assert.equal(editor.code.value, 'console.log("edited")');
  assert.equal(values.get("jspark:code:javascript"), 'console.log("edited")');
});

test("explicit routes override the last surface and reopen a legacy named TypeScript document", () => {
  const previous: [string, string][] = [["jspark:mode", "react"], ["jspark:language", "typescript"]];
  assert.equal(editorState("", "/", previous).editor.currentSurface.value, "javascript");
  assert.equal(editorState("", "/typescript").editor.currentSurface.value, "typescript");
  assert.equal(editorState("", "/react").editor.mode.value, "react");

  const typed = "const legacy: number = 42;";
  const named = savedEntry("old-typescript", "typescript");
  const migrated = editorState("", "/", previous, [["tryjs:saved-workspace:v1", JSON.stringify({
    saved: named, working: { ...named.state, code: typed }, returnSurface: "typescript",
  })]]);
  assert.equal(migrated.editor.activeSavedPlayground.value.id, named.id);
  assert.equal(migrated.editor.code.value, typed);
  assert.equal(migrated.location.pathname, "/typescript");
});

test("same-tab shared hashes start a new document and preserve the draft they replace", () => {
  const { editor, location, navigate, values, dispatch } = editorState();
  editor.setCode("// unsaved scratch");
  const shared = { mode: "js", language: "javascript", code: "// shared source" } as const;
  location.hash = sharing.encodeToHash(shared);
  dispatch("hashchange");
  assert.equal(location.hash, "");
  assert.equal(editor.code.value, shared.code);
  assert.equal(editor.playgroundVersion.value, 1);
  assert.equal(JSON.parse(values.get(editor.PREVIOUS_PLAYGROUND_KEY)!).code, "// unsaved scratch");

  const web = { mode: "web", language: "javascript", code: "", html: "<h1>Shared title</h1>", css: "", webJs: "" } as const;
  navigate(sharing.encodeToHash(web));
  assert.equal(location.pathname, "/web");
  assert.equal(location.hash, "");
  assert.equal(editor.playgroundVersion.value, 2);
  assert.equal(editor.webHtml.value, web.html);
});

test("a same-tab share preserves the query and starts once across both history events", () => {
  const { editor, location, navigate } = editorState();
  location.search = "?source=example";
  navigate(sharing.encodeToHash({ mode: "web", language: "javascript", code: "", html: "<p>shared</p>", css: "", webJs: "" }));
  assert.equal(location.pathname, "/web");
  assert.equal(location.search, "?source=example");
  assert.equal(location.hash, "");
  assert.equal(editor.playgroundVersion.value, 1);
});

test("a same-tab share does not inherit a paused named workspace's identity", () => {
  const { editor, sessions, values, navigate } = editorState();
  editor.openNamedPlayground(savedEntry("named"));
  editor.setCode("// named changes");
  editor.setLanguage("typescript");
  editor.setCode("const scratch: number = 1;");
  navigate(sharing.encodeToHash({ language: "javascript", code: "// shared" }));
  assert.equal(editor.openedSavedPlayground.value, null);
  assert.equal(editor.code.value, "// shared");
  assert.equal(sessions.get("tryjs:saved-workspace:v1"), "null");
  assert.equal(JSON.parse(values.get(editor.PREVIOUS_PLAYGROUND_KEY)!).code, "// named changes");
  assert.equal(values.get("jspark:code:typescript"), "const scratch: number = 1;");
});

test("React shared links restore component and CSS, and embeds never save over local drafts", () => {
  const hash = sharing.encodeToHash({ mode: "react", code: "export default () => <h1>Hi</h1>", css: "h1{color:red}", language: "javascript" });
  const { editor, location } = editorState(hash);
  assert.equal(editor.mode.value, "react");
  assert.equal(editor.reactCss.value, "h1{color:red}");
  assert.equal(location.pathname, "/react");
  const embedded = editorState(hash, "/embed", [["jspark:react:code", "private draft"]]);
  embedded.editor.saveDraft();
  assert.equal(embedded.values.get("jspark:react:code"), "private draft");
});

test("opening another playground flushes fresh edits and offers the previous draft for recovery", () => {
  const { editor, values, location } = editorState();
  editor.setCode("const fresh = 42;");
  editor.applyPlayground({ mode: "web", language: "javascript", code: "", html: "<h1>Web</h1>", css: "", webJs: "" });
  assert.equal(values.get("jspark:code:javascript"), "const fresh = 42;");
  assert.equal(JSON.parse(values.get(editor.PREVIOUS_PLAYGROUND_KEY)!).code, "const fresh = 42;");
  assert.equal(editor.webHtml.value, "<h1>Web</h1>");
  assert.equal(location.pathname, "/web");
});

test("reopening identical code does not overwrite an earlier recovery draft due to key order", () => {
  const recovery = JSON.stringify({ mode: "js", code: "const original = 1;", language: "javascript" });
  const { editor, values } = editorState("", "/", [["jspark:previous-playground:v1", recovery]]);
  editor.setCode("const same = 42;");
  editor.applyPlayground({ mode: "js", code: "const same = 42;", language: "javascript" });
  assert.equal(values.get(editor.PREVIOUS_PLAYGROUND_KEY), recovery);
});

test("opening a saved playground cannot discard a current draft larger than the recovery limit", () => {
  const { editor } = editorState();
  const large = "x".repeat(500_001);
  editor.setCode(large);
  assert.throws(() => editor.applyPlayground({ mode: "js", code: "const next = 42;", language: "javascript" }), /Copy its code/);
  assert.equal(editor.code.value, large);
});

test("a pre-existing large draft remains recoverable after opening an external shared link", () => {
  const large = "x".repeat(500_001);
  const hash = sharing.encodeToHash({ mode: "js", code: "const shared = 42;", language: "javascript" });
  const { editor } = editorState(hash, "/", [["jspark:code:javascript", large]]);
  editor.restorePreviousDraft();
  assert.equal(editor.code.value, large);
});

test("an embedded share keeps its URL so reload and history can reopen the example", () => {
  const hash = sharing.encodeToHash({ mode: "react", code: "export default () => <h1>Hi</h1>", css: "", language: "javascript" });
  const { editor, location } = editorState(hash, "/embed");
  assert.equal(location.hash, hash);
  assert.equal(location.pathname, "/embed");
  assert.equal(editor.mode.value, "react");
});

test("resetting an embedded editor keeps its shared URL and cannot change local recovery", () => {
  const hash = sharing.encodeToHash({ code: "const shared = 1;", language: "javascript" });
  const previous = JSON.stringify({ mode: "js", language: "javascript", code: "const privateDraft = 2;" });
  const { editor, location, values, sessions } = editorState(hash, "/embed", [["jspark:previous-playground:v1", previous]]);
  editor.startNewPlayground();

  assert.equal(editor.code.value, constants.DEFAULT_JS_CODE);
  assert.equal(location.pathname, "/embed");
  assert.equal(location.hash, hash);
  assert.deepEqual([...values], [["jspark:previous-playground:v1", previous]]);
  assert.equal(sessions.size, 0);
});

test("same-document embed navigation loads every mode and supports back and forward without changing local drafts", () => {
  const states: playground.PlaygroundState[] = [
    { mode: "js", language: "typescript", code: "const first: number = 1;" },
    { mode: "react", language: "javascript", code: "export default () => <h1>Next</h1>", css: "h1{color:green}" },
    { mode: "web", language: "javascript", code: "", html: "<h1>Web</h1>", css: "", webJs: "" },
    { mode: "js", language: "javascript", code: "" },
  ];
  const initial: [string, string][] = [
    ["jspark:code:javascript", "private JS"], ["jspark:code:typescript", "private TS"],
    ["jspark:language", "typescript"], ["jspark:mode", "react"],
    ["jspark:web:html", "private HTML"], ["jspark:web:css", "private CSS"], ["jspark:web:js", "private web JS"],
    ["jspark:react:code", "private React"], ["jspark:react:css", "private React CSS"],
    ["jspark:previous-playground:v1", "private recovery"],
  ];
  const { editor, location, values, navigate, dispatch } = editorState(sharing.encodeToHash(states[0]), "/embed/", initial);
  location.search = "?example=1";
  let revision = editor.playgroundVersion.value;
  for (const state of [...states.slice(1), states[2], states[3], states[0]]) {
    const hash = sharing.encodeToHash(state);
    navigate(hash);
    assert.deepEqual(JSON.parse(JSON.stringify(editor.capturePlayground())), state);
    assert.equal(editor.playgroundVersion.value, ++revision, "one fresh editor/sandbox lifetime per navigation");
    assert.equal(location.pathname, "/embed/");
    assert.equal(location.hash, hash);
    assert.equal(location.search, "?example=1");
    editor.saveDraft();
    dispatch("pagehide");
  }
  assert.deepEqual([...values], initial);
});

test("same-mode embed navigation starts a new lifetime even when the code is identical", () => {
  const state = { mode: "react" as const, language: "javascript" as const, code: "export default () => null;", css: "" };
  const { editor, navigate } = editorState(sharing.encodeToHash(state), "/embed");
  navigate(sharing.encodeToHash({ ...state, css: "body{color:red}" }));
  assert.equal(editor.reactCode.value, state.code);
  assert.equal(editor.reactCss.value, "body{color:red}");
  assert.equal(editor.playgroundVersion.value, 1);
});

test("invalid or empty embed hashes preserve edits, mode and the current sandbox lifetime", () => {
  const state = { mode: "react" as const, language: "javascript" as const, code: "export default () => null;", css: "" };
  const { editor, navigate } = editorState(sharing.encodeToHash(state), "/embed");
  editor.setReactCode("export default () => <h1>Fresh edit</h1>");
  for (const hash of ["#v=999&code=x", "#code=%invalid", "#about", ""]) {
    navigate(hash);
    assert.equal(editor.mode.value, "react");
    assert.equal(editor.reactCode.value, "export default () => <h1>Fresh edit</h1>");
    assert.equal(editor.playgroundVersion.value, 0);
  }
});

test("regular page history still saves fresh drafts and follows the destination mode", () => {
  const { editor, values, navigate, dispatch } = editorState();
  editor.setCode("const fresh = 42;");
  navigate("", "/react");
  assert.equal(values.get("jspark:code:javascript"), "const fresh = 42;");
  assert.equal(editor.mode.value, "react");
  editor.setReactCode("export default () => <h1>Saved</h1>");
  dispatch("pagehide");
  assert.equal(values.get("jspark:react:code"), "export default () => <h1>Saved</h1>");
  navigate("", "/web");
  assert.equal(editor.mode.value, "web");
  navigate("", "/");
  assert.equal(editor.mode.value, "js");
  assert.equal(editor.code.value, "const fresh = 42;");
});

test("New resets only the current surface, preserves named saves and offers recovery", () => {
  const { editor, values } = editorState("", "/", [
    ["tryjs:playgrounds:v1", "saved library"], ["jspark:code:typescript", "const typed: number = 8;"],
    ["jspark:web:html", "<h1>Other draft</h1>"],
  ]);
  editor.setCode("console.log('fresh edit')");
  editor.setActiveSavedPlayground(savedEntry("named"));
  editor.startNewPlayground();
  assert.equal(editor.code.value, constants.DEFAULT_JS_CODE);
  assert.equal(editor.activeSavedPlayground.value, null);
  assert.equal(values.get("tryjs:playgrounds:v1"), "saved library");
  assert.equal(values.get("jspark:code:typescript"), "const typed: number = 8;");
  assert.equal(values.get("jspark:web:html"), "<h1>Other draft</h1>");
  editor.restorePreviousDraft();
  assert.equal(editor.code.value, "console.log('fresh edit')");
});

test("New uses TypeScript, Web and React defaults in their respective surfaces", () => {
  const { editor } = editorState();
  editor.setLanguage("typescript"); editor.setCode("const typed: number = 1;");
  editor.startNewPlayground(); assert.equal(editor.code.value, constants.DEFAULT_TS_CODE);
  editor.setMode("web"); editor.webHtml.value = "<h1>Changed</h1>";
  editor.startNewPlayground();
  assert.equal(editor.webHtml.value, constants.DEFAULT_WEB_HTML);
  assert.equal(editor.webCss.value, constants.DEFAULT_WEB_CSS);
  assert.equal(editor.webJs.value, constants.DEFAULT_WEB_JS);
  editor.setMode("react"); editor.setReactCode("export default () => null"); editor.setReactCss("body{color:red}");
  editor.startNewPlayground();
  assert.equal(editor.reactCode.value, constants.DEFAULT_REACT_CODE);
  assert.equal(editor.reactCss.value, constants.DEFAULT_REACT_CSS);
});

test("a saved editor survives reload and language switches without replacing normal drafts", () => {
  const state = editorState();
  state.editor.setCode("// saved work");
  state.editor.setActiveSavedPlayground(savedEntry("javascript-save"));
  state.editor.setLanguage("typescript");
  assert.equal(state.editor.activeSavedPlayground.value, null);
  state.editor.setCode("const scratch: number = 2;");
  state.editor.setMode("react");
  const reloaded = editorState("", "/react", [...state.values], [...state.sessions]);
  assert.equal(reloaded.editor.activeSavedPlayground.value, null);
  reloaded.editor.setMode("js"); reloaded.editor.setLanguage("javascript");
  assert.equal(reloaded.editor.activeSavedPlayground.value.id, "javascript-save");
  assert.equal(reloaded.editor.code.value, "// saved work");
  assert.equal(reloaded.values.has("jspark:code:javascript"), false);
  assert.equal(reloaded.values.get("jspark:code:typescript"), "const scratch: number = 2;");
  reloaded.editor.applyPlayground({ mode: "js", language: "javascript", code: "// snippet" });
  assert.equal(reloaded.editor.activeSavedPlayground.value, null);
  const shared = editorState(sharing.encodeToHash({ code: "// shared", language: "javascript" }), "/", [...state.values], [...state.sessions]);
  assert.equal(shared.editor.activeSavedPlayground.value, null);
  assert.equal(JSON.parse(shared.values.get(shared.editor.PREVIOUS_PLAYGROUND_KEY)!).code, "// saved work");
  const embedded = editorState("", "/embed", [...state.values], [...state.sessions]);
  embedded.editor.setActiveSavedPlayground(savedEntry("embed"));
  embedded.editor.startNewPlayground();
  assert.deepEqual([...embedded.sessions], [...state.sessions]);
});

test("New refuses to discard a draft beyond the recovery limit", () => {
  const { editor } = editorState();
  editor.setCode("x".repeat(500_001));
  editor.setActiveSavedPlayground(savedEntry("large"));
  assert.throws(() => editor.startNewPlayground(), /Copy its code/);
  assert.equal(editor.code.value.length, 500_001);
  assert.equal(editor.activeSavedPlayground.value.id, "large");
});

test("upgrading old saved metadata retains the edited code and cannot revive after closing", () => {
  const entry = savedEntry("old");
  const state = editorState("", "/", [
    [library.LIBRARY_KEY, library.exportBackup([entry])], ["jspark:code:javascript", "// pending edit"],
  ], [["tryjs:active-playgrounds:v1", JSON.stringify({ javascript: { id: entry.id, updatedAt: 1 } })]]);
  assert.equal(state.editor.activeSavedPlayground.value.id, entry.id);
  assert.equal(state.editor.code.value, "// pending edit");
  state.editor.closeNamedPlayground();
  const reloaded = editorState("", "/", [...state.values], [...state.sessions]);
  assert.equal(reloaded.editor.activeSavedPlayground.value, null);
  assert.equal(reloaded.editor.code.value, "// pending edit");
});

test("an immediate reload after legacy migration retains the saved identity and edits", () => {
  const entry = savedEntry("legacy-reload");
  const state = editorState("", "/", [
    [library.LIBRARY_KEY, library.exportBackup([entry])], ["jspark:code:javascript", "// legacy working code"],
  ], [["tryjs:active-playgrounds:v1", JSON.stringify({ javascript: { id: entry.id, updatedAt: 1 } })]]);
  assert.equal(state.editor.activeSavedPlayground.value.id, entry.id);

  const reloaded = editorState("", "/", [...state.values], [...state.sessions]);
  assert.equal(reloaded.editor.activeSavedPlayground.value?.id, entry.id);
  assert.equal(reloaded.editor.code.value, "// legacy working code");
});

test("a share replacing a legacy editor cannot revive its named identity on reload", () => {
  const entry = savedEntry("legacy-share");
  const hash = sharing.encodeToHash({ code: "// incoming link", language: "javascript" });
  const state = editorState(hash, "/", [
    [library.LIBRARY_KEY, library.exportBackup([entry])], ["jspark:code:javascript", "// legacy working code"],
  ], [["tryjs:active-playgrounds:v1", JSON.stringify({ javascript: { id: entry.id, updatedAt: 1 } })]]);
  assert.equal(state.editor.activeSavedPlayground.value, null);
  assert.equal(state.editor.previousPlayground.value.code, "// legacy working code");
  state.editor.saveDraft();

  const reloaded = editorState("", "/", [...state.values], [...state.sessions]);
  assert.equal(reloaded.editor.activeSavedPlayground.value, null);
  assert.equal(reloaded.editor.code.value, "// incoming link");
});

test("a blocked legacy migration keeps the old record until the new snapshot can be saved", () => {
  const entry = savedEntry("legacy-blocked");
  let blocked = true;
  const state = editorState("", "/", [
    [library.LIBRARY_KEY, library.exportBackup([entry])], ["jspark:code:javascript", "// legacy working code"],
  ], [["tryjs:active-playgrounds:v1", JSON.stringify({ javascript: { id: entry.id, updatedAt: 1 } })]], (key) => {
    if (blocked && key === "tryjs:saved-workspace:v1") throw new Error("Workspace write blocked");
  });
  assert.equal(state.editor.activeSavedPlayground.value.id, entry.id);
  assert.equal(state.editor.draftStorageUnavailable.value, true);
  assert.equal(JSON.parse(state.sessions.get("tryjs:active-playgrounds:v1")!).javascript.id, entry.id);
  assert.equal(state.sessions.has("tryjs:saved-workspace:v1"), false);

  blocked = false;
  assert.equal(state.editor.saveDraft(), true);
  assert.equal(state.editor.draftStorageUnavailable.value, false);
  assert.equal(state.sessions.get("tryjs:active-playgrounds:v1"), "{}");
  const reloaded = editorState("", "/", [...state.values], [...state.sessions]);
  assert.equal(reloaded.editor.activeSavedPlayground.value.id, entry.id);
  assert.equal(reloaded.editor.code.value, "// legacy working code");
});

test("when session writes are blocked, autosave retains the named draft and a share can be retried", () => {
  const entry = savedEntry("blocked-clear");
  const hash = sharing.encodeToHash({ code: "// incoming link", language: "javascript" });
  let blocked = true;
  const state = editorState(hash, "/", [], [["tryjs:saved-workspace:v1", JSON.stringify({
    saved: entry, working: { mode: "js", language: "javascript", code: "// edited named copy" }, returnSurface: "javascript",
  })]], () => { if (blocked) throw new Error("Session write blocked"); });
  assert.equal(state.editor.activeSavedPlayground.value?.id, "blocked-clear");
  assert.equal(state.editor.code.value, "// edited named copy");
  assert.equal(state.editor.saveDraft(), false);
  assert.equal(state.editor.previousPlayground.value.code, "// edited named copy");

  blocked = false;
  assert.equal(state.editor.saveDraft(), true);
  state.navigate(hash);
  assert.equal(state.editor.activeSavedPlayground.value, null);
  assert.equal(state.sessions.get("tryjs:saved-workspace:v1"), "null");
  assert.equal(state.values.get("jspark:code:javascript"), "// incoming link");
});

test("blocked scratch writes retain both languages and retry when storage recovers", () => {
  const { editor, storage, values } = editorState();
  const write = storage.setItem;
  storage.setItem = () => { throw new Error("Storage is blocked"); };
  editor.setCode("// temporary JavaScript");
  editor.setLanguage("typescript");
  assert.equal(editor.draftStorageUnavailable.value, true);
  editor.setCode("const typed: number = 1;");
  editor.setLanguage("javascript");
  assert.equal(editor.code.value, "// temporary JavaScript");
  editor.setLanguage("typescript");
  assert.equal(editor.code.value, "const typed: number = 1;");

  storage.setItem = write;
  assert.equal(editor.saveDraft(), true);
  assert.equal(editor.draftStorageUnavailable.value, false);
  assert.equal(values.get("jspark:code:typescript"), "const typed: number = 1;");
});
