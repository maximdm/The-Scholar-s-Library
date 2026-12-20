import { z } from "zod";

/** ADR-0013: rights classification is data, never an assumption per author. */
export const RightsStatusSchema = z.enum([
  "public-domain",
  "cleared",
  "excerpt-with-citation",
  "restricted",
]);

/** ADR-0012 / ADR-0015: any line that is not a straightforward firsthand quote is flagged. */
export const CaveatFlagSchema = z.enum([
  "translation",
  "paraphrase",
  "pseudonymous",
  "oral-canon",
  "reported",
  "later-formula",
]);

/** ADR-0025: how the line reached us, authored during source review, never inferred. */
export const TransmissionSchema = z.enum(["direct", "reported", "reconstructed"]);

export const QuestionKindSchema = z.enum([
  "identify-speaker",
  "complete-quote",
  "which-school",
  "which-era",
  "who-belongs",
  "spot-the-fake",
  "which-work",
  "chronology",
  "source-check",
]);

/** ADR-0019: how far afield speaker-round distractors may be drawn. */
export const DistractorModeSchema = z.enum(["shelf", "library", "wild"]);

export const EraIdSchema = z.enum([
  "ancient-greece",
  "rome",
  "asian-thought",
  "long-bridge",
  "medieval",
  "early-modern",
  "enlightenment",
  "existentialist",
  "eastern",
  "modern",
]);

export const RegionIdSchema = z.enum([
  "mediterranean",
  "china",
  "india",
  "persia",
  "central-asia",
  "islamic-golden-age",
  "europe",
  "global",
]);

export const DifficultySchema = z.number().int().min(1).max(5);
export const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const ReviewedAtSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD");
const SourceRefSchema = z.string().min(1);

/* ------------------------------------------------------------------ articles */

export const FrontmatterSchema = z.object({
  slug: SlugSchema,
  kind: z.enum(["thinker", "idea", "school", "work"]),
  title: z.string().min(1),
  summary: z.string().min(1),
  era: EraIdSchema,
  campaignId: SlugSchema.optional(),
  region: RegionIdSchema.optional(),
  place: z.string().optional(),
  country: z.string().length(2).optional(),
  school: z.string().optional(),
  lifespan: z.string().optional(),
  tags: z.array(z.string()).default([]),
  aliases: z.array(z.string()).default([]),
  related: z.array(SlugSchema).default([]),
  deepUnlockedBy: z.array(SlugSchema).default([]),
  rightsStatus: RightsStatusSchema.default("public-domain"),
  verified: z.literal(true),
  sourceRef: SourceRefSchema,
  reviewedAt: ReviewedAtSchema,
});

/* ------------------------------------------------------------------- people */

export const PersonSchema = z.object({
  id: SlugSchema,
  name: z.string().min(1),
  lifespan: z.string().optional(),
  era: EraIdSchema,
  region: RegionIdSchema.optional(),
  school: z.string().optional(),
  aliases: z.array(z.string()).default([]),
  articleSlug: SlugSchema.optional(),
  sourceRef: SourceRefSchema,
  reviewedAt: ReviewedAtSchema,
});

/* -------------------------------------------------------------------- works */

/** Non-person entities referenced by rosters (e.g. Huangdi Neijing is a text). */
export const WorkSchema = z.object({
  id: SlugSchema,
  title: z.string().min(1),
  kind: z.literal("work").default("work"),
  authorIds: z.array(SlugSchema).default([]),
  era: EraIdSchema,
  region: RegionIdSchema.optional(),
  sourceRef: SourceRefSchema,
  reviewedAt: ReviewedAtSchema,
});

/* ------------------------------------------------------------------- quotes */

/**
 * ADR-0015: `verified` is a literal true AND must be backed by `sourceRef` + `reviewedAt`.
 * Any flagged line also needs a human-readable `caveat`. A restricted item cannot be a
 * shipped quote at all; use `RestrictedReferenceSchema` for title-only references.
 */
export const QuoteSchema = z
  .object({
    id: SlugSchema,
    text: z.string().min(1),
    attribution: z.object({
      personId: SlugSchema,
      label: z.string().min(1),
      caveatFlag: CaveatFlagSchema.optional(),
    }),
    sourceRef: SourceRefSchema,
    reviewedAt: ReviewedAtSchema,
    caveat: z.string().min(1).optional(),
    /** One durable idea to carry away from the reveal. Authored, never generated. */
    takeaway: z.string().min(1).optional(),
    /** ADR-0025: transmission evidence for source-check rounds. Absence means unclassified. */
    transmission: TransmissionSchema.optional(),
    rightsStatus: RightsStatusSchema,
    translationYear: z.number().int().optional(),
    jurisdictionNotes: z.string().optional(),
    era: EraIdSchema,
    scenarioIds: z.array(SlugSchema).default([]),
    difficulty: DifficultySchema,
    kinds: z.array(QuestionKindSchema).min(1),
    aliases: z.array(z.string()).default([]),
    distractors: z.array(z.string()).default([]),
    verified: z.literal(true),
    notes: z.string().optional(),
  })
  .superRefine((q, ctx) => {
    if (q.attribution.caveatFlag && !q.caveat) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["caveat"],
        message: `flagged line (${q.attribution.caveatFlag}) requires a caveat`,
      });
    }
    if (q.rightsStatus === "restricted") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rightsStatus"],
        message: "restricted items must not be shipped as quotes",
      });
    }
  });

