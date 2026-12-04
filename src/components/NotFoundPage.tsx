import { ReadingHeader } from "./Brand/ReadingHeader";
import "./Snippets/SnippetsPage.css";

export function NotFoundPage() {
  return <div class="snippets-page examples-page">
    <div class="examples-shell">
      <ReadingHeader contentId="not-found" />
      <main id="not-found" class="examples-hero" tabIndex={-1}>
        <h1>Page not found</h1>
        <p>This address does not match a TryJS page. Open a playground or choose a working example.</p>
        <div class="not-found__actions">
          <a class="ui-button ui-button--primary" href="/">Open playground</a>
          <a class="ui-button" href="/snippets">Browse examples</a>
        </div>
      </main>
    </div>
  </div>;
}
