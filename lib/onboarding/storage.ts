/**
 * UI preference for first-run onboarding. Deliberately NOT part of
 * ProgressRecord (ADR-0016): it is not progress, unlocks or a score, and
 * losing it only means the tutorial is shown again.
 */
export const TUTORIAL_KEY = "scholars-library:tutorial:v1";

export function hasSeenTutorial(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(TUTORIAL_KEY) === "seen";
  } catch {
    return false;
  }
}

export function markTutorialSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TUTORIAL_KEY, "seen");
  } catch {
    // Private mode or a full quota: the tutorial simply appears next time.
  }
}
