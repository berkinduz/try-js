import { useEffect } from "preact/hooks";
import { getPageSeo } from "../../data/seo";
import { trackEvent } from "../../utils/analytics";
import { ExampleCard } from "./ExampleCard";
import { ExampleSearch, useExampleSearch } from "./ExampleSearch";
import { ExamplesLayout } from "./ExamplesLayout";
import "./SnippetsPage.css";

export function SnippetsPage() {
  const search = useExampleSearch({ persistInUrl: true });
  useEffect(() => {
    trackEvent("snippets_index_view");
  }, []);
  return (
    <ExamplesLayout>
      <section class="examples-hero" aria-labelledby="examples-title">
        <h1 id="examples-title">{getPageSeo("/snippets").heading}</h1>
        <p>Find a working example, edit it in your browser, and use it as a starting point for your own code.</p>
      </section>
      <section aria-label="Browse examples">
        <ExampleSearch search={search} />
        <noscript>
          <p>
            Browse all examples below. Enable JavaScript to search, filter and
            use the live editors.
          </p>
        </noscript>
        {search.results.length > 0 ? (
          <div class="examples-grid">
            {search.results.map((example) => (
              <ExampleCard key={example.slug} example={example} />
            ))}
          </div>
        ) : (
          <div class="examples-empty">
            <h2>No examples found</h2>
            <p>
              Try a task such as “group”, a package such as “Zod”, or a
              technology such as “Vue”.
            </p>
            <button
              class="ui-button ui-button--primary examples-button"
              type="button"
              onClick={search.reset}
            >
              Show all examples
            </button>
          </div>
        )}
      </section>
    </ExamplesLayout>
  );
}
