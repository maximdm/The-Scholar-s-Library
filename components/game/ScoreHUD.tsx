import { TimerRing } from "./TimerRing";

export function ScoreHUD({
  title,
  period,
  score,
  streak,
  remaining,
  total,
}: {
  title: string;
  period?: string;
  score: number;
  streak: number;
  remaining: number;
  total: number;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg bg-shelf px-5 py-3 outline outline-1 outline-outline-quiet">
      <div>
        <p className="font-headline text-lg">{title}</p>
        {period && <p className="font-label text-xs uppercase tracking-wider text-outline">{period}</p>}
      </div>
      <div className="flex items-center gap-6 font-label text-sm text-faded">
        <span>Score <strong className="text-parchment">{score}</strong></span>
        <span>Streak <strong className="text-gold">{streak}x</strong></span>
        <TimerRing remaining={remaining} total={total} />
      </div>
    </div>
  );
}
