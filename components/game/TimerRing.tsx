import { ANTIQUE_GOLD, OUTLINE_QUIET } from "@/lib/design/tokens";

export function TimerRing({ remaining, total }: { remaining: number; total: number }) {
  const pct = total <= 0 ? 0 : Math.max(0, Math.min(1, remaining / total));
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative h-14 w-14" role="timer" aria-label={`${Math.ceil(remaining / 1000)} seconds remaining`}>
      <svg viewBox="0 0 48 48" className="h-14 w-14 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={radius} fill="none" stroke={OUTLINE_QUIET} strokeWidth="3" />
        <circle
          cx="24" cy="24" r={radius} fill="none" stroke={ANTIQUE_GOLD} strokeWidth="3"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - pct)}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-label text-xs text-parchment">
        {Math.ceil(remaining / 1000)}
      </span>
    </div>
  );
}
