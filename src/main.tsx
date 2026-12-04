import { render } from "preact";
import { inject } from "@vercel/analytics";
import { getRouteSeo, needsContentMetadata, normalizePath } from "./data/route-seo";
import { applySeo } from "./utils/seo";
import { initializeAnalytics } from "./utils/analytics";
import { initializeInterfaceTheme } from "./state/interface-theme";
import { isInlinePlayground } from "./utils/feature-demo-context";
import { reloadEditor } from "./utils/reload-editor";
import "./index.css";

initializeInterfaceTheme();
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
  const seo = needsContentMetadata(path) ? (await import("./data/seo")).getPageSeo(path) : getRouteSeo(path);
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
    // App owns the live loading state. The prerendered skeleton has no VNode tree.
    const startup = root.firstElementChild;
    root.replaceChildren();
    try {
      render(<App />, root);
    } catch (error) {
      if (startup) root.replaceChildren(startup);
      throw error;
    }
  }
}

void mountPage().catch(() => {
  const error = document.getElementById("startup-error");
  if (!error) return; // Informational pages already have their readable HTML.
  document.getElementById("startup-skeleton")?.setAttribute("hidden", "");
  document.getElementById("startup-status")?.remove();
  error.closest("main")?.setAttribute("aria-busy", "false");
  error.hidden = false;
  const reload = document.getElementById("startup-reload");
  if (reload instanceof HTMLButtonElement) {
    reload.addEventListener("click", () => void reloadEditor(reload));
  }
});
