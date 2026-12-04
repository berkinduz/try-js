import { ReadingHeader } from "./Brand/ReadingHeader";
import type { ExampleId } from "../data/example-ids";
import "./Snippets/SnippetsPage.css";

const popularExamples: ReadonlyArray<{ slug: ExampleId; title: string }> = [
  { slug: "map-filter-reduce", title: "Array map, filter and reduce" },
  { slug: "discriminated-unions", title: "TypeScript discriminated unions" },
  { slug: "debounce-search", title: "Debounced search" },
  { slug: "react-form-actions", title: "React form actions" },
];

export function NotFoundPage() {
  return <div class="snippets-page examples-page">
    <div class="examples-shell not-found-shell">
      <ReadingHeader contentId="not-found" />
      <main id="not-found" class="not-found" tabIndex={-1}>
        <h1>Page not found</h1>
        <p>This address does not match a TryJS page.</p>
        <nav class="not-found__examples" aria-labelledby="popular-examples-title">
          <h2 id="popular-examples-title">Popular examples</h2>
          <ul>
            {popularExamples.map(({ slug, title }) => <li key={slug}><a href={`/snippets/${slug}`}>{title}</a></li>)}
          </ul>
        </nav>
      </main>
    </div>
  </div>;
}
