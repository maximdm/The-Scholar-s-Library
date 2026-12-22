import Link from "next/link";
import Image from "next/image";
import { loadAllArticles, sectionHref } from "@/lib/content/loader";
import { allQuotes } from "@/content/quotes";
import { people } from "@/content/people";
import { eraLabel } from "@/lib/content/labels";
import { AtlasIndex } from "@/components/atlas/AtlasIndex";
import type { AtlasGroup } from "@/components/atlas/AtlasIndex";

const groupDefs = [
  { section: "thinkers", title: "Thinkers", blurb: "The people behind the lines." },
  { section: "ideas", title: "Ideas", blurb: "The questions they argued about." },
  { section: "schools", title: "Schools", blurb: "Movements that outlived their founders." },
  { section: "works", title: "Works", blurb: "Texts that carried the argument forward." },
] as const;

export default async function AtlasIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const articles = loadAllArticles();
  const articleHrefBySlug = new Map(articles.map((article) => [article.frontmatter.slug, sectionHref(article)]));
  const personArticleSlug = new Map(people.map((person) => [person.id, person.articleSlug ?? person.id]));
  const quotes = allQuotes.map((quote) => ({
    id: quote.id,
    text: quote.text,
    attribution: quote.attribution.label,
    href: articleHrefBySlug.get(personArticleSlug.get(quote.attribution.personId) ?? quote.attribution.personId),
  }));

  const groups: AtlasGroup[] = groupDefs
    .map((def) => ({
      section: def.section,
      title: def.title,
      blurb: def.blurb,
      entries: articles
        .filter((article) => article.section === def.section)
        .map((article) => ({
          slug: article.frontmatter.slug,
          title: article.frontmatter.title,
          summary: article.frontmatter.summary,
          eraLabel: eraLabel(article.frontmatter.era),
          school: article.frontmatter.school,
          aliases: article.frontmatter.aliases,
          tags: article.frontmatter.tags,
          href: sectionHref(article),
        })),
    }))
    .filter((group) => group.entries.length > 0);

  return (
    <div className="space-y-10">
      <header className="relative overflow-hidden rounded-3xl outline outline-1 outline-outline-quiet">
        <Image
          src="/images/atlas-book.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover opacity-30"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/40" />
        <div className="relative px-5 py-12 sm:px-10 sm:py-16">
          <p className="eyebrow animate-fade-up">The Atlas</p>
          <h1 className="mt-2 animate-fade-up font-headline text-3xl font-bold tracking-tight delay-1 sm:text-4xl">
            The arguments behind the game
          </h1>
          <p className="mt-3 max-w-2xl animate-fade-up font-body text-faded delay-2">
            {articles.length} long-form entries with verified sources. Short summaries are open to
            everyone; deeper notes unlock as you play.
          </p>
        </div>
      </header>

      <section aria-label="Ways to explore the atlas" className="grid gap-4 sm:grid-cols-2">
        <Link href="/atlas/mind-map" className="card group p-5 transition-colors hover:outline-gold-leaf sm:p-6">
          <span aria-hidden="true" className="text-2xl text-gold">❖</span>
          <h2 className="mt-3 font-headline text-xl group-hover:text-gold">Concept Graph</h2>
          <p className="mt-2 font-body text-sm leading-relaxed text-faded">
            See how thinkers, ideas and schools connect. Nodes are derived from the articles
            themselves.
          </p>
        </Link>
        <Link href="/atlas/map" className="card group p-5 transition-colors hover:outline-gold-leaf sm:p-6">
          <span aria-hidden="true" className="text-2xl text-gold">◈</span>
          <h2 className="mt-3 font-headline text-xl group-hover:text-gold">Map of Thought</h2>
          <p className="mt-2 font-body text-sm leading-relaxed text-faded">
            Where in the world these arguments were made. Modern borders, shown for orientation
            only.
          </p>
        </Link>
      </section>

      <AtlasIndex groups={groups} quotes={quotes} initialQuery={q ?? ""} />
    </div>
  );
}
