#!/usr/bin/env node
/**
 * Builds the sectioned poem datasets in content/poems from public-domain
 * Project Gutenberg texts.
 *
 * Usage:
 *   node scripts/build-poems.mjs <source-dir>
 *
 * <source-dir> must contain the plain-text downloads:
 *   pg3160.txt   The Odyssey (Pope, 1725)
 *   pg1001.txt   Divine Comedy: Hell (Longfellow, 1867)
 *   pg1531.txt   Othello (Shakespeare)
 *   pg11000.txt  An Old Babylonian Version of the Gilgamesh Epic (Jastrow & Clay, 1920)
 *   pg2388.txt   The Song Celestial, or Bhagavad Gita (Arnold, 1885)
 *   pg16464.txt  Táin Bó Cúailnge (Dunn, 1914)
 *   pg981.txt    Beowulf (Gummere, 1910)
 *   pg391.txt    The Song of Roland (Scott-Moncrieff, 1919)
 *   pg38468.txt  The Nibelungenlied (Lettsom, revised edition 1901)
 *   pg26.txt     Paradise Lost (Milton, 12-book text)
 *   pg6130.txt   The Iliad (Pope, 1715)
 *   eminescu-third-epistle.html  Third Epistle, tr. Petre Grimm (English Wikisource)
 *
 * The script is offline and deterministic: it only reads those files.
 * Set BUILD_POEMS_ONLY=id,id to rebuild just those poems (their sources must
 * be present; distractor samples for the rest are preserved).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = process.argv[2];
if (!sourceDir) {
  console.error("Usage: node scripts/build-poems.mjs <source-dir>");
  process.exit(1);
}
const outDir = path.join(root, "content", "poems");
fs.mkdirSync(outDir, { recursive: true });

const ROMAN = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
function romanToNumber(roman) {
  let total = 0;
  for (let index = 0; index < roman.length; index += 1) {
    const value = ROMAN[roman[index]];
    const next = ROMAN[roman[index + 1]] ?? 0;
    total += value < next ? -value : value;
  }
  return total;
}

function cleanLine(line) {
  return line
    .replace(/\u00a0/g, " ")
    .replace(/\t/g, " ")
    .replace(/\s+$/, "")
    .trim();
}

function readText(file) {
  const full = path.join(sourceDir, file);
  if (process.env.BUILD_POEMS_ONLY && !fs.existsSync(full)) return [];
  return fs.readFileSync(full, "utf8").replace(/\r\n/g, "\n").split("\n");
}

function readGutenberg(id) {
  const file = path.join(sourceDir, `pg${id}.txt`);
  if (process.env.BUILD_POEMS_ONLY && !fs.existsSync(file)) return [];
  const text = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const start = text.indexOf("*** START OF");
  const end = text.indexOf("*** END OF");
  const from = start >= 0 ? text.indexOf("\n", start) + 1 : 0;
  return text.slice(from, end >= 0 ? end : text.length).split("\n");
}

function summarize(name, sections) {
  const lines = sections.reduce((sum, section) => sum + section.lines.length, 0);
  const sizes = sections.map((section) => section.lines.length);
  console.log(
    `${name}: ${sections.length} sections, ${lines} lines ` +
      `(min ${Math.min(...sizes)}, max ${Math.max(...sizes)})`,
  );
}

/* ------------------------------------------------------------------ Odyssey */

/** Indices of a table-of-contents run of BOOK headings (3+ within 5 lines). */
function contentsHeadingLines(lines) {
  const indexes = [];
  lines.forEach((line, index) => {
    if (/^BOOK [IVXL]+\.?$/.test(line.trim())) indexes.push(index);
  });
  const toc = new Set();
  let run = [];
  for (let cursor = 0; cursor <= indexes.length; cursor += 1) {
    const index = indexes[cursor];
    if (index !== undefined && (run.length === 0 || index - run[run.length - 1] <= 2)) {
      run.push(index);
      continue;
    }
    if (run.length >= 3) for (const entry of run) toc.add(entry);
    run = index !== undefined ? [index] : [];
  }
  return toc;
}

