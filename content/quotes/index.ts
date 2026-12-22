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
import { existenceAndPhenomenologyQuotes } from "./existence-and-phenomenology";
import { structuresAndTheirUndoingQuotes } from "./structures-and-their-undoing";
import { criticalTheoryQuotes } from "./critical-theory";
import { theScepticsQuotes } from "./the-sceptics";
import { theForgottenShelfQuotes } from "./the-forgotten-shelf";
import { thePublicVoiceQuotes } from "./the-public-voice";
import { rewritingTheCanonQuotes } from "./rewriting-the-canon";
import { theStageAndTheSelfQuotes } from "./the-stage-and-the-self";
import { theNovelAsArgumentQuotes } from "./the-novel-as-argument";
import { thePoemThinksQuotes } from "./the-poem-thinks";
import { theLogiciansQuotes } from "./the-logicians";
import { whatIsAFactQuotes } from "./what-is-a-fact";
import { mindsAndMachinesQuotes } from "./minds-and-machines";
import { justicePowerDifferenceQuotes } from "./justice-power-difference";
import { theDecolonialTurnQuotes } from "./the-decolonial-turn";
import { decenteringPhilosophyQuotes } from "./decentering-philosophy";
import { theQuietCenturiesQuotes } from "./the-quiet-centuries";
import { theEmancipatorsQuotes } from "./the-emancipators";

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
  ...existenceAndPhenomenologyQuotes,
  ...structuresAndTheirUndoingQuotes,
  ...criticalTheoryQuotes,
  ...theScepticsQuotes,
  ...theForgottenShelfQuotes,
  ...thePublicVoiceQuotes,
  ...rewritingTheCanonQuotes,
  ...theStageAndTheSelfQuotes,
  ...theNovelAsArgumentQuotes,
  ...thePoemThinksQuotes,
  ...theLogiciansQuotes,
  ...whatIsAFactQuotes,
  ...mindsAndMachinesQuotes,
  ...justicePowerDifferenceQuotes,
  ...theDecolonialTurnQuotes,
  ...decenteringPhilosophyQuotes,
  ...theQuietCenturiesQuotes,
  ...theEmancipatorsQuotes,
];

export { fakeItems } from "./fakes";

export function quotesForScenario(scenarioId: string): Quote[] {
  return allQuotes.filter((q) => q.scenarioIds.includes(scenarioId));
}
