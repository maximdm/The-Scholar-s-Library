/** Decorative gold rule used between sections. Purely visual. */
export function Ornament({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden="true" className={`flex items-center justify-center gap-3 ${className}`}>
      <span className="h-px w-12 bg-gold-leaf/40" />
      <span className="font-headline text-sm text-gold/80">✦</span>
      <span className="h-px w-12 bg-gold-leaf/40" />
    </div>
  );
}
