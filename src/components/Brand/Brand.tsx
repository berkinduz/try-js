import type { JSX } from "preact";

export function Brand({ onClick }: { onClick?: JSX.MouseEventHandler<HTMLAnchorElement> }) {
  return <a class="tryjs-brand" href="/" aria-label="TryJS home" onClick={onClick}>
    <span class="tryjs-brand__mark" aria-hidden="true">
      <svg width="19" height="16" viewBox="0 0 19 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
        <path d="M7 2v9a3 3 0 0 1-6 0M17 3H13a2.5 2.5 0 0 0 0 5h2a2.5 2.5 0 0 1 0 5h-4" />
      </svg>
    </span>
    <span class="tryjs-brand__name">TryJS</span>
  </a>;
}
