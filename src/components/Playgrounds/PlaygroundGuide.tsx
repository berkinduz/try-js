import { playgroundGuides } from "../../data/playground-guides";
import { getRouteSeo, SITE_URL } from "../../data/route-seo";
import { PLAYGROUND_PATHS, type PlaygroundSurface } from "../../utils/playground";
import { serializeSchema } from "../../utils/seo";

const modes = {
  javascript: "JavaScript playground",
  typescript: "TypeScript playground",
  web: "Web playground",
  react: "React playground",
} satisfies Record<PlaygroundSurface, string>;

export function PlaygroundGuide({ surface }: { surface: PlaygroundSurface }) {
  const guide = playgroundGuides[surface];
  const path = PLAYGROUND_PATHS[surface];
  const [overview, ...usage] = guide.introduction;
  const faqSchema = serializeSchema([{
    "@type": "FAQPage",
    "@id": `${SITE_URL}${path}#playground-faq`,
    mainEntity: guide.questions.map(({ question, answer, featuresLink }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: featuresLink ? `${answer} ${featuresLink}` : answer },
    })),
  }]);

  return (
    <section class="playground-guide" id="playground-guide" data-surface={surface} aria-labelledby="playground-guide-title">
      <div class="playground-guide__column">
        <h1 id="playground-guide-title">{getRouteSeo(path).heading}</h1>
        <p>{overview}</p>

        <h2 id="playground-guide-usage">{guide.usageHeading}</h2>
        {usage.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}

        <h2>Features</h2>
        <ul>
          {guide.features.map((feature) => <li key={feature}>{feature}</li>)}
        </ul>
        <p class="playground-guide__features-link"><a href="/features">See everything TryJS can do →</a></p>

        <h2 id="playground-faq">Frequently asked questions</h2>
        <dl class="playground-guide__faq">
          {guide.questions.map(({ question, answer, featuresLink }) => (
            <div key={question}>
              <dt>{question}</dt>
              <dd>{answer}{featuresLink && <> <a href="/features">{featuresLink}</a></>}</dd>
            </div>
          ))}
        </dl>

        <nav class="playground-guide__examples" aria-labelledby="playground-guide-examples">
          <h2 id="playground-guide-examples">Examples to try</h2>
          <ul>
            {guide.examples.map(({ slug, label }) => (
              <li key={slug}><a href={`/snippets/${slug}`}>{label}</a></li>
            ))}
          </ul>
        </nav>

        <nav class="playground-guide__modes" aria-labelledby="playground-guide-modes">
          <h2 id="playground-guide-modes">Other playgrounds</h2>
          <ul>
            {(Object.keys(modes) as PlaygroundSurface[]).filter((mode) => mode !== surface).map((mode) => (
              <li key={mode}><a href={PLAYGROUND_PATHS[mode]}>{modes[mode]}</a></li>
            ))}
          </ul>
        </nav>
      </div>
      <script id="playground-faq-schema" type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqSchema }} />
    </section>
  );
}
