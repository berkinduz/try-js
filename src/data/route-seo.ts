import { PLAYGROUND_PATHS } from "../utils/playground.ts";

export const SITE_URL = "https://tryjs.app";
export const SEO_SCHEMA_ID = "tryjs-schema";
export const SOCIAL_IMAGE = {
  url: `${SITE_URL}/og-tryjs.png`,
  alt: "JavaScript code for running parallel promises in TryJS",
  width: 1200,
  height: 630,
};

export interface PageSeo {
  path: string;
  title: string;
  description: string;
  heading: string;
  canonical?: string;
  robots: string;
  type: "website" | "article";
  status: 200 | 404;
  schema: Record<string, unknown>[];
}

const PAGES = {
  [PLAYGROUND_PATHS.javascript]: {
    title: "JavaScript Playground Online | TryJS",
    description:
      "Run JavaScript instantly in your browser. Try npm imports, format code, inspect console output and share runnable examples. No signup.",
    heading: "JavaScript playground",
  },
  [PLAYGROUND_PATHS.typescript]: {
    title: "TypeScript Playground with Type Checking | TryJS",
    description:
      "Run TypeScript in your browser with live type checking, completions and source-linked errors. Try npm packages, format code and share runnable examples.",
    heading: "TypeScript playground",
  },
  [PLAYGROUND_PATHS.web]: {
    title: "HTML, CSS & JavaScript Playground | TryJS",
    description:
      "Try HTML, CSS and JavaScript together with a live browser preview and console. Format each tab, import npm packages and share your example. No setup.",
    heading: "HTML, CSS and JavaScript playground",
  },
  [PLAYGROUND_PATHS.react]: {
    title: "React Playground — JSX, Hooks & Live Preview | TryJS",
    description:
      "Try React 19 components, JSX, hooks and CSS with a live preview. Import npm packages, format code and share a runnable example from your browser. No signup.",
    heading: "React playground with JSX and live preview",
  },
  "/features": {
    title: "TryJS Features — JavaScript, TypeScript, Web & React",
    description:
      "Check AI-generated JavaScript or TypeScript, experiment with React components and share reproducible bugs. Explore TryJS, a free browser playground. No signup.",
    heading: "Try code. See what happens.",
  },
  "/snippets": {
    title: "JavaScript, TypeScript, React & Web Examples | TryJS",
    description:
      "Explore live JavaScript, TypeScript, React, Vue and Web examples. Try packages, solve data tasks and edit working interfaces directly in your browser.",
    heading: "Code examples you can run.",
  },
} as const;

export function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

export const INDEXABLE_PAGES = Object.keys(PAGES);
const workspacePaths = new Set<string>(Object.values(PLAYGROUND_PATHS));

export function isEditorPath(path: string): boolean {
  return workspacePaths.has(path) || path === "/embed";
}

export function needsContentMetadata(path: string): boolean {
  return path === "/features" || path === "/snippets" || path.startsWith("/snippets/");
}

function breadcrumbs(path: string, name: string): Record<string, unknown> {
  const items = [{ name: "TryJS", item: `${SITE_URL}/` }];
  if (path.startsWith("/snippets/"))
    items.push({ name: "Examples", item: `${SITE_URL}/snippets` });
  items.push({ name, item: `${SITE_URL}${path}` });
  return {
    "@type": "BreadcrumbList",
    "@id": `${SITE_URL}${path}#breadcrumbs`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      ...item,
    })),
  };
}

type ContentDetails = {
  snippet?: { title: string; seoTitle: string; seoDescription: string };
  collection?: Record<string, unknown>;
};

