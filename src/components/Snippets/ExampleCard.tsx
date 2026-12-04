import { exampleLabel, type Example } from "../../data/examples";

export function ExampleCard({
  example,
  heading = 2,
}: {
  example: Example;
  heading?: 2 | 3;
}) {
  const Heading = heading === 3 ? "h3" : "h2";
  return (
    <a
      class={`example-card example-card--${example.technology.toLowerCase()}`}
      href={`/snippets/${example.slug}`}
    >
      <div class="example-card__top">
        <span class="example-card__technology">{exampleLabel(example)}</span>
        <span class="example-card__environment">{example.environment}</span>
      </div>
      <Heading>{example.title}</Heading>
      <p>{example.description}</p>
      <div class="example-card__tags">
        {example.tags.slice(0, 3).map((tag) => (
          <span key={tag}>{tag}</span>
        ))}
      </div>
      <div class="example-card__bottom">Open example <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
                  <path d="M2 8h11M9 4l4 4-4 4" />
                </svg></div>
    </a>
  );
}