/** Shared by Pope's Odyssey and Dryden's Aeneid: BOOK heading, argument, verse. */
function parseBookVerse(lines, idPrefix) {
  const sections = [];
  const contents = contentsHeadingLines(lines);
  let current = null;
  let skipping = false;
  let gaps = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const raw = lines[index];
    const heading = raw.trim().match(/^BOOK ([IVXL]+)\.?$/);
    if (heading) {
      if (contents.has(index)) continue;
      // A table-of-contents heading has no lines yet and is simply replaced.
      if (current && skipping && current.lines.length) {
        throw new Error(`${current.id}: verse start not found`);
      }
      if (current?.lines.length) sections.push(current);
      const number = romanToNumber(heading[1]);
      current = { id: `${idPrefix}-book-${number}`, title: `Book ${heading[1]}`, lines: [] };
      skipping = true;
      gaps = 0;
      continue;
    }
    if (!current) continue;

    if (skipping) {
      // Front matter is separated by double blank lines. Two gaps always precede
      // the verse: heading→summary (or subtitle) and summary→verse. A gap that
      // opens the ARGUMENT heading itself does not count.
      if (raw.trim() === "" && lines[index + 1]?.trim() === "" && lines[index + 2]?.trim()) {
        if (/^ARGUMENT\.?$/.test(lines[index + 2].trim())) continue;
        gaps += 1;
        if (gaps >= 2) {
          skipping = false;
          index += 1;
        }
      }
      continue;
    }

    const text = cleanLine(raw);
    if (!text) continue;
    if (/^\[.*\]$/.test(text)) continue;
    if (/^\d+$/.test(text)) continue;
    current.lines.push(text);
  }
  if (current && skipping) throw new Error(`${current.id}: verse start not found`);
  if (current?.lines.length) sections.push(current);
  return sections;
}

function parseOdyssey(lines) {
  return parseBookVerse(lines, "odyssey");
}

/* ------------------------------------------------------------------ Inferno */

