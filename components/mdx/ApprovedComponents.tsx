import type { ReactNode } from "react";
import { ScholarsNotes } from "./ScholarsNotes";

/**
 * The only components an MDX article may import (ADR-0007 / ADR-0012 / ADR-0013).
 * Anything not listed here is intentionally unavailable to content authors.
 */

export function PullQuote({ children }: { children: ReactNode }) {
  return (
    <blockquote className="my-8 border-l-2 border-gold pl-6 font-body text-xl italic leading-relaxed text-parchment">
      {children}
    </blockquote>
  );
}

export function DefinitionCard({ term, children }: { term: string; children: ReactNode }) {
  return (
    <aside className="my-6 rounded-lg bg-desk p-5 outline outline-1 outline-outline-quiet">
      <p className="font-label text-xs uppercase tracking-wider text-gold">{term}</p>
      <div className="mt-2 font-body text-base leading-relaxed text-faded">{children}</div>
    </aside>
  );
}

export function SourceNote({
  status,
  sourceRef,
  children,
}: {
  status: string;
  sourceRef: string;
  children: ReactNode;
}) {
  return (
    <aside className="my-6 rounded-lg bg-ink-deep p-4 outline outline-1 outline-outline-quiet">
      <p className="font-label text-xs uppercase tracking-wider text-faded">
        Source note · {status} · {sourceRef}
      </p>
      <div className="mt-2 font-body text-sm leading-relaxed text-faded">{children}</div>
    </aside>
  );
}

export function VerifiedBadge() {
  return (
    <span className="inline-block rounded-full bg-gold-leaf/20 px-3 py-1 font-label text-xs uppercase tracking-wider text-gold">
      Verified attribution
    </span>
  );
}

export function RightsNote({ status }: { status: string }) {
  return (
    <p className="my-4 font-label text-xs uppercase tracking-wider text-outline">
      Rights status: {status}
    </p>
  );
}

/**
 * MDX v6 (the RCE-hardened `next-mdx-remote` release) restricts JS-expression
 * attributes, so articles pass a plain comma-separated string instead of an array.
 */
export function SeeAlso({ slugs }: { slugs?: string | string[] }) {
  const values = Array.isArray(slugs)
    ? slugs
    : (slugs ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return (
    <div className="my-6 flex flex-wrap gap-2">
      {values.map((slug) => (
        <span key={slug} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">
          {slug}
        </span>
      ))}
    </div>
  );
}

export function UnlockPanel({ scenario, children }: { scenario: string; children: ReactNode }) {
  return (
    <aside className="my-8 rounded-lg bg-ink-deep p-5 outline outline-1 outline-gold-leaf/40">
      <p className="font-label text-xs uppercase tracking-wider text-gold">Scholar&apos;s notes · locked</p>
      <div className="mt-2 font-body text-sm leading-relaxed text-faded">{children}</div>
      <p className="mt-3 font-label text-xs text-outline">Unlock via {scenario}</p>
    </aside>
  );
}

export const approvedMdxComponents = {
  PullQuote,
  DefinitionCard,
  SourceNote,
  VerifiedBadge,
  RightsNote,
  SeeAlso,
  UnlockPanel,
  ScholarsNotes,
};
