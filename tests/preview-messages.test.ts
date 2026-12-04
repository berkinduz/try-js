import test from "node:test";
import assert from "node:assert/strict";
import { readPreviewMessage } from "../src/sandbox/preview-messages.ts";

const frame = {} as Window;
const otherFrame = {} as Window;
const generation = 7;
const consolePayload = {
  source: "tryjs-react",
  generation,
  type: "console",
  method: "info",
  args: ["Rendered", "42"],
};

function event(data: unknown, source: Window | null = frame, origin = "null") {
  return { data, source, origin };
}

test("only the current opaque preview window and generation can send console output", () => {
  assert.deepEqual(readPreviewMessage(event(consolePayload), frame, "react", generation), {
    type: "console", method: "info", args: ["Rendered", "42"],
  });
  for (const candidate of [
    event(consolePayload, otherFrame),
    event(consolePayload, null),
    event(consolePayload, frame, "https://tryjs.app"),
    event({ ...consolePayload, generation: 6 }),
    event({ ...consolePayload, generation: "7" }),
    event({ ...consolePayload, source: "tryjs-web" }),
  ]) {
    assert.equal(readPreviewMessage(candidate, frame, "react", generation), undefined);
  }
  assert.equal(readPreviewMessage(event({ ...consolePayload, generation: 0 }), frame, "react", 0), undefined);
  assert.equal(readPreviewMessage(event(consolePayload, null), null, "react", generation), undefined);
});

test("malformed envelopes, console methods and arguments are ignored", () => {
  for (const payload of [
    null,
    "console",
    Object.assign([], consolePayload),
    { ...consolePayload, method: "debug" },
    { ...consolePayload, args: "not an array" },
    { ...consolePayload, args: ["one", 2] },
    { ...consolePayload, args: undefined },
    { ...consolePayload, type: "unknown" },
  ]) {
    assert.equal(readPreviewMessage(event(payload), frame, "react", generation), undefined);
  }
  assert.deepEqual(readPreviewMessage(event({ ...consolePayload, method: "log", args: [] }), frame, "react", generation), {
    type: "console", method: "log", args: [],
  });
});

test("both previews report success but only React accepts a runtime retry", () => {
  for (const surface of ["web", "react"] as const) {
    const base = { source: `tryjs-${surface}`, generation };
    assert.deepEqual(readPreviewMessage(event({ ...base, type: "preview-success" }), frame, surface, generation), {
      type: "preview-success",
    });
    assert.deepEqual(
      readPreviewMessage(event({ ...base, type: "preview-retry" }), frame, surface, generation),
      surface === "react" ? { type: "preview-retry" } : undefined,
    );
  }
});
