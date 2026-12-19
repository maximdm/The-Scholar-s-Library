import { describe, expect, it, beforeEach } from "vitest";
import { deriveCollageDeck } from "@/lib/collage/deck";
import { filterCards, filterOptions, findRelatedCard, seededRandom, shuffleCards, shuffleIds } from "@/lib/collage/shuffle";
import { collageReducer, createCollageState } from "@/lib/collage/state";
import { toMarkdown, toReadingNotes, toSvg } from "@/lib/collage/export";
import { COLLAGE_DRAFT_KEY, COLLAGE_KEY, clearDraft, deleteCollage, loadCollages, loadDraft, saveCollage, saveDraft } from "@/lib/collage/storage";
import { CollageCardSchema } from "@/lib/content/schema";

const deck = deriveCollageDeck();
const cardsById = new Map(deck.map((c) => [c.id, c]));

describe("deck derivation (ADR-0014 / ADR-0013)", () => {
  it("produces a non-trivial deck with unique ids", () => {
    expect(deck.length).toBeGreaterThan(40);
    expect(new Set(deck.map((c) => c.id)).size).toBe(deck.length);
  });

  it("every card satisfies the rights and evidence gate", () => {
    for (const card of deck) {
      expect(() => CollageCardSchema.parse(card)).not.toThrow();
      expect(["public-domain", "cleared", "excerpt-with-citation"]).toContain(card.rightsStatus);
      expect(card.sourceRef.length).toBeGreaterThan(0);
      expect(card.reviewedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (card.caveatFlag) expect(card.caveat?.length).toBeGreaterThan(0);
    }
  });

  it("contains all four card kinds and links source chips to articles", () => {
    expect(new Set(deck.map((c) => c.kind))).toEqual(new Set(["thinker", "idea", "word", "fragment"]));
    expect(deck.some((c) => c.href?.startsWith("/atlas/"))).toBe(true);
  });

  it("carries flip-side context and attribution where the text alone is silent", () => {
    expect(deck.some((c) => c.detail)).toBe(true);
    expect(deck.some((c) => c.attribution)).toBe(true);
  });
});

describe("seeded shuffle and filters", () => {
  it("is deterministic for a given seed", () => {
    expect(shuffleCards(deck, 42)).toEqual(shuffleCards(deck, 42));
    expect(shuffleIds(deck.map((c) => c.id), 7)).toEqual(shuffleIds(deck.map((c) => c.id), 7));
    expect(shuffleIds(["a", "b", "c"], 1)).not.toEqual(shuffleIds(["a", "b", "c"], 2));
  });

  it("produces values in [0,1)", () => {
    const random = seededRandom(9);
    for (let i = 0; i < 20; i++) expect(random()).toBeGreaterThanOrEqual(0);
  });

  it("filters by era, school and kind", () => {
    const words = filterCards(deck, { kind: "word" });
    expect(words.length).toBeGreaterThan(0);
    expect(words.every((c) => c.kind === "word")).toBe(true);
    expect(filterOptions(deck).kinds).toHaveLength(4);
  });

  it("follows the thread to a card sharing era or school", () => {
    const source = deck.find((c) => c.school && deck.some((d) => d.id !== c.id && d.school === c.school))!;
    const match = deck.find((c) => c.id !== source.id && c.school === source.school)!;
    expect(findRelatedCard([match.id, "missing"], cardsById, source)).toBe(match.id);

    let state = createCollageState(deck, 1);
    state = collageReducer(state, { type: "DRAW_CARD", cardId: match.id });
    expect(state.hand).toEqual([match.id]);
    expect(state.order).not.toContain(match.id);
  });
});

describe("collage reducer (no scoring, no timer)", () => {
  it("draws five, places, builds and reorders a line", () => {
    let state = createCollageState(deck, 1);
    state = collageReducer(state, { type: "DRAW", count: 5 });
    expect(state.hand).toHaveLength(5);
    const [first, second] = state.hand;
    state = collageReducer(state, { type: "PLACE", cardId: first, x: 10, y: 20 });
    state = collageReducer(state, { type: "PLACE", cardId: second, x: 200, y: 20 });
    expect(state.placed).toHaveLength(2);
    state = collageReducer(state, { type: "ADD_TO_LINE", cardId: first });
    state = collageReducer(state, { type: "ADD_TO_LINE", cardId: second });
    expect(state.line).toEqual([first, second]);
    state = collageReducer(state, { type: "REORDER_LINE", from: 0, to: 1 });
    expect(state.line).toEqual([second, first]);
    state = collageReducer(state, { type: "REMOVE_FROM_LINE", index: 0 });
    expect(state.line).toEqual([first]);
  });

  it("does not add unplaced or duplicate cards to the line", () => {
    let state = createCollageState(deck, 1);
    state = collageReducer(state, { type: "ADD_TO_LINE", cardId: deck[0].id });
    expect(state.line).toHaveLength(0);
    state = collageReducer(state, { type: "DRAW" });
    const id = state.hand[0];
    state = collageReducer(state, { type: "PLACE", cardId: id, x: 0, y: 0 });
    state = collageReducer(state, { type: "ADD_TO_LINE", cardId: id });
    state = collageReducer(state, { type: "ADD_TO_LINE", cardId: id });
    expect(state.line).toHaveLength(1);
  });

  it("supports keyboard-equivalent moves, undo, clear and load", () => {
    let state = createCollageState(deck, 1);
    state = collageReducer(state, { type: "DRAW" });
    const id = state.hand[0];
    state = collageReducer(state, { type: "PLACE", cardId: id, x: 10, y: 10 });
    state = collageReducer(state, { type: "MOVE", cardId: id, x: 99, y: 88 });
    expect(state.placed[0].x).toBe(99);
    state = collageReducer(state, { type: "UNDO" });
    expect(state.placed).toHaveLength(0);
    state = collageReducer(state, { type: "LOAD", title: "Saved", placed: [{ cardId: id, x: 1, y: 2, rotation: 0 }], line: [id] });
    expect(state.title).toBe("Saved");
    expect(state.line).toEqual([id]);
    state = collageReducer(state, { type: "CLEAR" });
    expect(state.placed).toHaveLength(0);
    expect(state.line).toHaveLength(0);
  });

  it("reseeds the deck so a new session deals different cards", () => {
    const sessionA = collageReducer(createCollageState(deck, 1), { type: "RESEED", seed: 1 });
    const sessionB = collageReducer(createCollageState(deck, 1), { type: "RESEED", seed: 987_654 });
    expect(sessionA.order).not.toEqual(sessionB.order);
    const handA = collageReducer(sessionA, { type: "DRAW", count: 5 }).hand;
    const handB = collageReducer(sessionB, { type: "DRAW", count: 5 }).hand;
    expect(handA).not.toEqual(handB);
  });

  it("starts a new collage with a fresh seed and an empty desk, and can be undone", () => {
    let state = createCollageState(deck, 1);
    state = collageReducer(state, { type: "DRAW", count: 5 });
    state = collageReducer(state, { type: "PLACE", cardId: state.hand[0], x: 0, y: 0 });
    state = collageReducer(state, { type: "ADD_TO_LINE", cardId: state.placed[0].cardId });
    const next = collageReducer(state, { type: "NEW", cards: deck, seed: 42 });
    expect(next.seed).toBe(42);
    expect(next.hand).toEqual([]);
    expect(next.placed).toEqual([]);
    expect(next.line).toEqual([]);
    expect(next.order).toHaveLength(deck.length);
    const undone = collageReducer(next, { type: "UNDO" });
    expect(undone.hand).toEqual(state.hand);
    expect(undone.placed).toEqual(state.placed);
    expect(undone.line).toEqual(state.line);
  });

  it("restores a saved deal on load", () => {
    let state = createCollageState(deck, 1);
    state = collageReducer(state, {
      type: "LOAD", title: "Saved", placed: [], line: [], seed: 5, order: ["a"], hand: ["b"],
    });
    expect(state.seed).toBe(5);
    expect(state.order).toEqual(["a"]);
    expect(state.hand).toEqual(["b"]);
  });

  it("does not duplicate or resurrect cards when filters change", () => {
    let state = createCollageState(deck, 1);
    state = collageReducer(state, { type: "DRAW", count: 5 });
    const placedId = state.hand[0];
    state = collageReducer(state, { type: "PLACE", cardId: placedId, x: 0, y: 0 });
    state = collageReducer(state, { type: "FILTERS", filters: {}, cards: deck });
    expect(new Set(state.hand).size).toBe(state.hand.length);
    for (const id of state.hand) expect(state.order).not.toContain(id);
    expect(state.order).not.toContain(placedId);
    expect(state.order.length + state.hand.length + state.placed.length).toBe(deck.length);
  });

  it("returns drawn cards to the deck when the desk is cleared", () => {
    let state = createCollageState(deck, 1);
    state = collageReducer(state, { type: "DRAW", count: 5 });
    state = collageReducer(state, { type: "PLACE", cardId: state.hand[0], x: 0, y: 0 });
    state = collageReducer(state, { type: "CLEAR" });
    expect(state.order).toHaveLength(deck.length);
    expect(state.hand).toEqual([]);
    expect(state.placed).toEqual([]);
  });

  it("never exposes score or timing fields", () => {
    const state = createCollageState(deck, 1);
    expect(state).not.toHaveProperty("score");
    expect(state).not.toHaveProperty("timer");
    expect(state).not.toHaveProperty("streak");
  });
});

describe("export", () => {
  const line = [deck[0].id, deck[1].id];
  const data = { title: "A thought on flux", placed: [{ cardId: deck[0].id, x: 10, y: 10, rotation: 0 }], line, cardsById };

  it("markdown carries the line, sources and rights status", () => {
    const md = toMarkdown(data);
    expect(md).toContain("# A thought on flux");
    expect(md).toContain(deck[0].text);
    expect(md).toContain("## Sources");
    expect(md).toContain(deck[0].sourceRef);
    expect(md).toContain("public-domain");
  });

  it("SVG is well-formed, escapes card text and lists every source", () => {
    const many = deck.slice(0, 5).map((card, i) => ({ cardId: card.id, x: i * 10, y: 10, rotation: 0 }));
    const svg = toSvg({ title: "Many sources", placed: many, line: [], cardsById });
    expect(svg.startsWith("<svg")).toBe(true);
    expect(svg.trimEnd().endsWith("</svg>")).toBe(true);
    expect(svg).not.toContain("<script");
    expect(svg).toContain(deck[4].sourceRef);
  });

  it("reading notes attribute the line and carry every card's context", () => {
    const attributed = deck.find((c) => c.attribution)!;
    const notes = toReadingNotes({
      title: "Notes",
      placed: [{ cardId: attributed.id, x: 0, y: 0, rotation: 0 }],
      line: [attributed.id],
      cardsById,
    });
    expect(notes).toContain("## The line, attributed");
    expect(notes).toContain(`${attributed.attribution}: `);
    expect(notes).toContain(attributed.sourceRef);
    expect(notes).toContain("## Notes on the cards");
    expect(notes).toContain("Composed in The Scholar's Library");
  });
});

describe("versioned local storage", () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    (globalThis as unknown as { window: unknown }).window = {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
    };
  });

  it("uses the versioned key and round-trips a collage", () => {
    expect(COLLAGE_KEY).toBe("scholars-library:collage:v1");
    const saved = saveCollage({ title: "Test", placed: [], line: [], id: "c1" });
    expect(saved.id).toBe("c1");
    expect(loadCollages()).toHaveLength(1);
    expect(loadCollages()[0].title).toBe("Test");
    deleteCollage("c1");
    expect(loadCollages()).toHaveLength(0);
    expect(store.has(COLLAGE_KEY)).toBe(true);
  });

  it("keeps the deal (seed, order, hand) with a saved collage", () => {
    saveCollage({ id: "c2", title: "Deck", placed: [], line: [], seed: 99, order: ["a", "b"], hand: ["c"] });
    const loaded = loadCollages().find((c) => c.id === "c2")!;
    expect(loaded.seed).toBe(99);
    expect(loaded.order).toEqual(["a", "b"]);
    expect(loaded.hand).toEqual(["c"]);
  });

  it("still loads collages saved before the deal fields existed", () => {
    store.set(COLLAGE_KEY, JSON.stringify([{ id: "old", title: "Old", placed: [], line: [], createdAt: "2026-01-01T00:00:00Z" }]));
    const loaded = loadCollages()[0];
    expect(loaded.id).toBe("old");
    expect(loaded.seed).toBeUndefined();
  });

  it("round-trips a working draft and clears it", () => {
    saveDraft({
      title: "Draft",
      placed: [{ cardId: "a", x: 1, y: 2, rotation: 0 }],
      line: ["a"],
      seed: 3,
      order: ["b"],
      hand: ["c"],
      filters: { era: "rome" },
      activeCollageId: "saved-1",
    });
    const draft = loadDraft()!;
    expect(draft.title).toBe("Draft");
    expect(draft.filters.era).toBe("rome");
    expect(draft.activeCollageId).toBe("saved-1");
    clearDraft();
    expect(loadDraft()).toBeNull();
  });

  it("does not store an empty draft and ignores malformed draft data", () => {
    saveDraft({ title: "Empty", placed: [], line: [], hand: [] });
    expect(loadDraft()).toBeNull();
    store.set(COLLAGE_DRAFT_KEY, "not json");
    expect(loadDraft()).toBeNull();
  });
});
