import Link from "next/link";
import Image from "next/image";
import { campaigns, implementedScenarios, scenarios } from "@/lib/campaign/registry";
import { ContinueCard } from "@/components/home/ContinueCard";
import { RecentlyPlayed } from "@/components/home/RecentlyPlayed";
import { MissedQueue } from "@/components/home/MissedQueue";
import { buildMissedQuoteIndex } from "@/lib/progress/missed";

const surfaces = [
  {
    href: "/campaign",
    glyph: "▤",
    title: "Library",
    hint: `${implementedScenarios.length} playable`,
    description: "Play scenario rounds: read a line, name the thinker, then solve the finale for a card.",
  },
  {
    href: "/atlas",
    glyph: "❖",
    title: "Atlas",
    hint: "Read & trace",
    description: "Long-form articles, a concept graph and a map of where thinkers worked.",
  },
  {
    href: "/multiplayer",
    glyph: "❦",
    title: "Verse Relay",
    hint: "4 players",
    description: "Race up to three friends in real time, or practise whole poems solo.",
  },
  {
    href: "/collage",
    glyph: "▦",
    title: "Collage",
    hint: "No score",
    description: "Arrange verified quote cards into a thought or poem, then save or export it.",
  },
];

export default function HomePage() {
  const missedIndex = buildMissedQuoteIndex();
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl outline outline-1 outline-outline-quiet">
        <Image
          src="/images/hero-library.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 768px) 100vw, 1024px"
          className="object-cover opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-ink/40 via-ink/70 to-ink"
        />
        <div className="relative px-5 py-10 sm:px-10 sm:py-14">
          <p className="eyebrow animate-fade-up">Philosophy &amp; literature</p>
          <h1 className="mt-2 max-w-2xl animate-fade-up text-balance font-headline text-[2rem] font-bold leading-[1.12] tracking-tight delay-1 sm:text-5xl">
            Every great mind left a line behind.
          </h1>
          <p className="mt-3 max-w-xl animate-fade-up font-body text-base leading-relaxed text-faded delay-2 sm:text-lg">
            Play, read and rearrange the history of philosophy.
          </p>
          <form
            action="/atlas"
            role="search"
            className="mt-5 flex max-w-xl animate-fade-up items-center gap-2 rounded-full bg-ink-deep/90 px-4 py-2.5 outline outline-1 outline-outline-quiet backdrop-blur focus-within:outline-gold delay-3"
          >
            <span aria-hidden="true" className="text-faded">⌕</span>
            <input
              type="search"
              name="q"
              aria-label="Search the atlas"
              placeholder="Search thinkers, ideas, campaigns"
              className="w-full bg-transparent font-body text-sm text-parchment placeholder:text-outline focus:outline-none"
            />
          </form>
        </div>
      </section>

      <div className="animate-fade-up delay-2">
        <ContinueCard />
      </div>

      <div className="animate-fade-up delay-2">
        <MissedQueue index={missedIndex} />
      </div>

      <section aria-label="Surfaces" className="grid animate-fade-up grid-cols-2 gap-3 delay-3 sm:grid-cols-4">
        {surfaces.map((surface) => (
          <Link
            key={surface.href}
            href={surface.href}
            className="card lift group flex flex-col p-4 hover:outline-gold-leaf focus-visible:outline-2 focus-visible:outline-gold"
          >
            <span aria-hidden="true" className="text-xl text-gold transition-transform group-hover:scale-110">{surface.glyph}</span>
            <span className="mt-2 font-headline text-base text-parchment group-hover:text-gold">
              {surface.title}
            </span>
            <span className="mt-0.5 font-label text-[11px] text-outline">{surface.hint}</span>
            <span className="mt-1 font-body text-[11px] leading-snug text-faded">
              {surface.description}
            </span>
          </Link>
        ))}
      </section>

      <div className="animate-fade-up delay-3">
        <RecentlyPlayed />
      </div>

      <section aria-label="Featured quote" className="card relative mx-auto max-w-3xl animate-fade-up overflow-hidden px-5 py-8 text-center delay-4 sm:px-10 sm:py-10">
        <div aria-hidden="true" className="hero-glow pointer-events-none absolute inset-0 animate-glow" />
        <p className="eyebrow relative">From the shelf</p>
        <div className="rule-grow relative mx-auto mt-4 h-px w-14 bg-gold-leaf" aria-hidden="true" />
        <blockquote className="relative mt-6 font-body text-xl italic leading-relaxed text-parchment sm:text-2xl">
          &ldquo;You cannot step twice into the same river.&rdquo;
        </blockquote>
        <p className="relative mt-4 font-label text-xs text-faded">
          Heraclitus · known through Plato&apos;s <em>Cratylus</em>
        </p>
        <Link href="/atlas/thinkers/heraclitus" className="relative mt-4 inline-block font-label text-xs text-gold hover:underline">
          Read about Heraclitus →
        </Link>
      </section>

      <p className="text-center font-label text-[11px] text-outline">
        {campaigns.length} campaigns · {scenarios.length} scenarios registered
      </p>
    </div>
  );
}
