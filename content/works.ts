import { WorkSchema } from "@/lib/content/schema";
import type { Work } from "@/lib/content/types";

/** Non-person entities that appear in scenario rosters. */
export const works: Work[] = [
  {
    id: "huangdi-neijing",
    title: "Huangdi Neijing (Inner Canon)",
    era: "asian-thought",
    region: "china",
    sourceRef: "huangdi-neijing-su-wen",
    reviewedAt: "2026-12-16",
  },
].map((w) => WorkSchema.parse(w));

export function getWork(id: string): Work | undefined {
  return works.find((w) => w.id === id);
}
