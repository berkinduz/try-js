import { moduleSpecifiers, parsePackageSpecifier, type ImportRewrite } from "./module-imports.ts";

type DependencyMode = "none" | "react" | "all";
type ResolveMode = (url: string, version: string | undefined) => DependencyMode | Promise<DependencyMode>;

const METADATA_TIMEOUT = 4000;
const CACHE_TTL = 10 * 60_000;
const CACHE_LIMIT = 64;
const PINNED_VERSION = /^v?\d+\.\d+\.\d+(?:-[\da-z.-]+)?(?:\+[\da-z.-]+)?$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function readPackageMode(url: string, fetchMetadata: typeof fetch): Promise<DependencyMode | undefined> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), METADATA_TIMEOUT);
  try {
    const response = await fetchMetadata(url, {
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) return;
    const metadata: unknown = await response.json();
    if (!isRecord(metadata)) return;
    const { dependencies = {}, optionalDependencies = {}, peerDependencies = {} } = metadata;
    if (!isRecord(dependencies) || !isRecord(optionalDependencies) || !isRecord(peerDependencies)) return;

    // A package without runtime dependencies cannot introduce another React instance.
    if (Object.keys(dependencies).length === 0 && Object.keys(optionalDependencies).length === 0) {
      if (Object.keys(peerDependencies).length === 0) return "none";
      if (peerDependencies.react && !peerDependencies["react-dom"]) return "react";
    }
    return "all";
  } catch {
    // Preserve the shared-React build when metadata cannot be verified.
    return;
  } finally {
    clearTimeout(timeout);
  }
}

export function createReactDependencyResolver(fetchMetadata = fetch, now = Date.now): ResolveMode {
  const resolved = new Map<string, { mode: DependencyMode; expiresAt: number }>();
  const pending = new Map<string, Promise<DependencyMode>>();

  return (url, version) => {
    if (!version || !PINNED_VERSION.test(version)) {
      return readPackageMode(url, fetchMetadata).then((mode) => mode ?? "all");
    }
    const cached = resolved.get(url);
    if (cached && cached.expiresAt > now()) return cached.mode;
    resolved.delete(url);

    const inFlight = pending.get(url);
    if (inFlight) return inFlight;
    const request = readPackageMode(url, fetchMetadata).then((mode) => {
      if (pending.get(url) === request) pending.delete(url);
      if (!mode) return "all";

      resolved.set(url, { mode, expiresAt: now() + CACHE_TTL });
      if (resolved.size > CACHE_LIMIT) {
        const oldest = resolved.keys().next().value;
        if (oldest) resolved.delete(oldest);
      }
      return mode;
    });
    if (pending.size < CACHE_LIMIT) pending.set(url, request);
    return request;
  };
}

const resolveMode = createReactDependencyResolver();

/** Classify npm dependencies without loading their code in the application window. */
export function resolveReactImports(code: string, resolve: ResolveMode = resolveMode): string | Promise<string> {
  const result = resolveReactImportsWithMapping(code, resolve);
  return result instanceof Promise ? result.then(({ code }) => code) : result.code;
}

export function resolveReactImportsWithMapping(code: string, resolve: ResolveMode = resolveMode): { code: string; changes: ImportRewrite[] } | Promise<{ code: string; changes: ImportRewrite[] }> {
  const requests = new Map<string, DependencyMode | Promise<DependencyMode>>();
  const dependencies = moduleSpecifiers(code).flatMap((specifier) => {
    if (!specifier.value.startsWith("https://esm.sh/")) return [];
    const url = new URL(specifier.value);
    const pkg = parsePackageSpecifier(url.pathname.slice(1));
    if (!pkg) return [];

    const name = `${pkg.name}${pkg.version ? `@${pkg.version}` : ""}`;
    const metadata = `https://cdn.jsdelivr.net/npm/${name}/package.json`;
    let mode = requests.get(metadata);
    if (!mode) {
      mode = resolve(metadata, pkg.version);
      requests.set(metadata, mode);
    }
    return [{ ...specifier, url, mode }];
  });

  const writeImports = (modes: DependencyMode[]) => {
    const changes = dependencies.map(({ from, to, url }, index) => {
      if (modes[index] === "none") url.searchParams.delete("external");
      if (modes[index] === "react") url.searchParams.set("external", "react");
      return { from, to, replacement: JSON.stringify(url.href) };
    });
    let source = code;
    for (const { from, to, replacement } of [...changes].reverse()) {
      source = source.slice(0, from) + replacement + source.slice(to);
    }
    return { code: source, changes };
  };
  const modes = dependencies.map(({ mode }) => mode);
  return modes.every((mode): mode is DependencyMode => typeof mode === "string")
    ? writeImports(modes)
    : Promise.all(modes).then(writeImports);
}
