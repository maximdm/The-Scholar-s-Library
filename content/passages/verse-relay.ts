import { PassageSchema } from "@/lib/realtime/contract";
import type { RelayPassage } from "@/lib/realtime/contract";

/**
 * ADR-0013: Verse Relay passage packs accept only `public-domain` or `cleared` texts.
 * All entries below are public-domain originals or public-domain translations, with the
 * edition/translation year recorded. Modern copyrighted works are deliberately excluded.
 */
export const relayPassages: RelayPassage[] = [
  {
    id: "passage-inferno-i", workId: "inferno", title: "Inferno, Canto I", author: "Dante Alighieri",
    lines: [
      "Midway upon the journey of our life",
      "I found myself within a forest dark,",
      "For the straightforward pathway had been lost.",
    ],
    translation: "Henry Wadsworth Longfellow", translationYear: 1867,
    rightsStatus: "public-domain", sourceRef: "dante-inferno-i-longfellow-1867", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-othello-jealousy", workId: "othello", title: "Othello, Act III", author: "William Shakespeare",
    lines: [
      "O, beware, my lord, of jealousy;",
      "It is the green-eyed monster which doth mock",
      "The meat it feeds on.",
    ],
    rightsStatus: "public-domain", sourceRef: "shakespeare-othello-iii-3-first-folio", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-paradise-lost-i", workId: "paradise-lost", title: "Paradise Lost, Book I", author: "John Milton",
    lines: [
      "Of Man's First Disobedience, and the Fruit",
      "Of that Forbidden Tree, whose mortal taste",
      "Brought Death into the World, and all our woe,",
    ],
    rightsStatus: "public-domain", sourceRef: "milton-paradise-lost-i-1667", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-ancient-mariner", workId: "ancient-mariner", title: "The Rime of the Ancient Mariner", author: "Samuel Taylor Coleridge",
    lines: [
      "It is an ancient Mariner,",
      "And he stoppeth one of three.",
      "'By thy long grey beard and glittering eye,",
    ],
    rightsStatus: "public-domain", sourceRef: "coleridge-ancient-mariner-1798", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-ozymandias", workId: "ozymandias", title: "Ozymandias", author: "Percy Bysshe Shelley",
    lines: [
      "I met a traveller from an antique land",
      "Who said: Two vast and trunkless legs of stone",
      "Stand in the desert.",
    ],
    rightsStatus: "public-domain", sourceRef: "shelley-ozymandias-1818", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-the-raven", workId: "the-raven", title: "The Raven", author: "Edgar Allan Poe",
    lines: [
      "Once upon a midnight dreary, while I pondered, weak and weary,",
      "Over many a quaint and curious volume of forgotten lore—",
      "While I nodded, nearly napping, suddenly there came a tapping,",
    ],
    rightsStatus: "public-domain", sourceRef: "poe-the-raven-1845", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-hamlet-soliloquy", workId: "hamlet", title: "Hamlet, Act III", author: "William Shakespeare",
    lines: [
      "To be, or not to be, that is the question:",
      "Whether 'tis nobler in the mind to suffer",
      "The slings and arrows of outrageous fortune,",
    ],
    rightsStatus: "public-domain", sourceRef: "shakespeare-hamlet-iii-1", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-odyssey-i", workId: "odyssey", title: "Odyssey, Book I", author: "Homer",
    lines: [
      "The man for wisdom's various arts renown'd,",
      "Long exercised in woes, O Muse! resound;",
      "Who, when his arms had wrought the destined fall",
    ],
    translation: "Alexander Pope", translationYear: 1725,
    rightsStatus: "public-domain", sourceRef: "homer-odyssey-i-pope-1725", reviewedAt: "2026-12-16",
    jurisdictionNotes: "Pope's 18th-century translation is public domain; check modern editions separately.",
  },
].map((p) => PassageSchema.parse(p));
