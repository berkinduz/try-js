import test from "node:test";
import assert from "node:assert/strict";
import { planPlaygroundReplacement, planSharedReplacement, type SavedWorkspace } from "../src/state/editor-document.ts";
import type { PlaygroundState } from "../src/utils/playground.ts";

const scratch = { mode: "js", language: "javascript", code: "// scratch JS" } as const;
const paused: SavedWorkspace = {
  saved: { id: "named", name: "Named", updatedAt: 1, state: { mode: "js", language: "typescript", code: "// saved TS" } },
  working: { mode: "js", language: "typescript", code: "// pending TS" },
  returnSurface: "javascript",
};

test("a replacement plan protects an edited saved document paused in another surface", () => {
  const incoming = { mode: "js", language: "typescript", code: "// new TS" } as const;
  assert.throws(() => planPlaygroundReplacement(incoming, scratch, paused, false), /Save or close/);

  const clean = { ...paused, working: paused.saved.state };
  assert.deepEqual(planPlaygroundReplacement(incoming, scratch, clean, false), {
    next: incoming,
    releasesWorkspace: true,
    recovery: scratch,
  });
});

test("a share for another surface recovers that scratch draft and keeps the paused document", () => {
  const webScratch: PlaygroundState = { mode: "web", language: "javascript", code: "", html: "<p>Scratch</p>", css: "", webJs: "" };
  const plan = planSharedReplacement({ ...webScratch, html: "<p>Share</p>" }, scratch, paused, (surface) => {
    assert.equal(surface, "web");
    return webScratch;
  });
  assert.deepEqual(plan, { releasesWorkspace: false, recovery: webScratch });
});
