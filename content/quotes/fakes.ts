import { FakeItemSchema } from "@/lib/content/schema";
import type { FakeItem } from "@/lib/content/types";

/**
 * Explicitly fabricated lines for spot-the-fake rounds (ADR-0012).
 * They never appear in the verified quote set or in article quote lists, and
 * each carries the explanation shown on reveal.
 */
export const fakeItems: FakeItem[] = [
  {
    id: "fake-heraclitus-river-of-time",
    text: "The river of time washes away every name.",
    isFake: true,
    explanation:
      "A modern pastiche in the style of the fragments: no ancient source attributes this line to Heraclitus.",
    sourceRef: "editorial note: composed for spot-the-fake",
    reviewedAt: "2026-12-16",
    rightsStatus: "public-domain",
    scenarioIds: ["king-of-elements"],
  },
  {
    id: "fake-avicenna-stars",
    text: "The soul remembers all that the stars have written.",
    isFake: true,
    explanation:
      "Not found in any surviving work of Avicenna; it imitates later Neoplatonic phrasing instead.",
    sourceRef: "editorial note: composed for spot-the-fake",
    reviewedAt: "2026-12-16",
    rightsStatus: "public-domain",
    scenarioIds: ["long-bridge"],
  },
].map((f) => FakeItemSchema.parse(f));
