import type { CollageCard } from "@/lib/content/types";
import { filterCards, shuffleCards, shuffleIds } from "./shuffle";
import type { CollageFilters } from "./shuffle";

/** Pure, unscored creative-mode state (ADR-0014). No timer, score, streak or unlock. */
export interface PlacedCard {
  cardId: string;
  x: number;
  y: number;
  rotation: number;
}

/** A labelled region on the desk, e.g. an argument zone. Purely organisational. */
export interface Zone {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CollageState {
  order: string[];
  hand: string[];
  placed: PlacedCard[];
  line: string[];
  recent: string[];
  seed: number;
  title: string;
  filters: CollageFilters;
  selected: string[];
  zones: Zone[];
  history: CollageState[];
  redo: CollageState[];
}

export type CollageAction =
  | { type: "DRAW"; count?: number }
  | { type: "DRAW_CARD"; cardId: string }
  | { type: "DAILY_DEAL"; cards: CollageCard[]; seed: number; filters: CollageFilters; count?: number }
  | { type: "SHUFFLE"; seed: number }
  | { type: "RESEED"; seed: number }
  | { type: "NEW"; seed: number; cards: CollageCard[] }
  | { type: "FILTERS"; filters: CollageFilters; cards: CollageCard[] }
  | { type: "PLACE"; cardId: string; x: number; y: number }
  | { type: "MOVE"; cardId: string; x: number; y: number }
  | { type: "MOVE_MANY"; moves: Array<{ cardId: string; x: number; y: number }> }
  | { type: "REMOVE"; cardId: string }
  | { type: "ADD_TO_LINE"; cardId: string }
  | { type: "REMOVE_FROM_LINE"; index: number }
  | { type: "REORDER_LINE"; from: number; to: number }
  | { type: "SELECT"; cardId: string; additive?: boolean }
  | { type: "SET_TITLE"; title: string }
  | { type: "CLEAR" }
  | { type: "TIDY"; placed: PlacedCard[] }
  | { type: "ADD_ZONE"; zone: Zone }
  | { type: "MOVE_ZONE"; id: string; x: number; y: number }
  | { type: "RENAME_ZONE"; id: string; label: string }
  | { type: "REMOVE_ZONE"; id: string }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "LOAD"; title: string; placed: PlacedCard[]; line: string[]; seed?: number; order?: string[]; hand?: string[]; filters?: CollageFilters; zones?: Zone[] };

const MAX_HISTORY = 20;
export function createCollageState(cards: CollageCard[], seed = 1, title = "Untitled thought"): CollageState {
  return {
    order: shuffleCards(cards, seed).map((c) => c.id),
    hand: [],
    placed: [],
    line: [],
    recent: [],
    seed,
    title,
    filters: {},
    selected: [],
    zones: [],
    history: [],
    redo: [],
  };
}

function snapshot(state: CollageState): CollageState {
  return { ...state, history: [], redo: [] };
}

function withHistory(state: CollageState, next: CollageState): CollageState {
  return { ...next, history: [...state.history, snapshot(state)].slice(-MAX_HISTORY), redo: [] };
}

