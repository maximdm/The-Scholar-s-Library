import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allQuotes } from "@/content/quotes";
import { people } from "@/content/people";
import { scenarios } from "@/lib/campaign/registry";
import { findArticleBySlug, sectionHref } from "@/lib/content/loader";
import { eraLabel, regionLabel } from "@/lib/content/labels";
import { SITE_TITLE } from "@/lib/site-url";

export function generateStaticParams() {
  return allQuotes.map((quote) => ({ id: quote.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const quote = allQuotes.find((entry) => entry.id === id);
  if (!quote) return {};
  const title = `“${quote.text}” — ${quote.attribution.label}`;
  const description = quote.takeaway ?? quote.caveat ?? `A verified line in The Scholar's Library, sourced from ${quote.sourceRef}.`;
  return {
    title,
    description,
    alternates: { canonical: `/quotes/${quote.id}` },
    openGraph: {
      type: "article",
      siteName: SITE_TITLE,
      title,
      description,
      url: `/quotes/${quote.id}`,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** One canonical card per verified quote: text, transmission and where to play it. */
export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const quote = allQuotes.find((entry) => entry.id === id);
  if (!quote) notFound();

  const person = people.find((entry) => entry.id === quote.attribution.personId);
  const article =
    findArticleBySlug(person?.articleSlug ?? quote.attribution.personId) ??
    findArticleBySlug(quote.attribution.personId);
  const containing = scenarios.filter((scenario) => scenario.quotePool.includes(quote.id));
  const facts = [
    person?.lifespan,
    person?.school,
    eraLabel(quote.era),
    person?.region ? regionLabel(person.region) : undefined,
  ].filter((part): part is string => Boolean(part));

  return (
    <div className="space-y-6">
      <nav aria-label="Breadcrumb" className="font-label text-xs text-outline">
        <Link href="/atlas" className="hover:text-gold">The Atlas</Link>
        <span aria-hidden="true"> / </span>
        Quote card
      </nav>

      <section className="card relative mx-auto max-w-3xl overflow-hidden px-5 py-10 text-center sm:px-10">
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-0" />
        <p className="eyebrow relative">Verified line</p>
        <blockquote className="relative mt-4 font-body text-2xl italic leading-relaxed text-parchment sm:text-3xl">
          &ldquo;{quote.text}&rdquo;
        </blockquote>
        <p className="relative mt-4 font-label text-sm text-parchment">{quote.attribution.label}</p>
        {facts.length > 0 && (
          <p className="relative mt-1 font-label text-xs text-faded">{facts.join(" · ")}</p>
        )}
      </section>

      <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2">
        {quote.takeaway && (
          <section className="card p-5" aria-labelledby="quote-plain-english">
            <h2 id="quote-plain-english" className="font-label text-[11px] uppercase tracking-wider text-gold">
              In plain English
            </h2>
            <p className="mt-2 font-body text-sm leading-relaxed text-parchment">{quote.takeaway}</p>
          </section>
        )}
        <section className="card p-5" aria-labelledby="quote-source">
          <h2 id="quote-source" className="font-label text-[11px] uppercase tracking-wider text-gold">
            Source &amp; transmission
          </h2>
          <p className="mt-2 font-body text-sm leading-relaxed text-faded">
            {quote.caveat ?? "Attested in the author's surviving work."}
          </p>
          <p className="mt-2 font-label text-[11px] leading-relaxed text-outline">
            Source: {quote.sourceRef} · Rights: {quote.rightsStatus} · Reviewed {quote.reviewedAt}
          </p>
        </section>
      </div>

      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-3">
        {article && (
          <Link href={sectionHref(article)} className="btn-secondary px-5 py-2.5 text-xs">
            Read about {article.frontmatter.title}
          </Link>
        )}
        {containing.map((scenario) => (
          <Link key={scenario.id} href={`/campaign/${scenario.id}`} className="btn-primary px-5 py-2.5 text-xs">
            Play {scenario.title}
          </Link>
        ))}
        <Link href="/atlas" className="btn-ghost">
          Search more lines
        </Link>
      </div>
    </div>
  );
}