function parseInferno(lines) {
  const sections = [];
  let current = null;
  for (const raw of lines) {
    const heading = raw.match(/^Inferno: Canto ([IVXL]+)\s*$/);
    if (heading) {
      if (current?.lines.length) sections.push(current);
      const number = romanToNumber(heading[1]);
      current = { id: `inferno-canto-${number}`, title: `Canto ${heading[1]}`, lines: [] };
      continue;
    }
    if (!current) continue;
    const text = cleanLine(raw);
    if (!text) continue;
    current.lines.push(text);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* ------------------------------------------------------------------ Othello */

const SPEAKER = /^[A-Z][A-Z0-9 .'’()-]{1,48}\.?$/;
const DIRECTION = /^(Enter|Exit|Exeunt|Re-enter|Scene|ACT|SCENE)\b/;

function parseOthello(lines) {
  const sections = [];
  let act = "I";
  let current = null;
  let speaking = false;

  for (const raw of lines) {
    const text = cleanLine(raw);
    const actHeading = text.match(/^ACT ([IVXL]+)$/);
    if (actHeading) {
      act = actHeading[1];
      continue;
    }
    const sceneHeading = text.match(/^SCENE ([IVXL]+)\.\s*(.*)$/);
    if (sceneHeading) {
      if (current?.lines.length) sections.push(current);
      current = {
        id: `othello-act-${romanToNumber(act)}-scene-${romanToNumber(sceneHeading[1])}`,
        title: `Act ${act}, Scene ${sceneHeading[1]}`,
        lines: [],
      };
      speaking = false;
      continue;
    }
    if (!current || !text) continue;
    // Only keep lines that follow a speaker label: stage directions never do.
    if (SPEAKER.test(text)) {
      speaking = true;
      continue;
    }
    if (DIRECTION.test(text) || /^\[.*\]$/.test(text)) {
      speaking = false;
      continue;
    }
    if (!speaking) continue;
    if (/^\d+$/.test(text)) continue;
    const line = text.replace(/\[[^\]]*\]/g, "").trim();
    if (line) current.lines.push(line);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* ----------------------------------------------------------------- Gilgamesh */

function parseGilgamesh(lines) {
  const sections = [];
  let tablet = null;
  let inTranslation = false;
  let current = null;

  for (const raw of lines) {
    const text = cleanLine(raw);
    if (/^PENNSYLVANIA TABLET\.?$/.test(text)) {
      tablet = { name: "Pennsylvania Tablet", slug: "pennsylvania" };
      inTranslation = false;
      continue;
    }
    if (/^YALE TABLET\.?$/.test(text)) {
      tablet = { name: "Yale Tablet", slug: "yale" };
      inTranslation = false;
      continue;
    }
    if (/^TRANSLATION\.$/.test(text)) {
      inTranslation = true;
      continue;
    }
    if (/^(TRANSLITERATION|COMMENTARY|NOTES)\b/.test(text)) {
      inTranslation = false;
      current = null;
      continue;
    }
    if (!inTranslation || !tablet) continue;

    const column = text.match(/^Col\. ([IVXL]+)\.$/);
    if (column) {
      if (current?.lines.length) sections.push(current);
      const number = romanToNumber(column[1]);
      current = {
        id: `gilgamesh-${tablet.slug}-column-${number}`,
        title: `${tablet.name}, Column ${column[1]}`,
        lines: [],
      };
      continue;
    }
    if (!current) continue;
    const line = text.replace(/\[\d+\]/g, "").trim();
    if (!line) continue;
    // Editorial gap notices are not verse.
    if (/^\(About .*missing\.\)$/.test(line)) continue;
    if (/^\.{3,}/.test(line)) continue;
    current.lines.push(line);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* ------------------------------------------------------------------- Beowulf */

/** Gummere's verse translation: a Prelude plus Roman-numeral sections I–XLI. */
function parseBeowulf(lines) {
  const sections = [];
  let current = null;

  for (const raw of lines) {
    const text = cleanLine(raw);
    if (text === "PRELUDE OF THE FOUNDER OF THE DANISH HOUSE") {
      if (current?.lines.length) sections.push(current);
      current = { id: "beowulf-prelude", title: "Prelude", lines: [] };
      continue;
    }
    if (/^[IVXL]+$/.test(text)) {
      if (current?.lines.length) sections.push(current);
      current = { id: `beowulf-${text.toLowerCase()}`, title: `Section ${text}`, lines: [] };
      continue;
    }
    if (!current || !text) continue;
    // Endnotes start with a {39a}-style marker; inline markers are mid-line.
    if (/^\{\w+\}/.test(text) || /^Footnotes:?$/.test(text)) break;
    if (/^\[Illustration/.test(text)) continue;
    const line = text
      .replace(/\{\w+\}/g, "")
      .replace(/\[\d+\]/g, "")
      .replace(/[\[\]]/g, "")
      .trim();
    if (line) current.lines.push(line);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* --------------------------------------------------------------------- Táin */

/**
 * Joseph Dunn's 1914 translation. Sections are a Roman numeral line followed
 * by an all-caps title; editorial [W.x], [LL.fo.x] and footnote markers are
 * stripped.
 */
function parseTain(lines) {
  const begin = lines.findIndex((line) => /^Here beginneth/i.test(line.trim()));
  const sections = [];
  let current = null;

  for (let index = begin >= 0 ? begin : 0; index < lines.length; index += 1) {
    const text = cleanLine(lines[index]);
    if (/^[IVXLC]+[a-z]?$/.test(text)) {
      let look = index + 1;
      while (look < lines.length && !cleanLine(lines[look])) look += 1;
      const rawTitle = cleanLine(lines[look]);
      const title = rawTitle.replace(/\[[^\]]*\]/g, "").trim();
      const letters = title.replace(/[^A-Za-z]/g, "");
      const upper = letters.replace(/[^A-Z]/g, "").length;
      const isTitle = letters.length >= 3 && upper / letters.length > 0.7;
      if (look > index && isTitle) {
        if (current?.lines.length) sections.push(current);
        const numeral = text.toLowerCase();
        current = { id: `tain-${numeral}`, title: `${text}. ${title}`, lines: [] };
        index = look;
        continue;
      }
    }
    if (!current) continue;
    if (!text) continue;
    if (/^\[Illustration/.test(text)) continue;
    // Variant-reading notes: "[6-6] H. 2. 17." (single [7] markers can start verse).
    if (/^\[\d+-\d+\]\s/.test(text)) continue;
    const line = text.replace(/\[[^\]]*\]/g, "").trim();
    if (!line) continue;
    // Leftover manuscript sigla from notes without a bracket marker.
    if (/^(H\.|LU\.|YBL\.|Eg\.|Stowe|Rawl\.|F\. ?[ab]\.|B\. ?M\.|Ash\.|Voss\.|Add\.)/.test(line)) continue;
    // Notes that mention a witness mid-line are still notes, not verse.
    if (/(Stowe|LU\.|YBL\.|LL\.|\bEg\.\s*\d|\bH\.\s*\d\.\s*\d)/.test(line)) continue;
    // Other editorial glosses, kept narrow so verse starting "So…" survives.
    if (/^(That is, |I\.e\.|Translating |Reading |See page |Cf\. |Inna,)/.test(line)) continue;
    // Unbalanced brackets are the remains of multi-line editorial notes.
    if (/[\[\]]/.test(line)) continue;
    if (/^[.…]+$/.test(line)) continue;
    current.lines.push(line);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* --------------------------------------------------------------- Mahabharata */

/**
 * Bhagavad Gita from Edwin Arnold's The Song Celestial (1885), a bounded
 * selection of the Mahabharata. Speaker labels are dropped; footnotes end it.
 */
function parseMahabharata(lines) {
  const sections = [];
  const speaker = /^[A-Z][A-Za-z ]{1,30}:\s*$/;
  let current = null;

  for (const raw of lines) {
    const text = cleanLine(raw);
    const heading = text.match(/^CHAPTER ([IVXL]+)\s*$/);
    if (heading) {
      if (current?.lines.length) sections.push(current);
      const number = romanToNumber(heading[1]);
      current = {
        id: `mahabharata-gita-chapter-${number}`,
        title: `Chapter ${heading[1]}`,
        lines: [],
      };
      continue;
    }
    if (!current) continue;
    if (/^\[FN#/.test(text)) {
      sections.push(current);
      current = null;
      break;
    }
    if (!text) continue;
    if (speaker.test(text)) continue;
    if (/^\d+$/.test(text)) continue;
    current.lines.push(
      text
        .replace(/\[FN#\d+\]/g, "")
        .replace(/[\[\]]/g, "")
        .trim(),
    );
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* ------------------------------------------------------------------ Eminescu */

const HTML_ENTITIES = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&quot;": '"',
  "&#039;": "'",
  "&ndash;": "–",
  "&mdash;": "—",
  "&ldquo;": "“",
  "&rdquo;": "”",
  "&lsquo;": "‘",
  "&rsquo;": "’",
};

function decodeEntities(text) {
  let out = text;
  for (const [entity, value] of Object.entries(HTML_ENTITIES)) out = out.split(entity).join(value);
  return out.replace(/&[a-z]+;/g, " ");
}

function chunkSections(lines, size = 24) {
  const sections = [];
  for (let index = 0; index < lines.length; index += size) {
    const chunk = lines.slice(index, index + size);
    sections.push({
      id: `eminescu-letter-iii-lines-${index + 1}-${index + chunk.length}`,
      title: `Lines ${index + 1}–${index + chunk.length}`,
      lines: chunk,
    });
  }
  return sections;
}

/**
 * English Wikisource HTML of the Third Epistle, translated by Petre Grimm
 * (Poems, 1938). Lines are separated by <br> inside transcluded <p> blocks;
 * footnotes start with an up-arrow.
 */
function parseEminescu(lines) {
  if (!lines.length) return [];
  let html = lines.join("\n");
  const start = html.indexOf("THIRD EPISTLE");
  const end = html.indexOf("Retrieved from");
  if (start < 0) throw new Error("eminescu: text not found");
  html = html.slice(start, end >= 0 ? end : html.length);

  const poemLines = [];
  for (const chunk of html.split(/<\/p>/i)) {
    const group = decodeEntities(chunk.replace(/<br[^>]*>/gi, "\n").replace(/<[^>]+>/g, " "))
      .split("\n")
      .map((line) => line.replace(/[ \t]+/g, " ").trim())
      .filter((line) => line && !line.startsWith(".mw-parser-output") && line !== "THIRD EPISTLE");
    for (const line of group) {
      if (/^↑/.test(line)) return chunkSections(poemLines);
      if (/^\d+$/.test(line)) continue;
      poemLines.push(line.replace(/\s*\[\s*\d+\s*\]/g, ""));
    }
  }
  return chunkSections(poemLines);
}

/* ------------------------------------------------------------ Song of Roland */

/**
 * Scott-Moncrieff (1919): laisses headed by a lone Roman numeral, closed by the
 * refrain marker AOI. Front matter before the first laisse is skipped.
 */
function parseRoland(lines) {
  const sections = [];
  let current = null;
  for (const raw of lines) {
    const text = cleanLine(raw);
    if (/^[IVXLCDM]+$/.test(text)) {
      if (current?.lines.length) sections.push(current);
      const number = romanToNumber(text);
      current = { id: `song-of-roland-laisse-${number}`, title: `Laisse ${text}`, lines: [] };
      continue;
    }
    if (!current || !text) continue;
    if (text === "AOI.") continue;
    const line = text.replace(/\s+AOI\.$/, "").trim();
    if (line) current.lines.push(line);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* ---------------------------------------------------------- Nibelungenlied */

/**
 * Lettsom's verse translation (revised edition 1901): thirty-nine Adventures,
 * each a run of four-line stanzas numbered by lone Roman numerals. The printed
 * Contents and the end Notes repeat the adventure headings, so parsing starts
 * at the first bare "FIRST ADVENTURE" and stops at the NOTES heading.
 */
function parseNibelungenlied(lines) {
  const start = lines.findIndex((line) => cleanLine(line) === "FIRST ADVENTURE");
  const sections = [];
  let current = null;
  let counter = 0;
  const titleCase = (value) => {
    const small = new Set(["and", "of", "the", "to", "in", "on", "at", "by"]);
    return value
      .toLowerCase()
      .split(/\s+/)
      .map((word, i) => (i > 0 && small.has(word) ? word : word ? word[0].toUpperCase() + word.slice(1) : word))
      .join(" ");
  };

  for (let index = start >= 0 ? start : 0; index < lines.length; index += 1) {
    const text = cleanLine(lines[index]);
    if (text === "NOTES") break;
    const heading = text.match(/^([A-Z-]+) ADVENTURE(?:\s+(.+))?$/);
    if (heading) {
      if (current?.lines.length) sections.push(current);
      counter += 1;
      let subtitle = heading[2] ?? "";
      if (!subtitle) {
        let look = index + 1;
        while (look < lines.length && !cleanLine(lines[look])) look += 1;
        const candidate = cleanLine(lines[look]);
        if (candidate && !/^[IVXLCDM]+$/.test(candidate) && !/^([A-Z-]+) ADVENTURE/.test(candidate)) {
          subtitle = candidate;
          index = look;
        }
      }
      current = {
        id: `nibelungenlied-adventure-${counter}`,
        title: subtitle ? titleCase(subtitle) : `Adventure ${counter}`,
        lines: [],
      };
      continue;
    }
    if (!current || !text) continue;
    if (/^[IVXLCDM]+$/.test(text)) continue; // stanza number
    if (/^\[Illustration/.test(text)) continue;
    current.lines.push(text);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* ------------------------------------------------------------ Paradise Lost */

/**
 * Project Gutenberg #26 (the 12-book text): books headed "Book I" … "Book XII"
 * (the Contents list is uppercase and does not match). The poem proper ends
 * where the transcriber's notes begin.
 */
function parseParadiseLost(lines) {
  const sections = [];
  let current = null;
  for (const raw of lines) {
    const text = cleanLine(raw);
    if (/^Transcriber/.test(text)) break;
    const heading = text.match(/^Book ([IVXL]+)$/);
    if (heading) {
      if (current?.lines.length) sections.push(current);
      const number = romanToNumber(heading[1]);
      current = { id: `paradise-lost-book-${number}`, title: `Book ${heading[1]}`, lines: [] };
      continue;
    }
    if (!current || !text) continue;
    current.lines.push(text);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* ------------------------------------------------------------------- Iliad */

/**
 * Pope's Iliad (Buckley edition): every book is headed "BOOK N." followed by
 * an ARGUMENT block, a subtitle block and a prose-argument block, then verse.
 * The Contents list repeats the headings (without arguments), so parsing
 * starts at the first heading actually followed by an ARGUMENT, and stops at
 * the Concluding Note. Footnote markers are stripped from verse lines.
 */
function parseIliad(lines) {
  const start = lines.findIndex(
    (line, index) =>
      /^BOOK [IVXLCDM]+\.$/.test(line.trim()) &&
      lines.slice(index, index + 30).some((candidate) => candidate.trim().startsWith("ARGUMENT")),
  );
  const sections = [];
  let current = null;
  let skipBlocks = 0;
  let inSkippedBlock = false;

  for (let index = start >= 0 ? start : 0; index < lines.length; index += 1) {
    const text = cleanLine(lines[index]);
    if (text === "CONCLUDING NOTE.") break;
    const heading = text.match(/^BOOK ([IVXLCDM]+)\.$/);
    if (heading) {
      if (current?.lines.length) sections.push(current);
      const number = romanToNumber(heading[1]);
      current = { id: `iliad-book-${number}`, title: `Book ${heading[1]}`, lines: [] };
      skipBlocks = 3;
      inSkippedBlock = false;
      continue;
    }
    if (!current) continue;
    if (!text) {
      if (inSkippedBlock && skipBlocks > 0) {
        skipBlocks -= 1;
        inSkippedBlock = false;
      }
      continue;
    }
    if (skipBlocks > 0) {
      inSkippedBlock = true;
      continue;
    }
    const line = text.replace(/\[\d+\]/g, "").trim();
    if (line) current.lines.push(line);
  }
  if (current?.lines.length) sections.push(current);
  return sections;
}

/* --------------------------------------------------------------------- main */

const poems = [
  {
    file: "odyssey.json",
    meta: {
      id: "odyssey",
      title: "The Odyssey",
      author: "Homer",
      translator: "Alexander Pope",
      translationYear: 1725,
      rightsStatus: "public-domain",
      sourceRef: "homer-odyssey-pope-1725",
      reviewedAt: "2026-12-17",
    },
    sections: parseOdyssey(readGutenberg(3160)),
  },
  {
    file: "beowulf.json",
    meta: {
      id: "beowulf",
      title: "Beowulf",
      author: "Anonymous",
      translator: "Francis B. Gummere",
      translationYear: 1910,
      rightsStatus: "public-domain",
      sourceRef: "gummere-beowulf-1910",
      reviewedAt: "2026-12-17",
    },
    sections: parseBeowulf(readGutenberg(981)),
  },
  {
    file: "tain-bo-cuailnge.json",
    meta: {
      id: "tain-bo-cuailnge",
      title: "Táin Bó Cúailnge",
      author: "Anonymous",
      translator: "Joseph Dunn",
      translationYear: 1914,
      rightsStatus: "public-domain",
      sourceRef: "dunn-tain-bo-cualnge-1914",
      reviewedAt: "2026-12-17",
    },
    sections: parseTain(readGutenberg(16464)),
  },
  {
    file: "aeneid.json",
    meta: {
      id: "aeneid",
      title: "The Aeneid",
      author: "Virgil",
      translator: "John Dryden",
      translationYear: 1697,
      rightsStatus: "public-domain",
      sourceRef: "virgil-aeneid-dryden-1697",
      reviewedAt: "2026-12-17",
    },
    sections: parseBookVerse(readGutenberg(228), "aeneid"),
  },
  {
    file: "inferno.json",
    meta: {
      id: "inferno",
      title: "Inferno",
      author: "Dante Alighieri",
      translator: "Henry Wadsworth Longfellow",
      translationYear: 1867,
      rightsStatus: "public-domain",
      sourceRef: "dante-inferno-longfellow-1867",
      reviewedAt: "2026-12-17",
    },
    sections: parseInferno(readGutenberg(1001)),
  },
  {
    file: "othello.json",
    meta: {
      id: "othello",
      title: "Othello",
      author: "William Shakespeare",
      rightsStatus: "public-domain",
      sourceRef: "shakespeare-othello-first-folio",
      reviewedAt: "2026-12-17",
    },
    sections: parseOthello(readGutenberg(1531)),
  },
  {
    file: "mahabharata-gita.json",
    meta: {
      id: "mahabharata-gita",
      title: "Mahabharata: Bhagavad Gita",
      author: "Vyasa (traditional)",
      translator: "Sir Edwin Arnold",
      translationYear: 1885,
      rightsStatus: "public-domain",
      sourceRef: "arnold-song-celestial-1885",
      reviewedAt: "2026-12-17",
    },
    sections: parseMahabharata(readGutenberg(2388)),
  },
  {
    file: "eminescu-letter-iii.json",
    meta: {
      id: "eminescu-letter-iii",
      title: "Scrisoarea III (Letter III)",
      author: "Mihai Eminescu",
      translator: "Petre Grimm",
      translationYear: 1938,
      rightsStatus: "public-domain",
      sourceRef: "eminescu-scrisoarea-iii-grimm-1938",
      reviewedAt: "2026-12-17",
    },
    sections: parseEminescu(readText("eminescu-third-epistle.html")),
  },
  {
    file: "song-of-roland.json",
    meta: {
      id: "song-of-roland",
      title: "The Song of Roland",
      author: "Anonymous",
      translator: "C. K. Scott-Moncrieff",
      translationYear: 1919,
      rightsStatus: "public-domain",
      sourceRef: "scott-moncrieff-song-of-roland-1919",
      reviewedAt: "2026-12-22",
    },
    sections: parseRoland(readGutenberg(391)),
  },
  {
    file: "nibelungenlied.json",
    meta: {
      id: "nibelungenlied",
      title: "The Nibelungenlied",
      author: "Anonymous",
      translator: "William Nanson Lettsom",
      translationYear: 1901,
      rightsStatus: "public-domain",
      sourceRef: "lettsom-nibelungenlied-revised-1901",
      reviewedAt: "2026-12-22",
    },
    sections: parseNibelungenlied(readGutenberg(38468)),
  },
  {
    file: "paradise-lost.json",
    meta: {
      id: "paradise-lost",
      title: "Paradise Lost",
      author: "John Milton",
      rightsStatus: "public-domain",
      sourceRef: "milton-paradise-lost-1674",
      reviewedAt: "2026-12-22",
    },
    sections: parseParadiseLost(readGutenberg(26)),
  },
  {
    file: "iliad.json",
    meta: {
      id: "iliad",
      title: "The Iliad",
      author: "Homer",
      translator: "Alexander Pope",
      translationYear: 1715,
      rightsStatus: "public-domain",
      sourceRef: "pope-iliad-1715",
      reviewedAt: "2026-12-22",
    },
    sections: parseIliad(readGutenberg(6130)),
  },
  {
    file: "gilgamesh.json",
    meta: {
      id: "gilgamesh",
      title: "Gilgamesh",
      author: "Anonymous",
      translator: "Morris Jastrow and Albert T. Clay",
      translationYear: 1920,
      rightsStatus: "public-domain",
      sourceRef: "jastrow-clay-gilgamesh-1920",
      reviewedAt: "2026-12-17",
    },
    sections: parseGilgamesh(readGutenberg(11000)),
  },
];

const onlyIds = (process.env.BUILD_POEMS_ONLY ?? "")
  .split(",")
  .map((id) => id.trim())
  .filter(Boolean);
const selectedPoems = onlyIds.length ? poems.filter((poem) => onlyIds.includes(poem.meta.id)) : poems;
if (onlyIds.length && selectedPoems.length !== onlyIds.length) {
  throw new Error(`BUILD_POEMS_ONLY: unknown ids among ${onlyIds.join(", ")}`);
}

for (const poem of selectedPoems) {
  if (!poem.sections.length) throw new Error(`${poem.meta.id}: no sections parsed`);
  for (const section of poem.sections) {
    if (!section.lines.length) throw new Error(`${poem.meta.id}/${section.id}: empty section`);
    for (const line of section.lines) {
      if (/\*\*\* (START|END) OF/.test(line)) {
        throw new Error(`${poem.meta.id}/${section.id}: Gutenberg boilerplate leaked`);
      }
    }
  }
  summarize(poem.meta.id, poem.sections);
  const data = { ...poem.meta, sections: poem.sections };
  fs.writeFileSync(path.join(outDir, poem.file), `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

// Small cross-work sample for "wrong poem" cards; keeps the client from loading
// every full text just to build a five-option round. On a targeted rebuild the
// untouched poems keep their existing samples.
function sampleLines(poem) {
  const all = poem.sections.flatMap((section) => section.lines);
  const lines = [];
  for (let index = 0; index < all.length && lines.length < 60; index += 23) {
    const line = all[index].trim();
    if (line.length < 18 || line.length > 140) continue;
    if (/^[.(\[]/.test(line)) continue;
    lines.push(line);
  }
  return lines;
}

let samples;
if (onlyIds.length) {
  const existingPath = path.join(outDir, "distractors.json");
  const existing = fs.existsSync(existingPath) ? JSON.parse(fs.readFileSync(existingPath, "utf8")) : [];
  const byId = new Map(existing.map((entry) => [entry.poemId, entry]));
  for (const poem of selectedPoems) {
    byId.set(poem.meta.id, { poemId: poem.meta.id, title: poem.meta.title, lines: sampleLines(poem) });
  }
  samples = poems.map((poem) => byId.get(poem.meta.id)).filter(Boolean);
} else {
  samples = poems.map((poem) => ({ poemId: poem.meta.id, title: poem.meta.title, lines: sampleLines(poem) }));
}
fs.writeFileSync(path.join(outDir, "distractors.json"), `${JSON.stringify(samples, null, 2)}\n`, "utf8");
