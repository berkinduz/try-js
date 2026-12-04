import { FEATURES } from "./features.ts";
import { findSnippetBySlug, getAllSnippets } from "./snippets.ts";
import { getRouteSeo, INDEXABLE_PAGES, normalizePath, SITE_URL, type PageSeo } from "./route-seo.ts";
export { SITE_URL } from "./route-seo.ts";

export function getIndexablePaths(): string[] {
  return [
    ...INDEXABLE_PAGES,
    ...getAllSnippets().map((snippet) => `/snippets/${snippet.slug}`),
  ];
}

function getCollection(path: string): Record<string, unknown> | undefined {
  if (path === "/features") {
    const canonical = `${SITE_URL}${path}`;
    return {
      "@type": "ItemList",
      numberOfItems: FEATURES.length,
      itemListElement: FEATURES.map((feature, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: feature.title,
        description: feature.summary,
        url: `${canonical}#${feature.id}`,
        item: {
          "@type": "WebPageElement",
          "@id": `${canonical}#${feature.id}`,
          name: feature.title,
          description: feature.details
            .map((detail) => `${detail.title}: ${detail.description}`)
            .join(" "),
        },
      })),
    };
  }
  if (path === "/snippets") {
    const snippets = getAllSnippets();
    return {
      "@type": "ItemList",
      numberOfItems: snippets.length,
      itemListElement: snippets.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.title,
        url: `${SITE_URL}/snippets/${item.slug}`,
      })),
    };
  }
}

/** The build and the content entry use the same indexable titles and structured data. */
export function getPageSeo(pathname: string): PageSeo {
  const path = normalizePath(pathname);
  const snippet = path.startsWith("/snippets/")
    ? findSnippetBySlug(path.slice("/snippets/".length))?.snippet
    : undefined;
  return getRouteSeo(path, { snippet, collection: getCollection(path) });
}
