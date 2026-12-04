import type { JSX } from "preact";
import type { PlaygroundSurface } from "../../utils/playground";

export function Brand({ onClick, surface }: { onClick?: JSX.MouseEventHandler<HTMLAnchorElement>; surface?: PlaygroundSurface }) {
  return <a class="tryjs-brand" href="/" aria-label="TryJS home" onClick={onClick}>
    TryJS<span class="tryjs-brand__dot" data-mode={surface} aria-hidden="true" />
  </a>;
}
