/** Answer normalisation; transliteration variants are data in `aliases` (ADR-0012). */

export function normalizeAnswer(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesAccepted(
  input: string,
  acceptedLabel: string,
  aliases: string[] = [],
): boolean {
  const target = normalizeAnswer(input);
  if (!target) return false;
  return [acceptedLabel, ...aliases].some((candidate) => normalizeAnswer(candidate) === target);
}
