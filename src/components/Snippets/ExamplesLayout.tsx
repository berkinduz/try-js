import type { ComponentChildren } from "preact";
import { trackSupportClick } from "../../utils/analytics";
import { ReadingHeader } from "../Brand/ReadingHeader";
import { ExternalArrow } from "./ExternalArrow";

export const SUPPORT_URL = "https://buymeacoffee.com/berkinduz";

export function ExamplesLayout({
  children,
  detail = false,
}: {
  children: ComponentChildren;
  detail?: boolean;
}) {
  return (
    <div class="snippets-page examples-page">
      <div class="examples-shell">
        <ReadingHeader current={detail ? "example" : "examples"} contentId="examples-content" />
        <main id="examples-content" tabIndex={-1}>{children}</main>
        <footer class="examples-footer">
          <p>
            Built by{" "}
            <a
              href="https://github.com/berkinduz"
              target="_blank"
              rel="noopener noreferrer"
            >
              berkinduz
            </a>
            .
          </p>
          <nav aria-label="Footer navigation">
            <a href="/">JavaScript</a>
            <a href="/typescript">TypeScript</a>
            <a href="/web">Web</a>
            <a href="/react">React</a>
            <a
              href="https://github.com/berkinduz/try-js"
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
            {!detail && (
              <a
                href={SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackSupportClick("examples")}
              >
                Support TryJS <ExternalArrow />
              </a>
            )}
          </nav>
        </footer>
      </div>
    </div>
  );
}
