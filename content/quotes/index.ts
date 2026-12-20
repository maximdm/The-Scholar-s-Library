import type { Quote } from "@/lib/content/types";
import { kingOfElementsQuotes } from "./king-of-elements";
import { geometersCourtQuotes } from "./geometers-court";
import { measureOfTheWorldQuotes } from "./measure-of-the-world";
import { politicizingPhilosophizingQuotes } from "./politicizing-philosophizing";
import { upanishadsQuotes } from "./upanishads";
import { hundredSchoolsQuotes } from "./hundred-schools";
import { longBridgeQuotes } from "./long-bridge";
import { morningOfNightQuotes } from "./morning-of-night";
import { christianPhilosophersQuotes } from "./christian-philosophers";
import { laicEuropeQuotes } from "./laic-europe";
import { noEuropeQuotes } from "./no-europe";
import { theHumanistsQuotes } from "./the-humanists";
import { theNewHeavensQuotes } from "./the-new-heavens";
import { faithPowerAndTheCityQuotes } from "./faith-power-and-the-city";
import { theRationalistsQuotes } from "./the-rationalists";
import { theEmpiricistsQuotes } from "./the-empiricists";
import { theSalonQuotes } from "./the-salon";
import { theCriticalTurnQuotes } from "./the-critical-turn";
import { germanIdealismQuotes } from "./german-idealism";
import { mastersOfSuspicionQuotes } from "./masters-of-suspicion";
import { usefulMindsQuotes } from "./useful-minds";
import { theLinguisticTurnQuotes } from "./the-linguistic-turn";
import { theScepticsQuotes } from "./the-sceptics";
import { theForgottenShelfQuotes } from "./the-forgotten-shelf";
import { mindsAndMachinesQuotes } from "./minds-and-machines";
import { justicePowerDifferenceQuotes } from "./justice-power-difference";
import { theDecolonialTurnQuotes } from "./the-decolonial-turn";
import { decenteringPhilosophyQuotes } from "./decentering-philosophy";

/** All shipped quotes. Content-integrity tests validate this aggregate. */
export const allQuotes: Quote[] = [
  ...kingOfElementsQuotes,
  ...geometersCourtQuotes,
  ...measureOfTheWorldQuotes,
  ...politicizingPhilosophizingQuotes,
  ...upanishadsQuotes,
  ...hundredSchoolsQuotes,
  ...longBridgeQuotes,
  ...morningOfNightQuotes,
  ...christianPhilosophersQuotes,
  ...laicEuropeQuotes,
  ...noEuropeQuotes,
  ...theHumanistsQuotes,
  ...theNewHeavensQuotes,
  ...faithPowerAndTheCityQuotes,
  ...theRationalistsQuotes,
  ...theEmpiricistsQuotes,
  ...theSalonQuotes,
  ...theCriticalTurnQuotes,
  ...germanIdealismQuotes,
  ...mastersOfSuspicionQuotes,
  ...usefulMindsQuotes,
  ...theLinguisticTurnQuotes,
  ...theScepticsQuotes,
  ...theForgottenShelfQuotes,
  ...mindsAndMachinesQuotes,
  ...justicePowerDifferenceQuotes,
  ...theDecolonialTurnQuotes,
  ...decenteringPhilosophyQuotes,
];

export { fakeItems } from "./fakes";

export function quotesForScenario(scenarioId: string): Quote[] {
  return allQuotes.filter((q) => q.scenarioIds.includes(scenarioId));
}
