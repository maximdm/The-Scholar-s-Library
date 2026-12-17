"use client";

import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { loadProgress } from "@/lib/progress/storage";

/**
 * ADR-0009 hybrid access: deep notes are gated by the versioned progress record.
 * `blockId` is the article slug stored by `grantUnlocks` (ADR-0016).
 */
export function ScholarsNotes({
  blockId,
  scenario,
  children,
}: {
  blockId: string;
  scenario: string;
  children: ReactNode;
}) {
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    const progress = loadProgress();
    setUnlocked(progress?.unlockedDeepBlocks.includes(blockId) ?? false);
  }, [blockId]);

  if (unlocked) {
    return (
      <section className="my-8 rounded-lg bg-desk p-6 outline outline-1 outline-gold-leaf/40">
        <p className="font-label text-xs uppercase tracking-wider text-gold">Scholar&apos;s notes · unlocked</p>
        <div className="mt-3 font-body text-base leading-[1.8] text-parchment [&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </div>
      </section>
    );
  }

  return (
    <aside className="my-8 rounded-lg bg-ink-deep p-5 outline outline-1 outline-gold-leaf/40">
      <p className="font-label text-xs uppercase tracking-wider text-gold">Scholar&apos;s notes · locked</p>
      <p className="mt-2 font-body text-sm leading-relaxed text-faded">
        The full quote set, source-by-source commentary and timeline for this entry unlock at two
        stars in {scenario}.
      </p>
      <p className="mt-3 font-label text-xs text-outline">Saved in this browser</p>
    </aside>
  );
}
