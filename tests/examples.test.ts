import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import { transform } from "sucrase";
import {
  getAllExamples,
  findExample,
  filterExamples,
  relatedExamples,
  exampleSources,
} from "../src/data/examples.ts";
import * as ids from "../src/data/example-ids.ts";
import { parsePlayground } from "../src/utils/playground.ts";
import { encodeToHash, decodeFromHash } from "../src/utils/share.ts";
import { getPageSeo } from "../src/data/seo.ts";
import { transpile } from "../src/sandbox/transpiler.ts";
import {
  REACT_VERSION,
  VUE_VERSION,
  ZOD_VERSION,
} from "../src/utils/runtime-versions.ts";

test("the searchable catalog preserves every old URL and every supported playground round-trips", () => {
  const examples = getAllExamples();
  assert.equal(
    new Set(examples.map((example) => example.slug)).size,
    examples.length,
  );
  assert.deepEqual(
    new Set(examples.map((example) => example.slug)),
    new Set(ids.EXAMPLE_IDS),
  );
  for (const example of examples) {
    assert.equal(getPageSeo(`/snippets/${example.slug}`).status, 200);
    assert.ok(parsePlayground(example.state));
    assert.deepEqual(
      decodeFromHash(encodeToHash(example.state)),
      parsePlayground(example.state),
    );
    assert.ok(
      example.tryThis.length > 20 && example.expectedResult.length > 20,
    );
    assert.ok(example.tags.length >= 2 && example.howItWorks?.length);
    assert.ok(
      exampleSources(example).every((source) => source.code.length > 0),
    );
  }
  for (const slug of ["map-set", "deep-clone", "event-loop", "generics"])
    assert.ok(findExample(slug));
  assert.deepEqual(
    new Set(examples.map((example) => example.technology)),
    new Set(["JavaScript", "TypeScript", "React", "Web"]),
  );
});

test("search combines task and package words with independent technology and goal filters", () => {
  assert.equal(
    filterExamples(" zOd validation ", "TypeScript", "solve")[0]?.slug,
    "zod-validation",
  );
  assert.equal(filterExamples("vue")[0]?.slug, "vue-reactivity");
  assert.equal(filterExamples("useActionState")[0]?.slug, "react-form-actions");
  assert.equal(filterExamples("Vue", "React").length, 0);
  assert.ok(
    filterExamples("", "React", "build").every(
      (example) => example.state.mode === "react",
    ),
  );
  assert.equal(filterExamples("no-such-package-or-task").length, 0);
  assert.equal(filterExamples("").length, getAllExamples().length);
});

test("related examples favor an actual shared task or technology and never include themselves", () => {
  const example = findExample("react-optimistic-ui")!;
  const related = relatedExamples(example);
  assert.equal(related[0].slug, "react-form-actions");
  assert.ok(related.every((item) => item.slug !== example.slug));
  assert.equal(new Set(related.map((item) => item.slug)).size, related.length);
});

test("package versions shown to users match the imports and shared React runtime", () => {
  assert.ok(
    findExample("zod-validation")!.state.code.includes(`zod@${ZOD_VERSION}`),
  );
  const vue = findExample("vue-reactivity")!;
  assert.ok(
    vue.state.mode === "web" && vue.state.webJs.includes(`vue@${VUE_VERSION}`),
  );
  for (const example of getAllExamples().filter(
    (item) => item.state.mode === "react",
  ))
    assert.ok(example.environment.includes(REACT_VERSION));
});

const consoleExampleResults = [
  ["sort-array-of-objects", ["Notebook, Pen, Backpack", "Backpack, Pen, Notebook"]],
  ["remove-duplicates-from-array", ["red, blue, green", "Ignoring case: RED, Blue, green"]],
  ["format-date", ["January 15, 2025"]],
  ["fetch-async-await", ["Loaded: Notebook"]],
  ["deep-compare-objects", ["true", "false"]],
  ["array-flat-flatmap", ["1, 2, 3, 4", "Ada, Lin, Sam"]],
  ["string-to-number", ["42.5", "42", "Invalid number"]],
  ["regex-email-validation", ["true", "false"]],
  ["settimeout-vs-setinterval", ["Timeout fired", "Interval tick 1", "Interval tick 2", "Interval tick 3"]],
  ["promise-any", ["Result: Backup", "Failed attempts: 2"]],
  ["structuredclone-transfer", ["Original theme: light", "Copied theme: dark", "Original bytes: 0", "Moved values: 3, 6, 9"]],
  ["intl-numberformat-currency", ["$1,234.50", "¥1,235"]],
  ["urlsearchparams", ["winter coats", "blue, green", "q=winter+coats&tag=blue&tag=green&page=2"]],
  ["array-from", ["J, S", "1, 2, 3, 4, 5"]],
  ["object-to-query-string", ["q=tea+%26+cake&page=2", "q=tea+%26+cake&tag=iced&tag=hot&page=2"]],
  ["class-vs-prototype", ["Hello, Ada", "Hello, Lin", "true", "true"]],
  ["javascript-getters-setters", ["20 °C", "25 °C", "Temperature must be at or above absolute zero."]],
  ["javascript-symbol", ["Public status: queued", "Internal status: 204", "false"]],
  ["javascript-weakmap", ["First visit: 1", "Ada visited 2 times", "Lin visited 1 time", "Copied object has data: false"]],
  ["javascript-generators", ["0, 1, 2", "First: 0", "Next: 1"]],
  ["typescript-enums-vs-unions", ["Union: shipped", "Enum: shipped", "Enum values: pending, shipped"]],
  ["typescript-satisfies", ["Home: /", "Settings require a sign-in: true"]],
  ["typescript-mapped-types", ["Dark mode: ON", "Compact view: OFF"]],
] as const;

