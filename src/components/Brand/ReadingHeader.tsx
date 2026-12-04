import { Brand } from "./Brand";
import { trackFeaturesPlaygroundClick } from "../../utils/analytics";

export function ReadingHeader({ current, contentId }: { current?: "features" | "examples" | "example"; contentId: string }) {
  const onPlayground = current === "features" ? () => trackFeaturesPlaygroundClick("/", "navigation") : undefined;
  return <>
    <a class="reading-skip" href={`#${contentId}`}>Skip to content</a>
    <header class="reading-header">
      <Brand onClick={onPlayground} />
      <nav aria-label="Main navigation">
        <a class="reading-header__link" href="/features" aria-current={current === "features" ? "page" : undefined}>Features</a>
        <a class="reading-header__link" href="/snippets" aria-current={current === "examples" ? "page" : current === "example" ? "location" : undefined}>Examples</a>
        {current && <a class="ui-button ui-button--quiet reading-header__open" href="/" onClick={onPlayground}>Open playground</a>}
      </nav>
    </header>
  </>;
}
