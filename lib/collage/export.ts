import type { CollageCard } from "@/lib/content/types";
import type { PlacedCard } from "./state";

export interface CollageExport {
  title: string;
  placed: PlacedCard[];
  line: string[];
  cardsById: Map<string, CollageCard>;
}

function sources(exportData: CollageExport): CollageCard[] {
  const ids = [...exportData.line, ...exportData.placed.map((p) => p.cardId)]
    .filter((id, index, all) => all.indexOf(id) === index);
  return ids
    .map((id) => exportData.cardsById.get(id))
    .filter((card): card is CollageCard => Boolean(card));
}

/** Markdown/plain text: assembled line + numbered source list with rights status (ADR-0013). */
export function toMarkdown(data: CollageExport): string {
  const words = data.line.map((id) => data.cardsById.get(id)?.text ?? id);
  const list = sources(data);
  const lines = [
    `# ${data.title}`,
    "",
    words.length > 0 ? words.join(" ") : "(no cards in the line yet)",
    "",
    "## Sources",
    "",
  ];
  if (list.length === 0) lines.push("(none)");
  list.forEach((card, i) => {
    lines.push(`${i + 1}. ${card.text} — ${card.sourceRef} (${card.rightsStatus})`);
    if (card.caveat) lines.push(`   ${card.caveat}`);
  });
  lines.push("", "Composed in The Scholar's Library · The Collage Desk");
  return lines.join("\n");
}

/** Reading notes: the attributed line plus a per-card context list for study or class use. */
export function toReadingNotes(data: CollageExport): string {
  const lines = [`# ${data.title}`, "", "## The line, attributed", ""];
  if (data.line.length === 0) {
    lines.push("(no cards in the line yet)");
  } else {
    for (const id of data.line) {
      const card = data.cardsById.get(id);
      if (!card) {
        lines.push(`- ${id}`);
        continue;
      }
      lines.push(`- ${card.attribution ? `${card.attribution}: ` : ""}“${card.text}”`);
    }
  }
  lines.push("", "## Notes on the cards", "");
  const list = sources(data);
  if (list.length === 0) lines.push("(none)");
  list.forEach((card, i) => {
    lines.push(`### ${i + 1}. ${card.attribution ?? card.text}`, "");
    lines.push(`- Kind: ${card.kind}`);
    if (card.detail) lines.push(`- Context: ${card.detail}`);
    if (card.era) lines.push(`- Era: ${card.era}`);
    if (card.school) lines.push(`- School: ${card.school}`);
    lines.push(`- Source: ${card.sourceRef} (${card.rightsStatus})`);
    if (card.caveat) lines.push(`- Caveat: ${card.caveat}`);
    lines.push("");
  });
  lines.push("Composed in The Scholar's Library · The Collage Desk");
  return lines.join("\n");
}

/** SVG image export of the arrangement, with the assembled line and the full source list. */
export function toSvg(data: CollageExport): string {
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const width = 960;
  const sourceList = sources(data);
  const height = Math.max(620, 578 + sourceList.length * 16 + 12);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="#16130e"/>`,
    `<text x="48" y="56" fill="#e8c176" font-family="Georgia, serif" font-size="26">${esc(data.title)}</text>`,
    `<line x1="48" y1="72" x2="160" y2="72" stroke="#c8a45c" stroke-width="2"/>`,
  ];

  for (const placed of data.placed) {
    const card = data.cardsById.get(placed.cardId);
    if (!card) continue;
    const x = Math.max(12, Math.min(width - 220, placed.x));
    const y = Math.max(90, Math.min(height - 200, placed.y));
    const text = card.text.length > 34 ? `${card.text.slice(0, 31)}…` : card.text;
    parts.push(`<g transform="rotate(${placed.rotation} ${x + 100} ${y + 30})">`);
    parts.push(`<rect x="${x}" y="${y}" width="196" height="72" rx="8" fill="#221f1a" stroke="#4d4639"/>`);
    parts.push(`<text x="${x + 12}" y="${y + 30}" fill="#e9e1d8" font-family="Georgia, serif" font-size="14">${esc(text)}</text>`);
    parts.push(`<text x="${x + 12}" y="${y + 55}" fill="#9a8f80" font-family="Arial, sans-serif" font-size="10">${esc(card.sourceRef.slice(0, 28))}</text>`);
    parts.push("</g>");
  }

  const words = data.line.map((id) => data.cardsById.get(id)?.text ?? id).join(" ");
  const lineText = words.length > 110 ? `${words.slice(0, 107)}…` : words;
  parts.push(`<text x="48" y="520" fill="#e9e1d8" font-family="Georgia, serif" font-size="18" font-style="italic">${esc(lineText || "—")}</text>`);
  parts.push(`<text x="48" y="558" fill="#9a8f80" font-family="Arial, sans-serif" font-size="12">Sources:</text>`);
  sourceList.forEach((card, i) => {
    parts.push(`<text x="48" y="${578 + i * 16}" fill="#9a8f80" font-family="Arial, sans-serif" font-size="11">${esc(`${i + 1}. ${card.sourceRef} (${card.rightsStatus})`)}</text>`);
  });
  parts.push("</svg>");
  return parts.join("\n");
}