test("new guide pages publish their explanations and runnable examples", () => {
  const visualSlugs = [
    "localstorage",
    "css-grid-layout",
    "css-flexbox-centering",
    "react-useeffect-cleanup",
    "react-usereducer",
    "react-custom-hook",
    "react-controlled-input",
  ];
  for (const slug of [...consoleExampleResults.map(([slug]) => slug), ...visualSlugs]) {
    const example = findExample(slug);
    assert.ok(example, slug);
    assert.ok(example.longDescription && example.whenToUse, slug);
    assert.ok(example.howItWorks?.length && example.commonMistakes?.length && example.faq?.length, slug);
    assert.equal(getPageSeo(`/snippets/${slug}`).canonical, `https://tryjs.app/snippets/${slug}`);
  }
});

for (const [slug, expected] of consoleExampleResults) {
  test(`${slug} prints the documented result`, { timeout: 3000 }, async ({ signal }) => {
    const example = findExample(slug);
    assert.ok(example, slug);
    const result = transpile(example.state.code, example.state.language);
    assert.equal(result.error, null);
    const output: string[] = [];
    const { promise, resolve } = Promise.withResolvers<void>();
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const trackTimer = (schedule: typeof setTimeout) => (callback: () => void, delay: number) => {
      const timer = schedule(callback, delay);
      timers.add(timer);
      return timer;
    };
    const clearTimers = () => {
      for (const timer of timers) clearTimeout(timer);
    };
    signal.addEventListener("abort", clearTimers, { once: true });
    try {
      vm.runInNewContext(result.code, {
        console: { log: (...values: unknown[]) => {
          output.push(values.join(" "));
          if (output.length === expected.length) resolve();
        } },
        clearInterval,
        fetch,
        setInterval: trackTimer(setInterval),
        setTimeout: trackTimer(setTimeout),
        structuredClone,
        URLSearchParams,
      }, { timeout: 1000 });
      await promise;
      assert.deepEqual(output, expected);
    } finally {
      clearTimers();
      signal.removeEventListener("abort", clearTimers);
    }
  });
}

function context(embedded = true, search = "?example=deduplicate-objects") {
  const messages: { data: unknown; origin: string }[] = [];
  const exports: Record<string, any> = {};
  const browser: any = {
    location: {
      pathname: embedded ? "/embed" : "/",
      search,
      origin: "https://tryjs.app",
    },
  };
  browser.parent = embedded
    ? {
        postMessage(data: unknown, origin: string) {
          messages.push({ data, origin });
        },
      }
    : browser;
  vm.runInNewContext(
    transform(
      readFileSync(
        new URL("../src/utils/example-context.ts", import.meta.url),
        "utf8",
      ),
      { transforms: ["typescript", "imports"] },
    ).code,
    {
      exports,
      window: browser,
      URLSearchParams,
      require: () => ids,
    },
  );
  return { api: exports, messages, browser };
}

test("an inline example needs its own user edit before activation and reports no code or user values", () => {
  const { api, messages } = context();
  api.reportExampleActivity("loaded");
  api.reportExampleActivity("activated");
  assert.equal(messages.length, 1);
  api.reportExampleActivity("edited");
  api.reportExampleActivity("edited");
  api.reportExampleActivity("activated");
  api.reportExampleActivity("activated");
  assert.deepEqual(
    messages.map((item) => (item.data as any).action),
    ["loaded", "edited", "activated"],
  );
  for (const message of messages) {
    assert.equal(message.origin, "https://tryjs.app");
    assert.deepEqual(Object.keys(message.data as object).sort(), [
      "action",
      "slug",
      "type",
    ]);
  }
});

test("an unknown example cannot claim an inline context and a gallery replacement clears eligibility", () => {
  assert.equal(
    context(true, "?example=private-code-or-url").api.isExampleEmbed(),
    false,
  );
  const { api } = context(false);
  assert.equal(api.isExampleEmbed(), false);
  api.startGalleryExample("deduplicate-objects");
  api.reportExampleActivity("edited");
  assert.equal(api.hasExampleEdit(), true);
  api.startGalleryExample("react-form-actions");
  assert.equal(api.hasExampleEdit(), false);
  assert.equal(api.reportExampleActivity("activated"), null);
  api.clearGalleryExample();
  assert.equal(api.hasExampleContext(), false);
  assert.equal(api.reportExampleActivity("edited"), null);
  assert.equal(
    api.isExampleActivity(
      {
        type: "tryjs:example",
        slug: "deduplicate-objects",
        action: "activated",
      },
      "react-form-actions",
    ),
    false,
  );
});
