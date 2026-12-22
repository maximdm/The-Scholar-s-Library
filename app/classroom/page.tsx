import Link from "next/link";
import { notFound } from "next/navigation";
import { implementedScenarios, getScenario } from "@/lib/campaign/registry";
import { fakeItems, quotesForScenario } from "@/content/quotes";
import { people } from "@/content/people";
import { buildRounds } from "@/lib/game/build-rounds";
import { buildScenarioPath, sanitizeSeed } from "@/lib/game/share-link";
import type { DistractorMode } from "@/lib/content/types";
import { PrintButton } from "@/components/classroom/PrintButton";

export const metadata = { title: "Classroom", robots: { index: false, follow: false } };

const MODES: DistractorMode[] = ["shelf", "library", "wild"];
const LETTERS = ["A", "B", "C", "D", "E"];

/**
 * Teacher worksheet: one seeded scenario draw as a printable sheet, with the
 * answer key folded away for the teacher. The same seed doubles as the
 * students' digital assignment link.
 */
export default async function ClassroomPage({
  searchParams,
}: {
  searchParams: Promise<{ scenario?: string; seed?: string; mode?: string }>;
}) {
  const { scenario: scenarioParam, seed: seedParam, mode: modeParam } = await searchParams;
  const scenario = getScenario(scenarioParam ?? "") ?? implementedScenarios[0];
  if (!scenario || scenario.status !== "implemented") notFound();

  const seed = sanitizeSeed(seedParam) ?? "classroom";
  const mode: DistractorMode = MODES.includes(modeParam as DistractorMode)
    ? (modeParam as DistractorMode)
    : scenario.distractorMode;
  const rounds = buildRounds({ ...scenario, distractorMode: mode }, quotesForScenario(scenario.id), people, fakeItems, seed);
  const assignmentPath = buildScenarioPath(scenario.id, { mode, timed: false, seed });

  return (
    <div className="space-y-6">
      <header className="no-print space-y-3">
        <p className="eyebrow">Classroom</p>
        <h1 className="font-headline text-3xl font-bold tracking-tight sm:text-4xl">Worksheets &amp; assignments</h1>
        <p className="max-w-2xl font-body text-faded">
          Pick a scenario, print the sheet, or share the assignment link — every student who opens it
          gets the same seeded draw, in study mode by default.
        </p>
        <form method="get" className="flex flex-wrap items-end gap-2 font-label text-xs text-faded">
          <label className="flex flex-col gap-1">
            Scenario
            <select name="scenario" defaultValue={scenario.id} className="rounded-lg bg-ink-deep px-3 py-2 font-body text-sm text-parchment outline outline-1 outline-outline-quiet">
              {implementedScenarios.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.title}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            Seed
            <input name="seed" defaultValue={seed} className="w-36 rounded-lg bg-ink-deep px-3 py-2 font-body text-sm text-parchment outline outline-1 outline-outline-quiet" />
          </label>
          <label className="flex flex-col gap-1">
            Wrong answers from
            <select name="mode" defaultValue={mode} className="rounded-lg bg-ink-deep px-3 py-2 font-body text-sm text-parchment outline outline-1 outline-outline-quiet">
              <option value="shelf">Shelf (same era)</option>
              <option value="library">Library (mixed eras)</option>
              <option value="wild">Wild (anyone)</option>
            </select>
          </label>
          <button type="submit" className="btn-secondary">Load worksheet</button>
        </form>
        <div className="flex flex-wrap gap-2">
          <PrintButton />
          <Link href={assignmentPath} className="btn-ghost">
            Student link (same draw, study mode)
          </Link>
        </div>
      </header>

      <section className="card p-6" aria-label={`Worksheet: ${scenario.title}`}>
        <p className="font-label text-[11px] uppercase tracking-wider text-outline">
          The Scholar&apos;s Library · {scenario.title} · seed {seed}
        </p>
        <h2 className="mt-1 font-headline text-2xl">{scenario.title} — worksheet</h2>
        <p className="mt-1 font-body text-sm text-faded">
          Name: ______________________ &nbsp; Date: ____________ &nbsp; Circle one answer per question.
        </p>
        <ol className="mt-6 space-y-6">
          {rounds.map((round) => (
            <li key={round.roundId}>
              <p className="font-body text-base text-parchment">
                <span className="font-label text-xs text-gold">{round.index + 1}. </span>
                {round.prompt ?? "Who said this?"}
              </p>
              <p className="mt-1 font-body text-lg italic leading-relaxed text-parchment">{round.text}</p>
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {round.options.map((option, i) => (
                  <li key={i} className="font-body text-sm text-faded">
                    <span className="font-label text-xs text-gold">{LETTERS[i]}.</span> {option}
                  </li>
                ))}
              </ul>
              <p className="mt-2 border-b border-outline-quiet pb-3 font-label text-[11px] text-outline">
                Why? ________________________________________________________________
              </p>
            </li>
          ))}
        </ol>
        <details className="no-print mt-8">
          <summary className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wood px-3 py-1.5 font-label text-xs text-gold">
            Teacher answer key
          </summary>
          <ol className="mt-3 list-decimal space-y-1 pl-5 font-body text-sm text-faded">
            {rounds.map((round) => (
              <li key={round.roundId}>
                {LETTERS[round.correctIndex]} — {round.options[round.correctIndex]}
                {round.caveat ? <span className="text-outline"> · {round.caveat}</span> : null}
              </li>
            ))}
          </ol>
        </details>
      </section>
    </div>
  );
}
