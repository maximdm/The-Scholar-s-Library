import { deriveCollageDeck } from "@/lib/collage/deck";
import { CollageDesk } from "@/components/collage/CollageDesk";

/** Deck is derived server-side (ADR-0014); everything after this is client-only and local. */
export default function CollagePage() {
  const deck = deriveCollageDeck();
  return (
    <div>
      <p className="font-label text-xs uppercase tracking-wider text-gold">The Collage Desk</p>
      <h1 className="mt-3 font-headline text-4xl font-bold tracking-tight">Make a thought of your own</h1>
      <p className="mt-3 max-w-2xl font-body text-lg text-faded">
        Draw a few cards. Arrange them into a thought or a poem. No timer, no score.
      </p>
      <div className="mt-8">
        <CollageDesk deck={deck} />
      </div>
    </div>
  );
}
