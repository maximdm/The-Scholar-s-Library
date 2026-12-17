import { z } from "zod";
import { SlugSchema } from "@/lib/content/schema";

/** Sectioned public-domain poems used by the solo next-verse practice. */

export const PoemSectionSchema = z.object({
  id: SlugSchema,
  title: z.string().min(1),
  lines: z.array(z.string().min(1)).min(1),
});

export const PoemSchema = z.object({
  id: SlugSchema,
  title: z.string().min(1),
  author: z.string().min(1),
  translator: z.string().min(1).optional(),
  translationYear: z.number().int().optional(),
  /** Set when the text is not in English (e.g. the Romanian original). */
  language: z.string().min(1).optional(),
  rightsStatus: z.enum(["public-domain", "cleared"]),
  sourceRef: z.string().min(1),
  reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sections: z.array(PoemSectionSchema).min(1),
});

export type PoemSection = z.infer<typeof PoemSectionSchema>;
export type Poem = z.infer<typeof PoemSchema>;
