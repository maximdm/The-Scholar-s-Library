import { describe, expect, it } from "vitest";
import odyssey from "@/content/poems/odyssey.json";
import inferno from "@/content/poems/inferno.json";
import othello from "@/content/poems/othello.json";
import gilgamesh from "@/content/poems/gilgamesh.json";
import eminescu from "@/content/poems/eminescu-letter-iii.json";
import mahabharata from "@/content/poems/mahabharata-gita.json";
import aeneid from "@/content/poems/aeneid.json";
import tain from "@/content/poems/tain-bo-cuailnge.json";
import beowulf from "@/content/poems/beowulf.json";
import roland from "@/content/poems/song-of-roland.json";
import nibelungenlied from "@/content/poems/nibelungenlied.json";
import paradiseLost from "@/content/poems/paradise-lost.json";
import iliad from "@/content/poems/iliad.json";
import metamorphoses from "@/content/poems/metamorphoses.json";
import miorita from "@/content/poems/miorita.json";
import shahnameh from "@/content/poems/shahnameh.json";
import distractorSamples from "@/content/poems/distractors.json";
import { poemManifest } from "@/content/poems/manifest";
import { loadPoem } from "@/lib/poems/load";
import { PoemSchema } from "@/lib/poems/types";

const poems = [
  odyssey,
  inferno,
  othello,
  gilgamesh,
  eminescu,
  mahabharata,
  aeneid,
  tain,
  beowulf,
  roland,
  nibelungenlied,
  paradiseLost,
  iliad,
  metamorphoses,
  miorita,
  shahnameh,
].map((poem) => PoemSchema.parse(poem));

