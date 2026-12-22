import { people } from "@/content/people";
import { implementedScenarios } from "@/lib/campaign/registry";
import { StudioForm } from "@/components/studio/StudioForm";

export const metadata = { title: "Content Studio", robots: { index: false, follow: false } };

/** Local-first quote authoring preview: validates with the real schema, writes nothing. */
export default function StudioPage() {
  return (
    <div className="space-y-6">
      <header className="animate-fade-up">
        <p className="eyebrow">Content studio</p>
        <h1 className="mt-2 font-headline text-3xl font-bold tracking-tight sm:text-4xl">
          Draft a verified line
        </h1>
        <p className="mt-2 max-w-2xl font-body text-faded">
          Fill the form, preview the round, then copy the generated snippet into the scenario&apos;s
          quote file. Validation is the real QuoteSchema — flagged lines without a caveat, or
          restricted items, will not pass. Nothing is saved by this page.
        </p>
      </header>
      <StudioForm
        people={people.map((person) => ({ id: person.id, name: person.name, era: person.era }))}
        scenarios={implementedScenarios.map((scenario) => ({ id: scenario.id, title: scenario.title }))}
      />
    </div>
  );
}
