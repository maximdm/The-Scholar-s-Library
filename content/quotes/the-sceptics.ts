import { QuoteSchema } from "@/lib/content/schema";
import type { Quote } from "@/lib/content/types";

/**
 * Verified quote pool for The Sceptics (docs/PLAN.md §3.9).
 * Public-domain sources only; every line is a translation or a report.
 */
export const theScepticsQuotes: Quote[] = [
  {
    id: "pyrrho-senses-opinions",
    transmission: "reported",
    text: "Neither our senses nor our opinions tell the truth or lie.",
    attribution: { personId: "pyrrho", label: "Pyrrho", caveatFlag: "reported" },
    sourceRef: "diogenes-laertius-ix-61",
    reviewedAt: "2026-12-20",
    caveat: "Reported by Diogenes Laertius IX.61, summarizing Pyrrho through Aristocles. Pyrrho wrote nothing, so even the summary is several removes from him.",
    rightsStatus: "public-domain",
    era: "ancient-greece", scenarioIds: ["the-sceptics"], difficulty: 2,
    kinds: ["identify-speaker"], aliases: ["Pyrrhon", "Pyrrho of Elis"],
    distractors: ["Sextus Empiricus", "Montaigne", "Descartes"], verified: true,
  },
  {
    id: "sextus-equal-argument",
    transmission: "direct",
    text: "To every argument an equal argument is opposed.",
    attribution: { personId: "sextus-empiricus", label: "Sextus Empiricus", caveatFlag: "translation" },
    sourceRef: "sextus-outlines-i-12",
    reviewedAt: "2026-12-20",
    caveat: "Translated from Outlines of Scepticism I.12, where the principle is stated as the starting point of sceptical inquiry.",
    rightsStatus: "public-domain",
    era: "rome", scenarioIds: ["the-sceptics"], difficulty: 1,
    kinds: ["identify-speaker"], aliases: ["Sextus"],
    distractors: ["Pyrrho", "Hume", "Cicero"], verified: true,
  },
  {
    id: "sextus-appear-not-assert",
    transmission: "direct",
    text: "We do not assert how things are; we describe how they appear.",
    attribution: { personId: "sextus-empiricus", label: "Sextus Empiricus", caveatFlag: "translation" },
    sourceRef: "sextus-outlines-i-19",
    reviewedAt: "2026-12-20",
    caveat: "A condensed rendering of Outlines I.19–20: the sceptic assents to what appears and makes no claim about what is.",
    rightsStatus: "public-domain",
    era: "rome", scenarioIds: ["the-sceptics"], difficulty: 3,
    kinds: ["identify-speaker"], aliases: ["Sextus"],
    distractors: ["Pyrrho", "Descartes", "Montaigne"], verified: true,
  },
  {
    id: "sextus-suspend-judgement",
    transmission: "direct",
    text: "When the arguments on both sides balance, suspension of judgement follows.",
    attribution: { personId: "sextus-empiricus", label: "Sextus Empiricus", caveatFlag: "translation" },
    sourceRef: "sextus-outlines-i-26",
    reviewedAt: "2026-12-20",
    caveat: "Translated from Outlines I.26, on the path from equipollence (isostheneia) to suspension (epoche) and tranquillity (ataraxia).",
    rightsStatus: "public-domain",
    era: "rome", scenarioIds: ["the-sceptics"], difficulty: 2,
    kinds: ["identify-speaker"], aliases: ["Sextus"],
    distractors: ["Pyrrho", "Hume", "Cicero"], verified: true,
  },
  {
    id: "sextus-same-appears-differently",
    transmission: "direct",
    text: "The same thing appears differently to different observers.",
    attribution: { personId: "sextus-empiricus", label: "Sextus Empiricus", caveatFlag: "translation" },
    sourceRef: "sextus-outlines-i-32",
    reviewedAt: "2026-12-20",
    caveat: "A condensed rendering of Outlines I.32, the first mode of suspension: the same object appears differently to different animals and people.",
    rightsStatus: "public-domain",
    era: "rome", scenarioIds: ["the-sceptics"], difficulty: 3,
    kinds: ["identify-speaker"], aliases: ["Sextus"],
    distractors: ["Pyrrho", "Hume", "Descartes"], verified: true,
  },
].map((q) => QuoteSchema.parse(q));
