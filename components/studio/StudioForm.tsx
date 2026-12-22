"use client";

import { useMemo, useState } from "react";
import { QuoteSchema } from "@/lib/content/schema";
import type { EraId, RightsStatus } from "@/lib/content/types";

export interface StudioPersonOption {
  id: string;
  name: string;
  era: EraId;
}

export interface StudioScenarioOption {
  id: string;
  title: string;
}

const CAVEAT_FLAGS = ["", "translation", "paraphrase", "pseudonymous", "oral-canon", "reported", "later-formula"] as const;
const RIGHTS: RightsStatus[] = ["public-domain", "cleared", "excerpt-with-citation", "restricted"];
const TRANSMISSIONS = ["", "direct", "reported", "reconstructed"] as const;

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function splitList(value: string): string[] {
  return value.split(",").map((part) => part.trim()).filter(Boolean);
}

/**
 * Local content studio (preview only): builds a QuoteSchema-valid record in
 * the browser and emits the snippet to paste into the scenario's quote file
 * plus the registry pool line. Nothing is written to the server from here.
 */
export function StudioForm({
  people,
  scenarios,
}: {
  people: StudioPersonOption[];
  scenarios: StudioScenarioOption[];
}) {
  const [text, setText] = useState("");
  const [personId, setPersonId] = useState(people[0]?.id ?? "");
  const [sourceRef, setSourceRef] = useState("");
  const [caveatFlag, setCaveatFlag] = useState<string>("");
  const [caveat, setCaveat] = useState("");
  const [takeaway, setTakeaway] = useState("");
  const [rightsStatus, setRightsStatus] = useState<RightsStatus>("public-domain");
  const [transmission, setTransmission] = useState<string>("");
  const [scenarioIds, setScenarioIds] = useState<string[]>(scenarios[0] ? [scenarios[0].id] : []);
  const [distractorsText, setDistractorsText] = useState("");
  const [difficulty, setDifficulty] = useState(2);
  const [submitted, setSubmitted] = useState(false);

  const person = people.find((entry) => entry.id === personId);
  const candidate = useMemo(() => {
    const id = slugify(text.replace(/[^a-zA-Z0-9 ]/g, "").split(/\s+/).slice(0, 5).join("-")) || "new-line";
    return {
      id,
      text: text.trim(),
      attribution: {
        personId,
        label: person?.name ?? "",
        ...(caveatFlag ? { caveatFlag } : {}),
      },
      sourceRef: sourceRef.trim(),
      reviewedAt: new Date().toISOString().slice(0, 10),
      ...(caveat.trim() ? { caveat: caveat.trim() } : {}),
      ...(takeaway.trim() ? { takeaway: takeaway.trim() } : {}),
      ...(transmission ? { transmission } : {}),
      rightsStatus,
      era: person?.era ?? "modern",
      scenarioIds,
      difficulty,
      kinds: ["identify-speaker"],
      aliases: [],
      distractors: splitList(distractorsText),
      verified: true as const,
    };
  }, [text, personId, person, caveatFlag, sourceRef, caveat, takeaway, transmission, rightsStatus, scenarioIds, difficulty, distractorsText]);

  const parsed = QuoteSchema.safeParse(candidate);
  const errors = useMemo(() => {
    if (!submitted || parsed.success) return [] as string[];
    const flat = parsed.error.flatten();
    return [
      ...Object.entries(flat.fieldErrors).flatMap(([field, messages]) =>
        (messages ?? []).map((message) => `${field}: ${message}`),
      ),
      ...flat.formErrors,
    ];
  }, [submitted, parsed]);

  const snippet = useMemo(() => {
    const body = JSON.stringify(candidate, null, 2);
    return body
      .split("\n")
      .map((line, index) => (index === 0 ? "  {" : `  ${line}`))
      .join("\n")
      .replace(/\n\s*}$/, "\n  },");
  }, [candidate]);

  const poolLine = scenarioIds
    .map((id) => `add "${candidate.id}" to the quotePool of ${id}`)
    .join(" · ");

  function toggleScenario(id: string) {
    setScenarioIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  const inputClass =
    "mt-1 w-full rounded-lg bg-ink-deep px-3 py-2 font-body text-sm text-parchment outline outline-1 outline-outline-quiet focus:outline-gold";
  const labelClass = "flex flex-col gap-0 font-label text-[11px] uppercase tracking-wider text-outline";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <form
        className="card space-y-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
        noValidate
      >
        <label className={labelClass}>
          Quote text
          <textarea value={text} onChange={(event) => setText(event.target.value)} rows={3} required className={inputClass} placeholder="The exact line, in a cleared translation." />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>
            Speaker
            <select value={personId} onChange={(event) => setPersonId(event.target.value)} className={inputClass}>
              {people.map((entry) => (
                <option key={entry.id} value={entry.id}>{entry.name}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Source reference
            <input value={sourceRef} onChange={(event) => setSourceRef(event.target.value)} required className={inputClass} placeholder="e.g. aristotle-metaphysics-a1-980a" />
          </label>
          <label className={labelClass}>
            Caveat flag
            <select value={caveatFlag} onChange={(event) => setCaveatFlag(event.target.value)} className={inputClass}>
              {CAVEAT_FLAGS.map((flag) => (
                <option key={flag || "none"} value={flag}>{flag || "none (straightforward)"}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Transmission
            <select value={transmission} onChange={(event) => setTransmission(event.target.value)} className={inputClass}>
              {TRANSMISSIONS.map((kind) => (
                <option key={kind || "none"} value={kind}>{kind || "unclassified"}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Rights status
            <select value={rightsStatus} onChange={(event) => setRightsStatus(event.target.value as RightsStatus)} className={inputClass}>
              {RIGHTS.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Difficulty (1–5)
            <input type="number" min={1} max={5} value={difficulty} onChange={(event) => setDifficulty(Number(event.target.value))} className={inputClass} />
          </label>
        </div>
        <label className={labelClass}>
          Caveat (required when a flag is set)
          <textarea value={caveat} onChange={(event) => setCaveat(event.target.value)} rows={2} className={inputClass} placeholder="How this line reached us, and why the wording is disputed." />
        </label>
        <label className={labelClass}>
          In plain English (takeaway)
          <textarea value={takeaway} onChange={(event) => setTakeaway(event.target.value)} rows={2} className={inputClass} placeholder="One durable sentence a player carries away." />
        </label>
        <label className={labelClass}>
          Distractors (comma-separated, 3 names)
          <input value={distractorsText} onChange={(event) => setDistractorsText(event.target.value)} className={inputClass} placeholder="Name One, Name Two, Name Three" />
        </label>
        <fieldset>
          <legend className="font-label text-[11px] uppercase tracking-wider text-outline">Scenarios</legend>
          <div className="mt-2 flex max-h-44 flex-wrap gap-1.5 overflow-auto pr-1">
            {scenarios.map((scenario) => (
              <label key={scenario.id} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-wood px-2.5 py-1 font-label text-[11px] text-faded">
                <input
                  type="checkbox"
                  checked={scenarioIds.includes(scenario.id)}
                  onChange={() => toggleScenario(scenario.id)}
                  className="accent-[#755014]"
                />
                {scenario.title}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="btn-primary">
          Validate &amp; preview
        </button>
        {errors.length > 0 && (
          <ul className="space-y-1 rounded-lg bg-rose-container px-4 py-3 font-body text-sm text-rose" role="alert">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        )}
        {submitted && parsed.success && (
          <p className="rounded-lg bg-green-container px-4 py-3 font-body text-sm text-green" role="status">
            Valid. Copy the snippet, paste it into the scenario&apos;s quote file, and {poolLine}.
          </p>
        )}
      </form>

      <aside className="space-y-4">
        <section className="card p-5" aria-label="Round preview">
          <p className="font-label text-[11px] uppercase tracking-wider text-gold">Preview</p>
          <p className="mt-3 font-body text-lg italic leading-relaxed text-parchment">
            &ldquo;{text.trim() || "Your line will appear here."}&rdquo;
          </p>
          <p className="mt-3 font-label text-xs text-faded">Who said this?</p>
          <ul className="mt-2 space-y-1.5">
            {[person?.name ?? "Speaker", ...splitList(distractorsText).slice(0, 3)].map((option, index) => (
              <li key={index} className={`rounded-lg px-3 py-2 font-body text-sm outline outline-1 ${index === 0 ? "bg-green-container text-green outline-green/40" : "bg-wood/70 text-parchment outline-outline-quiet"}`}>
                {option}
              </li>
            ))}
          </ul>
          {takeaway.trim() && (
            <p className="mt-3 font-body text-sm text-faded">
              <span className="text-gold">In plain English:</span> {takeaway.trim()}
            </p>
          )}
        </section>
        <section className="card p-5" aria-label="Generated snippet">
          <p className="font-label text-[11px] uppercase tracking-wider text-gold">Snippet to paste</p>
          <pre className="mt-2 max-h-80 overflow-auto whitespace-pre rounded-lg bg-ink-deep p-3 font-mono text-[11px] leading-relaxed text-parchment">
            {snippet}
          </pre>
        </section>
      </aside>
    </div>
  );
}