export function collageReducer(state: CollageState, action: CollageAction): CollageState {
  switch (action.type) {
    case "DRAW": {
      const count = Math.min(action.count ?? 1, state.order.length);
      if (count <= 0 || state.order.length === 0) return state;
      const drawn = state.order.slice(0, count);
      return withHistory(state, {
        ...state,
        order: state.order.slice(count),
        hand: [...state.hand, ...drawn],
        recent: [...drawn.reverse(), ...state.recent].slice(0, 5),
      });
    }

    case "DAILY_DEAL": {
      // A themed opening hand, but the deck is not permanently filtered afterwards.
      const base = createCollageState(action.cards, action.seed);
      const themed = shuffleCards(filterCards(action.cards, action.filters), action.seed).map((c) => c.id);
      const hand = themed.slice(0, Math.min(action.count ?? 5, themed.length));
      return withHistory(state, {
        ...base,
        hand,
        order: base.order.filter((id) => !hand.includes(id)),
        recent: [...hand].reverse(),
      });
    }

    case "DRAW_CARD": {
      if (!state.order.includes(action.cardId)) return state;
      return withHistory(state, {
        ...state,
        order: state.order.filter((id) => id !== action.cardId),
        hand: [...state.hand, action.cardId],
        recent: [action.cardId, ...state.recent].slice(0, 5),
      });
    }

    case "SHUFFLE":
      return withHistory(state, {
        ...state,
        order: shuffleIds(state.order, action.seed),
        seed: action.seed,
      });

    // Reorders the remaining deck without touching the undo history. Dispatched
    // once on mount so every visit starts from a different deal.
    case "RESEED":
      return { ...state, order: shuffleIds(state.order, action.seed), seed: action.seed };

    // A fresh desk: new seed, full deck, nothing placed, no line. Undoable like any other edit.
    case "NEW":
      return withHistory(state, createCollageState(action.cards, action.seed));

    case "FILTERS": {
      // Rebuild the remaining deck from matching cards that are not already in play,
      // so a filter change can never duplicate a hand card or resurrect a placed one.
      const inPlay = new Set([...state.hand, ...state.placed.map((p) => p.cardId)]);
      const remaining = filterCards(action.cards, action.filters).filter((c) => !inPlay.has(c.id));
      return withHistory(state, {
        ...state,
        filters: action.filters,
        order: shuffleCards(remaining, state.seed).map((c) => c.id),
      });
    }

    case "PLACE": {
      const inHand = state.hand.includes(action.cardId);
      const alreadyPlaced = state.placed.some((p) => p.cardId === action.cardId);
      if (!inHand && !alreadyPlaced) return state;
      return withHistory(state, {
        ...state,
        hand: state.hand.filter((id) => id !== action.cardId),
        placed: [
          ...state.placed.filter((p) => p.cardId !== action.cardId),
          { cardId: action.cardId, x: action.x, y: action.y, rotation: ((state.placed.length * 7) % 9) - 4 },
        ],
        selected: [action.cardId],
      });
    }

    case "MOVE":
      return {
        ...state,
        placed: state.placed.map((p) => (p.cardId === action.cardId ? { ...p, x: action.x, y: action.y } : p)),
        redo: [],
      };

    case "MOVE_MANY": {
      const moves = new Map(action.moves.map((move) => [move.cardId, move]));
      return {
        ...state,
        placed: state.placed.map((p) => {
          const move = moves.get(p.cardId);
          return move ? { ...p, x: move.x, y: move.y } : p;
        }),
        redo: [],
      };
    }

    case "REMOVE": {
      const placed = state.placed.find((p) => p.cardId === action.cardId);
      if (!placed) return state;
      return withHistory(state, {
        ...state,
        placed: state.placed.filter((p) => p.cardId !== action.cardId),
        hand: [...state.hand, action.cardId],
        line: state.line.filter((id) => id !== action.cardId),
        selected: [],
      });
    }

    case "ADD_TO_LINE": {
      if (state.line.includes(action.cardId)) return state;
      if (!state.placed.some((p) => p.cardId === action.cardId)) return state;
      return withHistory(state, { ...state, line: [...state.line, action.cardId] });
    }

    case "REMOVE_FROM_LINE":
      return withHistory(state, { ...state, line: state.line.filter((_, i) => i !== action.index) });

    case "REORDER_LINE": {
      const { from, to } = action;
      if (from < 0 || to < 0 || from >= state.line.length || to >= state.line.length || from === to) return state;
      const line = [...state.line];
      const [moved] = line.splice(from, 1);
      line.splice(to, 0, moved);
      return withHistory(state, { ...state, line });
    }

    case "SELECT": {
      if (!action.additive) return { ...state, selected: [action.cardId] };
      const has = state.selected.includes(action.cardId);
      return {
        ...state,
        selected: has
          ? state.selected.filter((id) => id !== action.cardId)
          : [...state.selected, action.cardId],
      };
    }

    case "SET_TITLE":
      return { ...state, title: action.title.slice(0, 80), redo: [] };

    case "CLEAR": {
      // Clearing the desk returns every drawn card to the deck; the session never shrinks.
      const returned = [...state.hand, ...state.placed.map((p) => p.cardId)];
      return withHistory(state, {
        ...state,
        placed: [],
        line: [],
        hand: [],
        selected: [],
        order: Array.from(new Set([...state.order, ...returned])),
      });
    }

    case "LOAD":
      return withHistory(state, {
        ...state,
        title: action.title,
        placed: action.placed,
        line: action.line,
        // Restore the saved deal when present; older saves fall back to the current deck.
        seed: action.seed ?? state.seed,
        order: action.order ?? state.order,
        hand: action.hand ?? state.hand.filter((id) => !action.placed.some((p) => p.cardId === id)),
        filters: action.filters ?? state.filters,
        zones: action.zones ?? state.zones,
        selected: [],
      });

    case "TIDY":
      return withHistory(state, { ...state, placed: action.placed });

    case "ADD_ZONE":
      return withHistory(state, { ...state, zones: [...state.zones, action.zone] });

    case "MOVE_ZONE":
      return {
        ...state,
        zones: state.zones.map((zone) => (zone.id === action.id ? { ...zone, x: action.x, y: action.y } : zone)),
        redo: [],
      };

    case "RENAME_ZONE":
      return {
        ...state,
        zones: state.zones.map((zone) =>
          zone.id === action.id ? { ...zone, label: action.label.slice(0, 40) } : zone,
        ),
        redo: [],
      };

    case "REMOVE_ZONE":
      return withHistory(state, { ...state, zones: state.zones.filter((zone) => zone.id !== action.id) });

    case "UNDO": {
      if (state.history.length === 0) return state;
      const previous = state.history[state.history.length - 1];
      return {
        ...previous,
        history: state.history.slice(0, -1),
        redo: [...state.redo, snapshot(state)],
      };
    }

    case "REDO": {
      if (state.redo.length === 0) return state;
      const next = state.redo[state.redo.length - 1];
      return {
        ...next,
        history: [...state.history, snapshot(state)].slice(-MAX_HISTORY),
        redo: state.redo.slice(0, -1),
      };
    }

    default:
      return state;
  }
}