describe("sectioned poem datasets", () => {
  it("has the expected section counts", () => {
    const byId = new Map(poems.map((poem) => [poem.id, poem]));
    expect(byId.get("odyssey")!.sections).toHaveLength(24);
    expect(byId.get("inferno")!.sections).toHaveLength(34);
    expect(byId.get("othello")!.sections).toHaveLength(15);
    expect(byId.get("gilgamesh")!.sections.length).toBeGreaterThan(0);
    expect(byId.get("eminescu-letter-iii")!.sections).toHaveLength(12);
    expect(byId.get("mahabharata-gita")!.sections).toHaveLength(18);
    expect(byId.get("aeneid")!.sections).toHaveLength(12);
    expect(byId.get("tain-bo-cuailnge")!.sections).toHaveLength(65);
    expect(byId.get("beowulf")!.sections).toHaveLength(42);
    expect(byId.get("song-of-roland")!.sections).toHaveLength(291);
    expect(byId.get("nibelungenlied")!.sections).toHaveLength(39);
    expect(byId.get("paradise-lost")!.sections).toHaveLength(12);
    expect(byId.get("iliad")!.sections).toHaveLength(24);
    expect(byId.get("metamorphoses")!.sections).toHaveLength(15);
    expect(byId.get("miorita")!.sections).toHaveLength(1);
    expect(byId.get("shahnameh")!.sections).toHaveLength(45);
  });

  it("segments Roland by laisse and the Nibelungenlied by adventure, without editorial leakage", () => {
    const rolandData = poems.find((poem) => poem.id === "song-of-roland")!;
    expect(rolandData.sections[0].id).toBe("song-of-roland-laisse-1");
    expect(rolandData.sections[290].id).toBe("song-of-roland-laisse-291");
    expect(rolandData.sections.flatMap((section) => section.lines).some((line) => /\bAOI\b/.test(line))).toBe(false);

    const nibData = poems.find((poem) => poem.id === "nibelungenlied")!;
    expect(nibData.sections[0].title).toBe("Kriemhild's Dream");
    expect(nibData.sections[38].id).toBe("nibelungenlied-adventure-39");
    const allLines = nibData.sections.flatMap((section) => section.lines);
    expect(allLines.some((line) => /^\(St\./.test(line))).toBe(false);
    expect(allLines.at(-1)).toContain("NIBELUNGERS' FALL");
  });

  it("segments Paradise Lost by its twelve books, ending at Eden's gate", () => {
    const paradise = poems.find((poem) => poem.id === "paradise-lost")!;
    expect(paradise.sections[0].id).toBe("paradise-lost-book-1");
    expect(paradise.sections[11].id).toBe("paradise-lost-book-12");
    expect(paradise.sections[0].lines[0]).toContain("first disobedience");
    expect(paradise.sections[11].lines.at(-1)).toContain("solitary way");
  });

  it("segments the Iliad by book, skipping arguments and stripping footnote markers", () => {
    const iliadData = poems.find((poem) => poem.id === "iliad")!;
    expect(iliadData.sections[0].id).toBe("iliad-book-1");
    expect(iliadData.sections[23].id).toBe("iliad-book-24");
    expect(iliadData.sections[0].lines[0]).toContain("Achilles");
    expect(iliadData.sections[23].lines.at(-1)).toContain("Hector");
    const allLines = iliadData.sections.flatMap((section) => section.lines);
    expect(allLines.some((line) => /^\[\d+\]/.test(line) || /\[\d+\]$/.test(line))).toBe(false);
    expect(allLines.some((line) => line.startsWith("In the war of Troy"))).toBe(false);
  });

  it("segments the Metamorphoses by book, dropping arguments and volume front matter", () => {
    const ovid = poems.find((poem) => poem.id === "metamorphoses")!;
    expect(ovid.sections[0].id).toBe("metamorphoses-book-1");
    expect(ovid.sections[14].id).toBe("metamorphoses-book-15");
    expect(ovid.sections[0].lines[0]).toContain("mutative shapes");
    expect(ovid.sections[14].lines.at(-1)).toContain("my fame shall live");
    const allLines = ovid.sections.flatMap((section) => section.lines);
    expect(allLines.some((line) => /^\*The .* Book\.\*$/.test(line))).toBe(false);
    expect(allLines).not.toContain("END OF THE FIRST VOLUME.");
    expect(allLines).not.toContain("FINIS.");
  });

  it("keeps Miorița as one clean Wikisource section", () => {
    const mioritaData = poems.find((poem) => poem.id === "miorita")!;
    expect(mioritaData.sections[0].id).toBe("miorita-the-little-lamb");
    expect(mioritaData.sections[0].lines[0]).toBe("Where a mountain valley lies");
    expect(mioritaData.sections[0].lines.at(-1)).toContain("lute-players");
    const allLines = mioritaData.sections[0].lines;
    expect(allLines.some((line) => /<[^>]+>/.test(line))).toBe(false);
    expect(allLines.some((line) => /[\u200b\u200c\u200d\ufeff]/.test(line))).toBe(false);
    expect(allLines.some((line) => /Roumanian|THE LITTLE LAMB/.test(line))).toBe(false);
  });

  it("segments the Shah Nameh by Atkinson's story headings, without notes", () => {
    const shah = poems.find((poem) => poem.id === "shahnameh")!;
    expect(shah.sections[0].id).toBe("shahnameh-1-kaiumers");
    expect(shah.sections.at(-1)!.title).toBe("Firdusi's Satire on Mahmud");
    const allLines = shah.sections.flatMap((section) => section.lines);
    expect(allLines.some((line) => /^\[Footnote|^\[FOOTNOTES/.test(line))).toBe(false);
    expect(allLines.some((line) => line === "THE SHÁH NÁMEH" || line === "THE RUBÁIYÁT")).toBe(false);
  });

  it("keeps Inferno cantos in order", () => {
    const infernoData = poems.find((poem) => poem.id === "inferno")!;
    expect(infernoData.sections[0].id).toBe("inferno-canto-1");
    expect(infernoData.sections[33].id).toBe("inferno-canto-34");
  });

  it("is public domain with a source reference", () => {
    for (const poem of poems) {
      expect(poem.rightsStatus).toBe("public-domain");
      expect(poem.sourceRef.length).toBeGreaterThan(0);
      expect(poem.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("has cross-work samples for every poem", () => {
    for (const poem of poems) {
      const sample = distractorSamples.find((entry) => entry.poemId === poem.id);
      expect(sample, poem.id).toBeDefined();
      expect(sample!.lines.length).toBeGreaterThan(5);
    }
  });

  it("can load every work listed in the manifest", async () => {
    for (const entry of poemManifest) {
      const loaded = await loadPoem(entry.id);
      expect(loaded?.id, entry.id).toBe(entry.id);
    }
  });

  it("has no empty sections or Gutenberg boilerplate", () => {
    for (const poem of poems) {
      for (const section of poem.sections) {
        expect(section.lines.length).toBeGreaterThan(0);
        for (const line of section.lines) {
          expect(line.trim().length).toBeGreaterThan(0);
          expect(line).not.toMatch(/\*\*\* (START|END) OF/);
        }
      }
    }
  });
});
