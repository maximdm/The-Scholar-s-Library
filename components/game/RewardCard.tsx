import type { ScenarioReward } from "@/lib/content/types";

/** ADR-0021: a scenario's picture card, earned or still locked, as a paper slip. */
export function RewardCard({
  reward,
  earned,
  lockedLabel,
}: {
  reward: ScenarioReward;
  earned: boolean;
  lockedLabel: string;
}) {
  return (
    <figure
      className={`paper-torn flex items-stretch overflow-hidden outline outline-1 ${
        earned
          ? "bg-sand text-parchment outline-gold-leaf/50"
          : "bg-shelf text-faded outline-outline-quiet"
      }`}
    >
      {/* Static project-owned SVG; next/image would need SVG handling for no gain. */}
      <img
        src={reward.card.imageSrc}
        alt={earned ? reward.card.alt : ""}
        aria-hidden={earned ? undefined : true}
        width={640}
        height={480}
        className={`h-24 w-24 shrink-0 object-cover sm:h-28 sm:w-32 ${
          earned ? "" : "opacity-60 grayscale"
        }`}
      />
      <figcaption className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-4 py-3">
        <p
          className={`font-label text-[10px] uppercase tracking-wider ${
            earned ? "text-faded" : "text-gold"
          }`}
        >
          {earned ? "Card earned" : "Card locked"}
        </p>
        <p className="truncate font-headline text-base text-parchment">
          {earned ? reward.title : lockedLabel}
        </p>
        <p className={`font-label text-[10px] ${earned ? "text-faded" : "text-outline"}`}>
          {earned ? reward.card.credit : "Finish the finale to add this card to your cabinet."}
        </p>
      </figcaption>
    </figure>
  );
}
