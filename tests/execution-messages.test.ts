import test from "node:test";
import assert from "node:assert/strict";
import { readExecutionMessage } from "../src/sandbox/execution-messages.ts";

const frame = {} as Window;

test("execution messages require the active opaque sandbox window", () => {
  const data = { source: "jspark", type: "ready" };
  assert.deepEqual(readExecutionMessage({ data, source: frame, origin: "null" }, frame), { type: "ready" });
  assert.equal(readExecutionMessage({ data, source: {} as Window, origin: "null" }, frame), undefined);
  assert.equal(readExecutionMessage({ data, source: frame, origin: "https://tryjs.app" }, frame), undefined);
});

test("execution output accepts the console shape and ignores malformed messages", () => {
  const read = (data: unknown) => readExecutionMessage({ data, source: frame, origin: "null" }, frame);
  const args = [{ type: "set", size: 1, items: [{ type: "number", value: 42 }] }];
  assert.deepEqual(read({ source: "jspark", type: "console", method: "log", args }), { type: "console", method: "log", args });
  assert.equal(read({ source: "jspark", type: "console", method: "log", args: [null] }), undefined);
  assert.equal(read({ source: "jspark", type: "console", method: "unknown", args }), undefined);
  assert.equal(read({ source: "jspark", type: "result", value: { type: "array", length: 1, items: [true], value: "[]" } }), undefined);
  assert.equal(read({ source: "jspark", type: "done", executionTime: Infinity }), undefined);
});
