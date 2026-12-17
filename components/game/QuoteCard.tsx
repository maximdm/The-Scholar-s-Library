import type { ReactNode } from "react";

export function QuoteCard({
  text,
  prompt,
  footer,
  plain = false,
}: {
  text: string;
  prompt: string;
  footer?: ReactNode;
  /** Renders the text without quotation marks (e.g. a forgery-hunt prompt). */
  plain?: boolean;
}) {
  return (
    <section className="card quote-mark relative px-5 py-8 text-center sm:px-8 sm:py-10">
      <p className="font-label text-[11px] uppercase tracking-[0.2em] text-gold">{prompt}</p>
      <div className="rule-grow mx-auto mt-4 h-px w-14 bg-gold-leaf" aria-hidden="true" />
      {plain ? (
        <p className="mt-6 text-balance font-body text-lg leading-relaxed text-parchment sm:text-xl">
          {text}
        </p>
      ) : (
        <blockquote className="mt-6 text-balance font-body text-xl italic leading-relaxed text-parchment sm:text-2xl md:text-3xl">
          &ldquo;{text}&rdquo;
        </blockquote>
      )}
      {footer && <div className="mt-6">{footer}</div>}
    </section>
  );
}
