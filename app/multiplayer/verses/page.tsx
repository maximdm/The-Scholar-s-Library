import Link from "next/link";
import type { Metadata } from "next";
import { relayPassages } from "@/content/passages/verse-relay";
import { VersesPractice } from "@/components/relay/VersesPractice";

export const metadata: Metadata = {
  title: "Verses · The Scholar's Library",
};

export default function VersesPage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="eyebrow">
          <Link href="/multiplayer" className="hover:text-gold">
            Verse Relay
          </Link>{" "}
          / Verses
        </p>
        <h1 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Verses</h1>
        <p className="max-w-2xl font-body text-faded">
          Learn whole poems from the Relay shelf. Pick the next line from five cards: green is the
          right place, yellow is the right poem, red is the wrong poem. Every pick stays in your
          mashup, so a bad memory makes a better joke.
        </p>
      </header>

      <VersesPractice passages={relayPassages} />
    </div>
  );
}
