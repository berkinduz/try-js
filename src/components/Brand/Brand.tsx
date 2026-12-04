import type { JSX } from "preact";

export function Brand({ onClick }: { onClick?: JSX.MouseEventHandler<HTMLAnchorElement> }) {
  return <a class="tryjs-brand" href="/" aria-label="TryJS home" onClick={onClick}>TryJS</a>;
}
