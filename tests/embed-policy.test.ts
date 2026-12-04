import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { generateEmbedCode } from "../src/utils/share.ts";

interface HeaderEntry {
  key: string;
  value: string;
}

interface HeaderRule {
  source: string;
  headers: HeaderEntry[];
}

function headerValue(rule: HeaderRule, key: string): string | undefined {
  return rule.headers.find((header) => header.key === key)?.value;
}

test("generated embeds use the dedicated route and a constrained sandbox", () => {
    const embed = generateEmbedCode({
      code: "console.log('embedded');",
      language: "javascript",
    });

    assert.match(embed, /src="https:\/\/tryjs\.app\/embed#v=2&amp;code=/);
    assert.match(
      embed,
      /sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-popups allow-popups-to-escape-sandbox"/,
    );
    assert.match(embed, /title="TryJS code playground"/);
    assert.doesNotMatch(embed, /\?embed=1/);
});

test("Vercel keeps regular pages same-origin while allowing the embed route", async () => {
  const config = JSON.parse(
    await readFile(new URL("../vercel.json", import.meta.url), "utf8"),
  ) as { headers: HeaderRule[] };

  const embedPolicy = config.headers.find(
    (rule) => rule.source === "/embed",
  );
  const regularPagePolicy = config.headers.find(
    (rule) => rule.source === "/((?!embed$).*)",
  );
  const permissivePolicies = config.headers.filter(
    (rule) => headerValue(rule, "Content-Security-Policy") === "frame-ancestors *",
  );

  assert.ok(embedPolicy, "the dedicated embed route must have its own policy");
  assert.deepEqual(
    permissivePolicies.map((rule) => rule.source),
    ["/embed"],
    "no wildcard or sibling route may inherit the permissive frame policy",
  );
  assert.equal(
    headerValue(embedPolicy, "Content-Security-Policy"),
    "frame-ancestors *",
  );
  assert.equal(headerValue(embedPolicy, "X-Frame-Options"), undefined);
  assert.equal(headerValue(embedPolicy, "X-Content-Type-Options"), "nosniff");

  assert.ok(regularPagePolicy, "regular pages must retain framing protection");
  assert.equal(
    headerValue(regularPagePolicy, "Content-Security-Policy"),
    "frame-ancestors 'self'",
  );
  assert.equal(
    headerValue(regularPagePolicy, "X-Frame-Options"),
    "SAMEORIGIN",
  );
});

test("the embed verifier checks a 404 sibling and its frame policy", async (t) => {
  const { createServer } = await import("node:http");
  const { once } = await import("node:events");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const { fileURLToPath } = await import("node:url");
  const script = fileURLToPath(new URL("../scripts/verify-embed.mjs", import.meta.url));
  const run = promisify(execFile);

  let siblingStatus = 404;
  let siblingCanBeFramed = false;
  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? "/", "http://localhost").pathname;
    const isEmbed = pathname === "/embed";
    const isSibling = pathname === "/embed/not-an-embed-route";
    response.statusCode = isSibling ? siblingStatus : 200;
    const canBeFramed = isEmbed || (isSibling && siblingCanBeFramed);
    response.setHeader("Content-Security-Policy", canBeFramed ? "frame-ancestors *" : "frame-ancestors 'self'");
    if (!canBeFramed) response.setHeader("X-Frame-Options", "SAMEORIGIN");
    if (isEmbed) response.setHeader("X-Robots-Tag", "noindex, follow");
    response.end(isEmbed ? String.raw`location.pathname.replace(/\/+$/, "")` : "TryJS");
  });
  server.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address === "object");
  const origin = "http://127.0.0.1:" + address.port;

  await assert.doesNotReject(run(process.execPath, [script, origin]));
  siblingCanBeFramed = true;
  await assert.rejects(run(process.execPath, [script, origin]), /must keep X-Frame-Options/);
  siblingStatus = 200;
  await assert.rejects(run(process.execPath, [script, origin]), /returned 200/);
});
