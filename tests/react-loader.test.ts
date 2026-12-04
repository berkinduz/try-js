import test from "node:test";
import assert from "node:assert/strict";
import { moduleSpecifiers, rewriteImports } from "../src/sandbox/module-imports.ts";
import { createReactDependencyResolver, resolveReactImports } from "../src/sandbox/react-loader.ts";

async function preparedImports(metadata: unknown, offline = false) {
  let calls = 0;
  const resolve = createReactDependencyResolver(async () => {
    calls++;
    if (offline) throw new Error("offline");
    return Response.json(metadata);
  });
  const source = rewriteImports('import { a } from "example@1.0.0"; import { b } from "example@1.0.0/sub";', true);
  const result = await resolveReactImports(source, resolve);
  assert.equal(calls, 1, "package metadata is shared across subpath imports");
  return moduleSpecifiers(result).map((specifier) => new URL(specifier.value));
}

test("independent packages use cached ordinary builds and keep distinct subpaths", async () => {
  const imports = await preparedImports({});
  assert.deepEqual(imports.map((url) => url.pathname), ["/example@1.0.0", "/example@1.0.0/sub"]);
  assert.ok(imports.every((url) => !url.searchParams.has("external")));
});

test("React-only peers share React without requesting an unnecessary ReactDOM build", async () => {
  const imports = await preparedImports({ peerDependencies: { react: ">=18" } });
  assert.ok(imports.every((url) => url.searchParams.get("external") === "react"));
});

test("transitive dependencies or unavailable metadata keep both framework packages external", async () => {
  for (const imports of [
    await preparedImports({ dependencies: { "some-component": "1.0.0" } }),
    await preparedImports({}, true),
  ]) assert.ok(imports.every((url) => url.searchParams.get("external") === "react,react-dom"));
});

test("pinned metadata coalesces pending work, distinguishes versions, and expires", async () => {
  let calls = 0;
  let now = 0;
  const resolve = createReactDependencyResolver(async () => { calls++; return Response.json({}); }, () => now);
  const one = "https://cdn.jsdelivr.net/npm/example@1.0.0/package.json";
  const two = "https://cdn.jsdelivr.net/npm/example@2.0.0/package.json";

  assert.deepEqual(await Promise.all([resolve(one, "1.0.0"), resolve(one, "1.0.0")]), ["none", "none"]);
  assert.equal(calls, 1);
  now += 60_000;
  assert.equal(resolve(one, "1.0.0"), "none");
  await resolve(two, "2.0.0");
  assert.equal(calls, 2);
  now += 10 * 60_000;
  await resolve(one, "1.0.0");
  assert.equal(calls, 3);
});

test("tags and failed metadata lookups are retried instead of being stored", async () => {
  let calls = 0;
  const resolve = createReactDependencyResolver(async () => {
    calls++;
    if (calls === 1) return new Response("Unavailable", { status: 503 });
    if (calls === 2) return Response.json({ dependencies: [] });
    return Response.json({});
  });
  const pinned = "https://cdn.jsdelivr.net/npm/example@1.0.0/package.json";
  const latest = "https://cdn.jsdelivr.net/npm/example@latest/package.json";

  assert.equal(await resolve(pinned, "1.0.0"), "all");
  assert.equal(await resolve(pinned, "1.0.0"), "all");
  assert.equal(await resolve(pinned, "1.0.0"), "none");
  assert.equal(resolve(pinned, "1.0.0"), "none");
  await resolve(latest, "latest");
  await resolve(latest, "latest");
  assert.equal(calls, 5);
});

test("the pinned cache evicts older entries when it reaches capacity", async () => {
  let calls = 0;
  const resolve = createReactDependencyResolver(async () => { calls++; return Response.json({}); });
  for (let index = 0; index < 65; index++) {
    await resolve(`https://cdn.jsdelivr.net/npm/example-${index}@1.0.0/package.json`, "1.0.0");
  }
  assert.equal(resolve("https://cdn.jsdelivr.net/npm/example-64@1.0.0/package.json", "1.0.0"), "none");
  await resolve("https://cdn.jsdelivr.net/npm/example-0@1.0.0/package.json", "1.0.0");
  assert.equal(calls, 66);
});
