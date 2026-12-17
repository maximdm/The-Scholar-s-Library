import { ScenarioRewardSchema } from "@/lib/content/schema";
import type { ScenarioReward } from "@/lib/content/types";

/**
 * ADR-0021: one picture card and cosmetic title per implemented scenario.
 * Art is project-owned or rights-cleared; placeholders are procedural emblems.
 */
const seeds = [
  {
    scenarioId: "king-of-elements",
    title: "Keeper of the Arche",
    card: {
      imageSrc: "/images/rewards/king-of-elements.svg",
      alt: "A gold water drop enclosed in a circle, above the letter K.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "geometers-court",
    title: "Compass of the Court",
    card: {
      imageSrc: "/images/rewards/geometers-court.svg",
      alt: "A gold compass over a triangle, above the letter G.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "measure-of-the-world",
    title: "Cartographer of the Cosmos",
    card: {
      imageSrc: "/images/rewards/measure-of-the-world.svg",
      alt: "A gold globe with latitude and longitude lines, above the letter M.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "politicizing-philosophizing",
    title: "Voice of the Forum",
    card: {
      imageSrc: "/images/rewards/politicizing-philosophizing.svg",
      alt: "A gold column with a laurel branch, above the letter P.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "hundred-schools",
    title: "Shelf of a Hundred Schools",
    card: {
      imageSrc: "/images/rewards/hundred-schools.svg",
      alt: "Three gold bamboo scrolls fanned open, above the letter H.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "upanishads",
    title: "Reader of the Self",
    card: {
      imageSrc: "/images/rewards/upanishads.svg",
      alt: "A gold oil lamp with concentric circles radiating from its flame.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "long-bridge",
    title: "Bridge Between Worlds",
    card: {
      imageSrc: "/images/rewards/long-bridge.svg",
      alt: "A gold arched bridge over waves, above the letter L.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "the-salon",
    title: "Keeper of the Conversation",
    card: {
      imageSrc: "/images/rewards/the-salon.svg",
      alt: "A gold candle beside a coffee cup and a quill, above the letter S.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "the-empiricists",
    title: "Keeper of Experience",
    card: {
      imageSrc: "/images/rewards/the-empiricists.svg",
      alt: "A gold eye above an open book, above the letter E.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "the-rationalists",
    title: "Keeper of the Clear Idea",
    card: {
      imageSrc: "/images/rewards/the-rationalists.svg",
      alt: "A gold geometric diagram of a circle and triangle, above the letter R.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "faith-power-and-the-city",
    title: "Keeper of the Seal",
    card: {
      imageSrc: "/images/rewards/faith-power-and-the-city.svg",
      alt: "A gold key crossed with a quill inside a seal, above the letter F.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "the-new-heavens",
    title: "Keeper of the Orbits",
    card: {
      imageSrc: "/images/rewards/the-new-heavens.svg",
      alt: "A gold armillary sphere with an orbiting star, above the letter N.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "the-humanists",
    title: "Keeper of the Pen",
    card: {
      imageSrc: "/images/rewards/the-humanists.svg",
      alt: "A gold quill crossing an open book, above the letter H.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "no-europe",
    title: "The Wider Compass",
    card: {
      imageSrc: "/images/rewards/no-europe.svg",
      alt: "A gold compass rose over a domed hall, above the letter N.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "laic-europe",
    title: "Keeper of the Open Lectern",
    card: {
      imageSrc: "/images/rewards/laic-europe.svg",
      alt: "A gold lectern holding an open book, above the letter L.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "christian-philosophers",
    title: "Keeper of the Schools",
    card: {
      imageSrc: "/images/rewards/christian-philosophers.svg",
      alt: "A gold gothic arch over an open book, above the letter C.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
  {
    scenarioId: "morning-of-night",
    title: "Lamp of the Morning",
    card: {
      imageSrc: "/images/rewards/morning-of-night.svg",
      alt: "A gold candle beside an open book, above the letter M.",
      kind: "emblem",
      credit: "Procedural emblem for The Scholar's Library",
      license: "Project-owned",
      source: "The Scholar's Library",
      rightsStatus: "cleared",
    },
  },
];

export const scenarioRewards: ScenarioReward[] = seeds.map((seed) =>
  ScenarioRewardSchema.parse(seed),
);
