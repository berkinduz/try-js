# Quality checks

CI installs the locked tree with `npm ci --strict-allow-scripts`. The pinned esbuild and fsevents versions use their lockfile-selected platform binaries. Review the exact script entries and verify clean builds on macOS and Linux when updating these packages.

## Static analysis reports

Use Node 24 and `npm ci` from the repository root. These versions match the audit baseline. Save the JSON with the commit ID when comparing findings across runs.

```sh
audit_dir=$(mktemp -d)
git rev-parse HEAD > "$audit_dir/commit.txt"
npx --yes fallow@3.53.0 list --entry-points --no-cache --quiet --format json > "$audit_dir/fallow-entries.json"
npx --yes fallow@3.53.0 dead-code --no-cache --quiet --format json > "$audit_dir/fallow-dead-code.json"
npx --yes fallow@3.53.0 health --hotspots --targets --report-only --no-cache --quiet --format json > "$audit_dir/fallow-health.json"
npx --yes fallow@3.53.0 dupes --no-cache --quiet --format json > "$audit_dir/fallow-dupes.json"
npx --yes knip@6.51.1 --reporter json --no-progress --no-exit-code > "$audit_dir/knip.json"
npx --yes knip@6.51.1 --production --reporter json --no-progress --no-exit-code > "$audit_dir/knip-production.json"
printf '%s\n' "$audit_dir"
```

Run the commands individually when using a shell that stops on the first nonzero exit. Fallow dead-code can exit `1` after writing a valid report with findings. Review the reported paths and diagnostics before making removals. The entry lists cover the Vite HTML entry, Vite config, worker URL, programmatic SSR build, scripts, and tests. `scripts/render-pages.tsx` and both `PlaygroundLoading` assets belong to the SSR output and should stay out of the unused-file reports.

To rerun the runtime cycle check, use the same `audit_dir`. Install Dependency Cruiser alongside the locked TypeScript version so it can parse the TypeScript sources. `tsPreCompilationDeps: false` excludes type-only edges from this graph.

```sh
cat > "$audit_dir/depcruise-runtime.cjs" <<'EOF'
module.exports = {
  forbidden: [
    { name: "no-runtime-cycles", severity: "warn", from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: false,
  },
};
EOF
ts_version=$(node -p 'require("typescript/package.json").version')
npm install --prefix "$audit_dir/tools" --no-save --package-lock=false \
  dependency-cruiser@18.9.0 "typescript@$ts_version"
"$audit_dir/tools/node_modules/.bin/depcruise" --config "$audit_dir/depcruise-runtime.cjs" \
  --output-type json src scripts tests vite.config.ts playwright.config.ts > "$audit_dir/depcruise-runtime.json"
node -e 'const { totalCruised, violations } = require(process.argv[1]).summary;
  console.log({ totalCruised, runtimeCycles: violations.length, violations });' "$audit_dir/depcruise-runtime.json"
```

## Playwright smoke tests and traces

Run `npm run build` before `npm run test:e2e -- --project=chromium` or `npm run test:e2e -- --project=webkit`. The tests in `tests/browser` cover working paths. Track known failures as separate regressions with the affected engine and reproduction steps. On a failed test, open the retained `trace.zip` under `test-results/` with `npx playwright show-trace path/to/trace.zip`. In CI, download the `playwright-<engine>` artifact. [Playwright Trace Viewer](https://playwright.dev/docs/trace-viewer)

For an interactive Chromium-engine reproduction, install the optional Playwright CLI and its agent skill, then open a new agent session to load it. [Playwright CLI skill setup](https://github.com/microsoft/playwright-cli#installing-skills)

```sh
npm install -g @playwright/cli@0.1.25
playwright-cli install --skills=agents --global
```

From the repository root, run `npm run build` and leave `npm run preview -- --host 127.0.0.1 --port 4317 --strictPort` running. In a second terminal, use a temporary directory for the trace. The following scenario replaces the JavaScript editor contents, runs the code with a keyboard shortcut, and waits for `518490` in the console.

```sh
cd "$(mktemp -d)"
playwright-cli -s=tryjs-quality open --browser=chrome
playwright-cli -s=tryjs-quality tracing-start
playwright-cli -s=tryjs-quality goto http://127.0.0.1:4317/
playwright-cli -s=tryjs-quality run-code 'async (page) => {
  await page.getByRole("textbox").fill("console.log(42 * 12345)");
  await page.keyboard.press("ControlOrMeta+Enter");
  await page.locator(".console-list")
    .getByText("518490", { exact: true }).waitFor({ state: "visible" });
}'
playwright-cli -s=tryjs-quality tracing-stop
playwright-cli -s=tryjs-quality close
```

Keep the action `.trace` file, `.network` file, and `resources/` directory together under `.playwright-cli/traces/`. Inspect the action timestamps, snapshots, and request records around the failure. [Playwright CLI tracing](https://github.com/microsoft/playwright-cli/blob/main/skills/playwright-cli/references/tracing.md)

## Accessibility with Chrome DevTools MCP

For optional accessibility debugging in Codex, install the upstream plugin and start a new session. The plugin includes Chrome DevTools MCP and the `a11y-debugging` skill. Use a current stable Chrome. [Chrome DevTools MCP setup](https://github.com/ChromeDevTools/chrome-devtools-mcp#install-skills-as-a-plugin)

```sh
codex plugin marketplace add ChromeDevTools/chrome-devtools-mcp
codex plugin add chrome-devtools-mcp@chrome-devtools-plugins
```

1. With the preview running, have the agent use `a11y-debugging` and call `new_page` for `http://127.0.0.1:4317/`. Use its `pageId` with `take_snapshot` to inspect heading order, landmarks, and the accessible name of controls such as Share and Clear console.
2. Use `press_key` with `Tab`, `Shift+Tab`, and `Escape`. Compare snapshots before and after opening the Playground Library. Check that focus enters it, follows a logical order, and returns to the trigger when it closes. Repeat on a narrow viewport to check the editor and console controls.
3. Run `lighthouse_audit` in `navigation` mode for the same page. Open the returned `report.json` and inspect the failed accessibility audits listed by `categories.accessibility.auditRefs`, including their selectors and snippets. Record the route, viewport, theme, and failed checks with the audit. [Accessibility debugging skill](https://github.com/ChromeDevTools/chrome-devtools-mcp/blob/main/skills/a11y-debugging/SKILL.md)

## Firefox launch diagnosis on CI

On Ubuntu 24.04 with the locked Playwright version, run this after `npm ci`. The first check opens a blank page and closes Firefox, so its launch result is independent of the app and its fixtures.

```sh
npx playwright install --with-deps firefox
DEBUG=pw:browser node --input-type=module -e '
  import { firefox } from "@playwright/test";
  const browser = await firefox.launch();
  try {
    await (await browser.newPage()).goto("about:blank");
  } finally {
    await browser.close();
  }
'
npm run build
DEBUG=pw:browser npm run test:e2e -- --project=firefox
```

If launch fails, capture the runner OS, Node and Playwright versions, browser installation result, and `pw:browser` stderr. Check for missing libraries, a mismatched browser revision, or a sandbox/compositor failure like the one observed on macOS during the audit. Once launch succeeds, use the smoke test trace to diagnose failures during app navigation or interaction. [Playwright CI launch debugging](https://playwright.dev/docs/ci#debugging-browser-launches)
