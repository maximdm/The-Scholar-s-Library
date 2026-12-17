import Link from "next/link";
import type { Metadata } from "next";
import { relayPassages } from "@/content/passages/verse-relay";
import { PoetryPractice } from "@/components/relay/PoetryPractice";

export const metadata: Metadata = {
  title: "Poetry practice · The Scholar's Library",
};

export default function PoetryPracticePage() {
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="eyebrow">
          <Link href="/multiplayer" className="hover:text-gold">
            Verse Relay
          </Link>{" "}
          / Practice
        </p>
        <h1 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Next verse</h1>
        <p className="max-w-2xl font-body text-faded">
          Learn the Relay poems one line at a time. Read the lines so far, then recall the next one.
          No timer, no score, no account.
        </p>
      </header>

      <PoetryPractice passages={relayPassages} />
    </div>
  );
}