/** ADR-0012: fakes live only in spot-the-fake pools and never in article quote sets. */
export const FakeItemSchema = z.object({
  id: SlugSchema,
  text: z.string().min(1),
  isFake: z.literal(true),
  explanation: z.string().min(1),
  sourceRef: SourceRefSchema,
  reviewedAt: ReviewedAtSchema,
  rightsStatus: RightsStatusSchema,
  scenarioIds: z.array(SlugSchema).default([]),
});

export const RestrictedReferenceSchema = z.object({
  id: SlugSchema,
  title: z.string().min(1),
  rightsStatus: z.literal("restricted"),
  sourceRef: SourceRefSchema,
  note: z.string().optional(),
});

/* ----------------------------------------------------------------- passages */

export const PassageSchema = z
  .object({
    id: SlugSchema,
    workId: SlugSchema,
    title: z.string().min(1),
    author: z.string().min(1),
    lines: z.array(z.string().min(1)).min(3),
    translation: z.string().optional(),
    translationYear: z.number().int().optional(),
    rightsStatus: RightsStatusSchema,
    sourceRef: SourceRefSchema,
    reviewedAt: ReviewedAtSchema,
    jurisdictionNotes: z.string().optional(),
  })
  .superRefine((p, ctx) => {
    if (p.rightsStatus === "restricted" || p.rightsStatus === "excerpt-with-citation") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rightsStatus"],
        message: "Verse Relay passages accept only public-domain or cleared texts",
      });
    }
  });

/* -------------------------------------------------------------------- graph */

export const GraphNodeSchema = z.object({
  id: SlugSchema,
  kind: z.enum(["thinker", "idea", "school", "work"]),
  label: z.string().min(1),
  slug: SlugSchema.optional(),
});

export const GraphEdgeSchema = z.object({
  source: SlugSchema,
  target: SlugSchema,
  kind: z.enum(["influenced", "opposed", "taught", "wrote", "developed-from", "instance-of"]),
  label: z.string().optional(),
});

/* ------------------------------------------------------------------ finale */

/** ADR-0020: a short, unscored puzzle attached to a scenario. */
export const FinaleKindSchema = z.enum(["sudoku", "matchstick", "lights-out"]);
export const FinaleDefSchema = z.object({
  kind: FinaleKindSchema,
  seed: z.string().default(""),
  config: z.record(z.string(), z.unknown()).optional(),
});

/* ----------------------------------------------------------------- rewards */

/** ADR-0021: one picture card and cosmetic title per scenario. */
export const ScenarioRewardSchema = z
  .object({
    scenarioId: SlugSchema,
    title: z.string().min(1),
    card: z.object({
      imageSrc: z.string().min(1),
      alt: z.string().min(1),
      kind: z.enum(["emblem", "illustration"]),
      credit: z.string().min(1),
      license: z.string().min(1),
      source: z.string().min(1),
      rightsStatus: RightsStatusSchema,
    }),
  })
  .superRefine((reward, ctx) => {
    if (reward.card.rightsStatus === "restricted") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["card", "rightsStatus"],
        message: "restricted art must not be shipped as a reward",
      });
    }
  });

/* ----------------------------------------------------------------- registry */

export const ScenarioDefSchema = z.object({
  id: SlugSchema,
  campaignId: SlugSchema,
  title: z.string().min(1),
  subtitle: z.string().default(""),
  roster: z.array(SlugSchema).min(1),
  quotePool: z.array(SlugSchema).default([]),
  kinds: z.array(QuestionKindSchema).min(1),
  distractorMode: DistractorModeSchema.default("library"),
  rounds: z.number().int().positive(),
  timePerRound: z.number().int().positive(),
  periodStart: z.number().int().optional(),
  periodEnd: z.number().int().optional(),
  hintTokens: z.number().int().nonnegative(),
  unlocks: z.array(SlugSchema).default([]),
  collectibles: z.array(z.string()).default([]),
  finale: FinaleDefSchema.optional(),
  status: z.enum(["implemented", "registered"]),
});

export const CampaignDefSchema = z.object({
  id: SlugSchema,
  title: z.string().min(1),
  periodLabel: z.string().default(""),
  description: z.string().default(""),
});

/* ------------------------------------------------------------------ collage */

export const CollageCardSchema = z
  .object({
    id: SlugSchema,
    text: z.string().min(1),
    kind: z.enum(["thinker", "idea", "word", "fragment", "school", "work", "connector"]),
    sourceRef: SourceRefSchema,
    reviewedAt: ReviewedAtSchema,
    rightsStatus: RightsStatusSchema,
    caveatFlag: CaveatFlagSchema.optional(),
    caveat: z.string().min(1).optional(),
    era: EraIdSchema.optional(),
    school: z.string().optional(),
    href: z.string().min(1).optional(),
    /** Context shown on the back of the card (dates, summary, work title). */
    detail: z.string().min(1).optional(),
    /** Who the line belongs to, when the card text alone does not say (fragments, verse). */
    attribution: z.string().min(1).optional(),
  })
  .superRefine((c, ctx) => {
    if (c.rightsStatus === "restricted") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["rightsStatus"],
        message: "restricted items are excluded from the collage deck",
      });
    }
    if (c.caveatFlag && !c.caveat) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["caveat"],
        message: "flagged card text requires a caveat",
      });
    }
  });
