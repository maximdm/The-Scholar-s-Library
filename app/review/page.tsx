import { ReviewSession } from "@/components/game/ReviewSession";

/** Spaced-repetition session over the quotes stored in local progress. */
export default function ReviewPage() {
  return (
    <div className="space-y-6">
      <header className="animate-fade-up">
        <p className="eyebrow">Spaced repetition</p>
        <h1 className="mt-2 font-headline text-3xl font-bold tracking-tight sm:text-4xl">
          Review what is due
        </h1>
        <p className="mt-2 max-w-2xl font-body text-faded">
          Up to five lines that are due for another look. Miss them and they return tomorrow;
          answer cleanly and they rest for longer.
        </p>
      </header>
      <ReviewSession />
    </div>
  );
}
