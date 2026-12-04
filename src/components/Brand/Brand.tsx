import type { JSX } from "preact";

export function Brand({ onClick }: { onClick?: JSX.MouseEventHandler<HTMLAnchorElement> }) {
  return <a class="tryjs-brand" href="/" aria-label="JS TryJS home" onClick={onClick}>
    <span class="tryjs-brand__mark" aria-hidden="true">JS</span>
    <span class="tryjs-brand__name">TryJS</span>
  </a>;
}
