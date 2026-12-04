import { render } from "preact";
import { inject } from "@vercel/analytics";
import { getPageSeo, normalizePath } from "./data/seo";
import { applySeo } from "./utils/seo";
import { initializeAnalytics } from "./utils/analytics";
import { isInlinePlayground } from "./utils/feature-demo-context";
import "./index.css";

if (!isInlinePlayground()) {
  inject({
    beforeSend(event) {
      const scrub = Reflect.get(window, "tryjsScrubAnalyticsUrl");
      return typeof scrub === "function" ? { ...event, url: scrub(event.url) } : null;
    },
  });
}
initializeAnalytics();

async function mountPage() {
  const path = normalizePath(window.location.pathname);
  const seo = getPageSeo(path);
  applySeo(seo);
  const root = document.getElementById("app")!;
  // Informational pages keep their prerendered content while their small UI loads.
  // Editors run only in the separate embed frame when a live demo becomes visible.
  if (seo.status === 404) {
    const { NotFoundPage } = await import("./components/NotFoundPage");
    render(<NotFoundPage />, root);
  } else if (path === "/features") {
    const { FeaturesPage } = await import("./components/Features/FeaturesPage");
    render(<FeaturesPage />, root);
  } else if (path === "/snippets") {
    const { SnippetsPage } = await import("./components/Snippets/SnippetsPage");
    render(<SnippetsPage />, root);
  } else if (path.startsWith("/snippets/")) {
    const { SnippetDetailPage } =
      await import("./components/Snippets/SnippetDetailPage");
    render(<SnippetDetailPage slug={path.slice("/snippets/".length)} />, root);
  } else {
    const { App } = await import("./app");
    render(<App />, root);
  }
}

void mountPage().catch(() => {
  const error = document.getElementById("startup-error");
  if (!error) return; // Informational pages already have their readable HTML.
  document.getElementById("startup-skeleton")?.setAttribute("hidden", "");
  document.getElementById("startup-status")?.remove();
  error.closest("main")?.setAttribute("aria-busy", "false");
  error.hidden = false;
  document
    .getElementById("startup-reload")
    ?.addEventListener("click", () => window.location.reload());
});
