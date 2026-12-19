import { people } from "@/content/people";
import { allQuotes } from "@/content/quotes";
import { relayPassages } from "@/content/passages/verse-relay";
import { loadAllArticles, sectionHref } from "@/lib/content/loader";
import { CollageCardSchema } from "@/lib/content/schema";
import type { CollageCard } from "@/lib/content/types";

/** Server-side, build/page-time derivation (ADR-0014). Never runs in the browser. */
function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function deriveCollageDeck(): CollageCard[] {
  const raw: Array<{ id: string } & Omit<CollageCard, "id">> = [];

  // Thinker names
  for (const person of people) {
    raw.push({
      id: `thinker-${person.id}`,
      text: person.name,
      kind: "thinker",
      sourceRef: person.sourceRef,
      reviewedAt: person.reviewedAt,
      rightsStatus: "public-domain",
      era: person.era,
      school: person.school,
      href: person.articleSlug ? `/atlas/thinkers/${person.articleSlug}` : undefined,
    });
  }

  const articles = loadAllArticles().sort((a, b) =>
    a.frontmatter.slug.localeCompare(b.frontmatter.slug),
  );
  for (const article of articles) {
    const f = article.frontmatter;
    if (f.kind === "idea" || f.kind === "school") {
      raw.push({
        id: `${f.kind}-${f.slug}`,
        text: f.title,
        kind: "idea",
        sourceRef: f.sourceRef,
        reviewedAt: f.reviewedAt,
        rightsStatus: f.rightsStatus,
        era: f.era,
        school: f.school,
        href: sectionHref(article),
      });
    }
    // Terms from frontmatter tags
    for (const tag of f.tags) {
      raw.push({
        id: `word-${slugify(tag)}`,
        text: tag,
        kind: "word",
        sourceRef: f.sourceRef,
        reviewedAt: f.reviewedAt,
        rightsStatus: f.rightsStatus,
        era: f.era,
        school: f.school,
        href: sectionHref(article),
      });
    }
  }

  // Verified quote fragments (caveats inherited from the quote record)
  for (const quote of allQuotes) {
    raw.push({
      id: `fragment-${quote.id}`,
      text: quote.text,
      kind: "fragment",
      sourceRef: quote.sourceRef,
      reviewedAt: quote.reviewedAt,
      rightsStatus: quote.rightsStatus,
      caveatFlag: quote.attribution.caveatFlag,
      caveat: quote.caveat,
      era: quote.era,
    });
  }

  // Public-domain verse lines (ADR-0013 cleared passage packs)
  for (const passage of relayPassages) {
    passage.lines.forEach((line, index) => {
      raw.push({
        id: `verse-${passage.id}-${index}`,
        text: line,
        kind: "fragment",
        sourceRef: passage.sourceRef,
        reviewedAt: passage.reviewedAt,
        rightsStatus: passage.rightsStatus,
        caveatFlag: passage.translation ? "translation" : undefined,
        caveat: passage.translation
          ? `Translation by ${passage.translation} (${passage.translationYear}).`
          : undefined,
      });
    });
  }

  // Deduplicate ids, then validate every card through the rights/evidence gate.
  const seen = new Set<string>();
  const deck: CollageCard[] = [];
  for (const card of raw) {
    if (seen.has(card.id)) continue;
    seen.add(card.id);
    deck.push(CollageCardSchema.parse(card));
  }
  return deck;
}
