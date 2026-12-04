import { Header } from "../Toolbar/Header";
import { trackFeaturesPlaygroundClick } from "../../utils/analytics";

export function ReadingHeader({ current, contentId }: { current?: "features" | "examples" | "example"; contentId: string }) {
  const onPlayground = current === "features" ? () => trackFeaturesPlaygroundClick("/", "navigation") : undefined;
  return <>
    <a class="reading-skip" href={`#${contentId}`}>Skip to content</a>
    <Header reading navigationLabel="Main navigation" onHome={onPlayground}
      navigation={<>
        <a class="toolbar__logo" href="/features" aria-current={current === "features" ? "page" : undefined}>Features</a>
        <a class="toolbar__logo" href="/snippets" aria-current={current === "examples" ? "page" : current === "example" ? "location" : undefined}>Examples</a>
      </>}
      actions={<a class="ui-button ui-button--primary reading-header__open" href="/" onClick={onPlayground}>Open playground</a>}
    />
  </>;
}