/** Metadata for the application shell, with editorial metadata supplied only on content routes. */
export function getRouteSeo(pathname: string, { snippet, collection }: ContentDetails = {}): PageSeo {
  const path = normalizePath(pathname);
  const page = Object.prototype.hasOwnProperty.call(PAGES, path)
    ? PAGES[path as keyof typeof PAGES]
    : undefined;
  if (!page && !snippet) {
    const embed = path === "/embed";
    return {
      path,
      title: embed
        ? "TryJS Embed — Runnable Code Example"
        : "Page Not Found | TryJS",
      description: embed
        ? "An interactive TryJS code example. Enable JavaScript to edit and run the code."
        : "This page could not be found. Open the TryJS playground or browse runnable JavaScript and TypeScript examples.",
      heading: embed ? "TryJS code example" : "Page not found",
      robots: "noindex, follow",
      type: "website",
      status: embed ? 200 : 404,
      schema: [],
    };
  }

  const canonical = `${SITE_URL}${path}`;
  const { title, description, heading } = snippet
    ? {
        title: `${snippet.seoTitle} | TryJS`,
        description: snippet.seoDescription,
        heading: snippet.seoTitle,
      }
    : page!; // A real page or snippet is guaranteed by the route guard above.
  const webPage: Record<string, unknown> = {
    "@type": path === "/snippets" ? "CollectionPage" : "WebPage",
    "@id": `${canonical}#webpage`,
    name: title,
    description,
    url: canonical,
    inLanguage: "en",
    isPartOf: { "@id": `${SITE_URL}/#website` },
  };
  const schema: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "TryJS",
      url: `${SITE_URL}/`,
      inLanguage: "en",
    },
    webPage,
  ];
  if (path !== "/") {
    schema.push(breadcrumbs(path, snippet?.title ?? heading));
    webPage.breadcrumb = { "@id": `${canonical}#breadcrumbs` };
  }
  if (workspacePaths.has(path)) {
    const typescript = path === PLAYGROUND_PATHS.typescript;
    const featureList =
      path === PLAYGROUND_PATHS.javascript || typescript
        ? [
            typescript ? "TypeScript with automatic execution" : "JavaScript with automatic execution",
            ...(typescript ? ["Type-aware completions, hover information and diagnostics"] : []),
            "Browser-compatible npm imports via esm.sh",
            "Code formatting with Prettier",
            "Inspectable console output with copy actions",
            "Source navigation from syntax and runtime errors",
            "Optional browser-local saves and JSON import and export",
            "Shareable links, iframe embeds and code image export",
            "Optional Vim keybindings, syntax themes and editor fonts",
          ]
        : [
            path === "/react"
              ? "React 19, JSX, hooks and CSS with live preview"
              : "HTML, CSS and JavaScript tabs with live preview",
            "Browser-compatible npm imports via esm.sh",
            "Code formatting for the active editor tab",
            "Console output with copy actions",
            "Optional browser-local saves, shareable links and iframe embeds",
          ];
    schema.push({
      "@type": "WebApplication",
      "@id": `${canonical}#application`,
      name:
        path === PLAYGROUND_PATHS.javascript
          ? "TryJS"
          : typescript
            ? "TryJS TypeScript Playground"
            : path === PLAYGROUND_PATHS.web
              ? "TryJS Web Playground"
              : "TryJS React Playground",
      url: canonical,
      description,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires a modern browser with JavaScript enabled",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      license: "https://github.com/berkinduz/try-js/blob/main/LICENSE",
      featureList,
      sameAs: ["https://github.com/berkinduz/try-js"],
    });
    webPage.mainEntity = { "@id": `${canonical}#application` };
  } else if (collection) {
    webPage.mainEntity = collection;
  } else if (snippet) {
    schema.push({
      "@type": "TechArticle",
      "@id": `${canonical}#article`,
      headline: snippet.seoTitle,
      description,
      url: canonical,
      inLanguage: "en",
      mainEntityOfPage: { "@id": `${canonical}#webpage` },
      author: {
        "@type": "Person",
        name: "berkinduz",
        url: "https://github.com/berkinduz",
      },
      publisher: {
        "@type": "Organization",
        name: "TryJS",
        url: `${SITE_URL}/`,
      },
    });
    webPage.mainEntity = { "@id": `${canonical}#article` };
  }
  return {
    path,
    title,
    description,
    heading,
    canonical,
    robots: "index, follow, max-image-preview:large",
    type: snippet ? "article" : "website",
    status: 200,
    schema,
  };
}
