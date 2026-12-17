import { RelayLanding } from "@/components/relay/RelayLanding";

export default function MultiplayerPage() {
  return (
    <div>
      <p className="font-label text-xs uppercase tracking-wider text-gold">Verse Relay</p>
      <h1 className="mt-3 font-headline text-4xl font-bold tracking-tight">Guess the next verse</h1>
      <p className="mt-3 max-w-2xl font-body text-lg text-faded">
        Four players, one passage, one missing line. Create a room or join with a code.
      </p>
      <div className="mt-8">
        <RelayLanding />
      </div>
    </div>
  );
}
