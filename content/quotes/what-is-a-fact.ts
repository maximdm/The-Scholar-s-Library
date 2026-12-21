import { QuoteSchema } from "@/lib/content/schema";
import type { Quote } from "@/lib/content/types";

/**
 * Verified quote pool for What Is a Fact? (docs/PLAN.md §3.9).
 * Three entries reuse quotes already shipped in other scenarios.
 */
export const whatIsAFactQuotes: Quote[] = [
  {
    id: "kant-empty-blind",
    transmission: "direct",
    text: "Thoughts without content are empty, intuitions without concepts are blind.",
    attribution: { personId: "kant", label: "Immanuel Kant", caveatFlag: "translation" },
    sourceRef: "kant-critique-of-pure-reason-a51-b75",
    reviewedAt: "2026-12-21",
    caveat: "Translated from the Critique of Pure Reason (A51/B75). Neither senses alone nor concepts alone yield knowledge; experience needs both.",
    rightsStatus: "public-domain",
    era: "enlightenment", scenarioIds: ["what-is-a-fact"], difficulty: 3,
    kinds: ["identify-speaker"], aliases: ["Kant"],
    distractors: ["David Hume", "Pierre Duhem", "Henri Poincaré"], verified: true,
  },
  {
    id: "duhem-holism",
    transmission: "reconstructed",
    text: "An experiment in physics can never condemn an isolated hypothesis, only a whole theoretical group.",
    attribution: { personId: "duhem", label: "Pierre Duhem", caveatFlag: "paraphrase" },
    sourceRef: "duhem-the-aim-and-structure-of-physical-theory",
    reviewedAt: "2026-12-21",
    caveat: "A close paraphrase of Duhem's holistic thesis in The Aim and Structure of Physical Theory (1906): tests meet a network of assumptions, not a single statement, so no experiment decides alone.",
    rightsStatus: "public-domain",
    era: "modern", scenarioIds: ["what-is-a-fact"], difficulty: 5,
    kinds: ["identify-speaker"], aliases: ["Pierre Maurice Marie Duhem"],
    distractors: ["Henri Poincaré", "Karl Popper", "Thomas Kuhn"], verified: true,
  },
  {
    id: "poincare-house-stones",
    transmission: "direct",
    text: "Science is built up with facts, as a house is with stones. But a collection of facts is no more a science than a heap of stones is a house.",
    attribution: { personId: "poincare", label: "Henri Poincaré", caveatFlag: "translation" },
    sourceRef: "poincare-science-and-hypothesis",
    reviewedAt: "2026-12-21",
    caveat: "Translated from Science and Hypothesis (1902). The house needs arrangement, and Poincaré argues that arrangement always involves conventions or hypotheses.",
    rightsStatus: "public-domain",
    era: "modern", scenarioIds: ["what-is-a-fact"], difficulty: 2,
    kinds: ["identify-speaker"], aliases: ["Jules Henri Poincaré"],
    distractors: ["Pierre Duhem", "Karl Popper", "Francis Bacon"], verified: true,
  },
  {
    id: "popper-falsifiability",
    transmission: "direct",
    text: "The criterion of the scientific status of a theory is its falsifiability.",
    attribution: { personId: "popper", label: "Karl Popper" },
    sourceRef: "popper-conjectures-and-refutations",
    reviewedAt: "2026-12-21",
    caveat: "A compressed statement of Popper's demarcation criterion (Conjectures and Refutations, 1963). It is a criterion for calling a theory scientific, not for calling a theory true.",
    rightsStatus: "excerpt-with-citation",
    era: "modern", scenarioIds: ["what-is-a-fact"], difficulty: 2,
    kinds: ["identify-speaker"], aliases: ["Sir Karl Popper"],
    distractors: ["Thomas Kuhn", "Imre Lakatos", "Paul Feyerabend"], verified: true,
  },
  {
    id: "kuhn-normal-science",
    transmission: "direct",
    text: "Normal science does not aim at novelties of fact or theory.",
    attribution: { personId: "kuhn", label: "Thomas Kuhn" },
    sourceRef: "kuhn-the-structure-of-scientific-revolutions",
    reviewedAt: "2026-12-21",
    caveat: "From The Structure of Scientific Revolutions (1962). Normal science works inside a paradigm, solving puzzles; novelty appears when the paradigm is in crisis, not because it is aimed for.",
    rightsStatus: "excerpt-with-citation",
    era: "modern", scenarioIds: ["what-is-a-fact"], difficulty: 3,
    kinds: ["identify-speaker"], aliases: ["Thomas S. Kuhn"],
    distractors: ["Karl Popper", "Imre Lakatos", "Pierre Duhem"], verified: true,
  },
].map((q) => QuoteSchema.parse(q));
