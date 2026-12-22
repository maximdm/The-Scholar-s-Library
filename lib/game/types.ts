/** Pure, UI-agnostic game state (ADR-0006). Actions always carry a roundId for idempotency. */

export type Phase = "answering" | "revealed" | "finished";

export type RoundKind =
  | "identify-speaker"
  | "spot-the-fake"
  | "source-check"
  | "which-school"
  | "which-era"
  | "who-belongs"
  | "chronology";

export interface RoundView {
  roundId: string;
  index: number;
  total: number;
  quoteId: string;
  text: string;
  /** Defaults to "Who said this?" when omitted. */
  prompt?: string;
  kind?: RoundKind;
  /** Render the text without quotation marks (fakes and trivia prompts). */
  plain?: boolean;
  /** Staged clues for a clue-ladder round, hardest first. */
  clues?: string[];
  /** A true fact about the answer, revealed by the Hint action. */
  hint?: string;
  options: string[];
  correctIndex: number;
  caveat?: string;
  /** How the line reached us, when the source was flagged (ADR-0012). */
  sourceFlag?: { label: string; note: string };
  /** One durable idea to carry away from the reveal. */
  takeaway?: string;
  /** Post-reveal notes for tempting wrong options, e.g. what the library files under them. */
  contrasts?: { label: string; note: string }[];
  /** Compact biographical facts shown with the reveal. */
  facts?: string;
  sourceRef?: string;
  /** Optional immediate reading link shown with the reveal (set server-side). */
  readingHref?: string;
  readingTitle?: string;
}

/** Handed from the quiz step to the finale/summary step (ADR-0020). */
export interface QuizSummary {
  stars: 0 | 1 | 2 | 3;
  score: number;
  bestStreak: number;
  results: RoundResult[];
  rounds: RoundView[];
}

export interface RoundResult {
  roundId: string;
  correct: boolean;
  answered: boolean;
  chosenIndex: number | null;
  points: number;
  elapsedMs: number;
  hintUsed: boolean;
}

export interface GameState {
  rounds: RoundView[];
  currentIndex: number;
  phase: Phase;
  score: number;
  streak: number;
  bestStreak: number;
  hintTokens: number;
  /** Any hint this round (drives the scoring penalty). */
  hintUsedOnRound: boolean;
  /** The 50/50 elimination was used this round. */
  fiftyUsedOnRound: boolean;
  /** The real Hint was used this round. */
  clueUsedOnRound: boolean;
  hintRemovedOptions: number[];
  revealedHintClues: string[];
  selectedIndex: number | null;
  results: RoundResult[];
}

export type GameAction =
  | { type: "ANSWER"; roundId: string; optionIndex: number; elapsedMs: number; revealedClues?: number }
  | { type: "USE_HINT"; roundId: string }
  | { type: "USE_CLUE"; roundId: string }
  | { type: "SKIP"; roundId: string }
  | { type: "ROUND_TIMEOUT"; roundId: string }
  | { type: "NEXT"; roundId: string }
  | { type: "RESTART"; rounds: RoundView[]; hintTokens: number };

export function currentRound(state: GameState): RoundView | undefined {
  return state.rounds[state.currentIndex];
}

export function maxScore(rounds: RoundView[]): number {
  return rounds.length * (100 + 60) * 1.5;
}

export function starsFor(score: number, rounds: RoundView[]): 0 | 1 | 2 | 3 {
  const ratio = maxScore(rounds) === 0 ? 0 : score / maxScore(rounds);
  if (ratio >= 0.85) return 3;
  if (ratio >= 0.6) return 2;
  if (ratio >= 0.35) return 1;
  return 0;
}
