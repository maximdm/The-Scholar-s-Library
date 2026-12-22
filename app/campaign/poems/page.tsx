import type { Metadata } from "next";
import Link from "next/link";
import { poemManifest } from "@/content/poems/manifest";
import { LibraryPoemExplorer } from "@/components/poems/LibraryPoemExplorer";

export const metadata: Metadata = {
  title: "Full Poems",
  description: "Read the full epic texts from Verses inside the Library, section by section — or play next-verse rounds on them.",
  alternates: { canonical: "/campaign/poems" },
};

/** The Library's full-poem shelf: the same sectioned texts Verses plays on, readable here. */
export default async function LibraryPoemsPage({
  searchParams,
}: {
  searchParams: Promise<{ poem?: string }>;
}) {
  const { poem } = await searchParams;
  const initialPoemId = poem && poemManifest.some((entry) => entry.id === poem) ? poem : undefined;

  return (
    <div className="space-y-6">
      <header className="animate-fade-up space-y-2">
        <p className="eyebrow">
          <Link href="/campaign" className="hover:text-gold">The Library</Link> / Full poems
        </p>
        <h1 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Full poems, in the Library</h1>
        <p className="max-w-2xl font-body text-faded">
          The complete texts behind Verses — Odyssey to the Iliad — shelved inside the Library.
          Read a section straight through, or switch to next-verse rounds on the same text.
        </p>
      </header>

      <LibraryPoemExplorer initialPoemId={initialPoemId} />
    </div>
  );
}
