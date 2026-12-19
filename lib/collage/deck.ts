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
  const peopleById = new Map(people.map((person) => [person.id, person]));

  const articles = loadAllArticles().sort((a, b) =>
    a.frontmatter.slug.localeCompare(b.frontmatter.slug),
  );
  const articleBySlug = new Map(articles.map((article) => [article.frontmatter.slug, article.frontmatter]));

  // Thinker names, with dates and the Atlas summary on the back of the card.
  for (const person of people) {
    const article = articleBySlug.get(person.id);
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
      detail: [person.lifespan, article?.summary].filter(Boolean).join(" · ") || undefined,
    });
  }

  for (const article of articles) {
    const f = article.frontmatter;
    if (f.kind === "idea" || f.kind === "school" || f.kind === "work") {
      raw.push({
        id: `${f.kind}-${f.slug}`,
        text: f.title,
        kind: f.kind,
        sourceRef: f.sourceRef,
        reviewedAt: f.reviewedAt,
        rightsStatus: f.rightsStatus,
        era: f.era,
        school: f.school,
        href: sectionHref(article),
        detail: f.summary,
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
        detail: `A term from ${f.title}.`,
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
      attribution: peopleById.get(quote.attribution.personId)?.name ?? quote.attribution.label,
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
        attribution: passage.author,
        detail: passage.title,
      });
    });
  }

  // Fixed connector cards: curated, never free text, so a line can be made grammatical.
  const CONNECTORS: Array<[slug: string, text: string]> = [
    ["and", "and"],
    ["but", "but"],
    ["therefore", "therefore"],
    ["or", "or"],
    ["yet", "yet"],
    ["question", "?"],
    ["exclamation", "!"],
    ["dash", "—"],
    ["semicolon", ";"],
  ];
  for (const [slug, text] of CONNECTORS) {
    raw.push({
      id: `connector-${slug}`,
      text,
      kind: "connector",
      sourceRef: "editorial-connector-set",
      reviewedAt: "2026-12-19",
      rightsStatus: "public-domain",
      detail: "An editorial connector card: fixed punctuation and conjunctions, no free text.",
    });
  }

  // Curated easter eggs: real episodes from the library's history, with no mechanics attached.
  const LORE: Array<{ id: string; text: string; detail: string }> = [
    { id: "lore-socratic-hemlock", text: "Socrates' hemlock", detail: "The cup described at the end of Plato's Phaedo." },
    { id: "lore-berkeleys-stone", text: "Berkeley's stone", detail: "Samuel Johnson's reported kick: an appeal to common sense, not an argument." },
    { id: "lore-occams-razor", text: "Occam's razor", detail: "Do not multiply entities beyond necessity; Ockham's own Latin wording differs." },
    { id: "lore-ship-of-theseus", text: "Ship of Theseus", detail: "If every plank is replaced, is it the same ship? An ancient puzzle of identity." },
  ];
  for (const egg of LORE) {
    raw.push({
      id: egg.id,
      text: egg.text,
      kind: "word",
      sourceRef: "editorial-lore-set",
      reviewedAt: "2026-12-19",
      rightsStatus: "public-domain",
      detail: egg.detail,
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
