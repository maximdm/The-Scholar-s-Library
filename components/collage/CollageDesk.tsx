"use client";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import Link from "next/link";
import type { CollageCard } from "@/lib/content/types";
import { createCollageState, collageReducer } from "@/lib/collage/state";
import type { Zone } from "@/lib/collage/state";
import { filterOptions, findRelatedCard, freshSeed } from "@/lib/collage/shuffle";
import type { CollageFilters } from "@/lib/collage/shuffle";
import { clampToWorld, toWorld, zoomAt, WORLD_HEIGHT, WORLD_WIDTH } from "@/lib/collage/viewport";
import type { Viewport } from "@/lib/collage/viewport";
import {
  clearDraft,
  deleteCollage,
  exportBackup,
  importBackup,
  loadCollages,
  loadDraft,
  renameCollage,
  saveCollage,
  saveDraft,
} from "@/lib/collage/storage";
import type { SavedCollage } from "@/lib/collage/storage";
import { toMarkdown, toReadingNotes, toSvg } from "@/lib/collage/export";
import { eraRank, suggestTitle, tidyByEra } from "@/lib/collage/arrange";
import { dailySeed, dailyTheme } from "@/lib/collage/daily";
import type { DailyTheme } from "@/lib/collage/daily";
import { playPaperRustle } from "@/lib/collage/sound";

/** Reuse of existing design tokens as era accents; no new colours are introduced. */
const ERA_ACCENT: Record<string, string> = {
  "ancient-greece": "bg-gold",
  rome: "bg-rose",
  "asian-thought": "bg-sand-container",
  "long-bridge": "bg-gold-leaf",
  medieval: "bg-outline",
  "early-modern": "bg-parchment",
  enlightenment: "bg-gold",
  existentialist: "bg-rose-container",
  eastern: "bg-sand-container",
  modern: "bg-outline",
};

function EraDot({ era }: { era?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-2 w-2 shrink-0 rounded-full ${(era && ERA_ACCENT[era]) ?? "bg-outline"}`}
    />
  );
}

function download(content: string, filename: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  // Revoke on the next tick: some browsers cancel the download if the URL dies immediately.
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function safeFilename(title: string, suffix = "", extension = "md") {
  const base = title.trim().replace(/\s+/g, "-").toLowerCase() || "untitled-thought";
  return `${base}${suffix}.${extension}`;
}

export function CollageDesk({ deck }: { deck: CollageCard[] }) {
  const [state, dispatch] = useReducer(collageReducer, deck, (cards) => createCollageState(cards, 1));
  const [saved, setSaved] = useState<SavedCollage[]>([]);
  const [copied, setCopied] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [pendingFilters, setPendingFilters] = useState(state.filters);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportTab, setExportTab] = useState<"image" | "text" | "notes">("image");
  const [preview, setPreview] = useState<SavedCollage | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [activeCollageId, setActiveCollageId] = useState<string | null>(null);
  const [browserOpen, setBrowserOpen] = useState(false);
  const [browserLimit, setBrowserLimit] = useState(60);
  const [browserQuery, setBrowserQuery] = useState("");
  const [browserKind, setBrowserKind] = useState<string>("all");
  const [savedQuery, setSavedQuery] = useState("");
  const [showZones, setShowZones] = useState(true);
  const [view, setView] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });
  const [snap, setSnap] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [oracleVoice, setOracleVoice] = useState(false);
  const [daily, setDaily] = useState<{ seed: number; theme: DailyTheme } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragging = useRef<string | null>(null);
  const panning = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const zoneDrag = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);
  const filtersDialogRef = useDialogFocus(showFilters);
  const exportDialogRef = useDialogFocus(exportOpen);
  const previewDialogRef = useDialogFocus(preview !== null);
  const deleteDialogRef = useDialogFocus(confirmDeleteId !== null);
  const browserDialogRef = useDialogFocus(browserOpen);

  const cardsById = useMemo(() => new Map(deck.map((c) => [c.id, c])), [deck]);
  const options = useMemo(() => filterOptions(deck), [deck]);
  const exportData = useMemo(
    () => ({ title: state.title, placed: state.placed, line: state.line, cardsById }),
    [state.title, state.placed, state.line, cardsById],
  );

  const browserCards = useMemo(() => {
    const query = browserQuery.trim().toLowerCase();
    return deck.filter(
      (card) =>
        (browserKind === "all" || card.kind === browserKind) &&
        (!query ||
          [card.text, card.attribution ?? "", card.detail ?? "", card.era ?? "", card.school ?? ""]
            .join(" ")
            .toLowerCase()
            .includes(query)),
    );
  }, [deck, browserQuery, browserKind]);

  const browserGroups = useMemo(
    () =>
      options.kinds
        .map((kind) => ({ kind, cards: browserCards.filter((card) => card.kind === kind) }))
        .filter((group) => group.cards.length > 0),
    [browserCards, options.kinds],
  );

  // Bounded rendering: the full filtered list can be ~1,000 cards, so the dialog
  // mounts one window at a time and grows on demand (ADR-0014 deck scale).
  const visibleBrowserGroups = useMemo(() => {
    let remaining = browserLimit;
    return browserGroups
      .map((group) => {
        const cards = group.cards.slice(0, Math.max(0, remaining));
        remaining -= cards.length;
        return { ...group, cards };
      })
      .filter((group) => group.cards.length > 0);
  }, [browserGroups, browserLimit]);

  const savedFiltered = useMemo(() => {
    const query = savedQuery.trim().toLowerCase();
    if (!query) return saved;
    return saved.filter((collage) => collage.title.toLowerCase().includes(query));
  }, [saved, savedQuery]);

  useEffect(() => {
    setSaved(loadCollages());
    setDaily({ seed: dailySeed(), theme: dailyTheme() });
    // Resume the working draft if there is one; otherwise start each visit with a fresh deal.
    const draft = loadDraft();
    if (draft && (draft.placed.length > 0 || draft.line.length > 0 || (draft.hand?.length ?? 0) > 0)) {
      dispatch({
        type: "LOAD",
        title: draft.title,
        placed: draft.placed,
        line: draft.line,
        seed: draft.seed,
        order: draft.order,
        hand: draft.hand,
        filters: draft.filters,
        zones: draft.zones,
      });
      setActiveCollageId(draft.activeCollageId ?? null);
    } else {
      dispatch({ type: "RESEED", seed: freshSeed() });
    }
  }, []);

  // Keep a local draft so a reload or a closed tab never loses the desk. Debounced: dragging
  // dispatches many moves, and storage should be written once the movement settles.
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      saveDraft({
        title: state.title,
        placed: state.placed,
        line: state.line,
        seed: state.seed,
        order: state.order,
        hand: state.hand,
        filters: state.filters,
        zones: state.zones,
        activeCollageId: activeCollageId ?? undefined,
      });
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [state.title, state.placed, state.line, state.seed, state.order, state.hand, state.filters, state.zones, activeCollageId]);

  // Escape closes the topmost overlay; keeps keyboard users from getting stuck in a dialog.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmDeleteId) setConfirmDeleteId(null);
      else if (exportOpen) setExportOpen(false);
      else if (preview) setPreview(null);
      else if (browserOpen) setBrowserOpen(false);
      else if (showFilters) setShowFilters(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDeleteId, exportOpen, preview, browserOpen, showFilters]);

  // Ctrl/Cmd + wheel zooms around the cursor. Registered natively so preventDefault works.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const factor = event.deltaY < 0 ? 1.1 : 1 / 1.1;
      setView((current) => zoomAt(current, factor, event.clientX - rect.left, event.clientY - rect.top));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, []);

  const lineText = state.line.map((id) => cardsById.get(id)?.text ?? id);
  const exportText = toMarkdown(exportData);
  const exportNotes = toReadingNotes(exportData);
  const exportSvg = toSvg(exportData);
  const canDraw = state.order.length > 0;
  const drawHint = "The deck is empty";
  const selectedCard = state.selected.length === 1 ? cardsById.get(state.selected[0]) : undefined;
  const selectedPlaced = state.placed.filter((placed) => state.selected.includes(placed.cardId));
  const relatedCardId = selectedCard ? findRelatedCard(state.order, cardsById, selectedCard) : undefined;
  const canFollow = Boolean(relatedCardId);
  const followHint = !selectedCard
    ? "Select a card on the desk first"
    : "No related card left in the deck";
  const deskEras = Array.from(
    new Set(
      state.placed.flatMap((p) => {
        const era = cardsById.get(p.cardId)?.era;
        return era ? [era] : [];
      }),
    ),
  ).sort((a, b) => eraRank(a) - eraRank(b));
  const printSources = useMemo(() => {
    const ids = [...state.line, ...state.placed.map((p) => p.cardId)].filter((id, i, all) => all.indexOf(id) === i);
    return ids.map((id) => cardsById.get(id)).filter((card): card is CollageCard => Boolean(card));
  }, [state.line, state.placed, cardsById]);
  const CARD_WIDTH = 180;

  function rustle() {
    if (soundOn) playPaperRustle();
  }

  function toggleFlip(cardId: string) {
    setFlipped((previous) => {
      const next = new Set(previous);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  }

  /** Keep a card's top-left corner inside the world, whatever its text length. */
  function clampToCanvas(x: number, y: number, cardHeight: number) {
    const snapped = (value: number) => (snap ? Math.round(value / 8) * 8 : value);
    return clampToWorld(snapped(x), snapped(y), CARD_WIDTH, cardHeight);
  }

  function worldPoint(event: { clientX: number; clientY: number }) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return toWorld(view, event.clientX - rect.left, event.clientY - rect.top);
  }

  function placeCard(cardId: string) {
    rustle();
    const canvas = canvasRef.current;
    const center = canvas ? toWorld(view, canvas.clientWidth / 2, canvas.clientHeight / 2) : { x: 80, y: 80 };
    const index = state.placed.length;
    const position = clampToCanvas(
      center.x - CARD_WIDTH / 2 + (index % 4) * 18,
      center.y - 34 + (index % 4) * 18,
      90,
    );
    dispatch({ type: "PLACE", cardId, ...position });
  }

  function addZone() {
    const canvas = canvasRef.current;
    const center = canvas ? toWorld(view, canvas.clientWidth / 2, canvas.clientHeight / 2) : { x: 200, y: 120 };
    const position = clampToWorld(center.x - 160, center.y - 100, 320, 200);
    dispatch({
      type: "ADD_ZONE",
      zone: {
        id: `zone-${typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : Date.now()}`,
        label: `Zone ${state.zones.length + 1}`,
        width: 320,
        height: 200,
        ...position,
      },
    });
  }

  function fitToPlaced(placed = state.placed) {
    const canvas = canvasRef.current;
    if (!canvas || placed.length === 0) return;
    const minX = Math.min(...placed.map((p) => p.x)) - 40;
    const maxX = Math.max(...placed.map((p) => p.x)) + CARD_WIDTH + 40;
    const minY = Math.min(...placed.map((p) => p.y)) - 40;
    const maxY = Math.max(...placed.map((p) => p.y)) + 140;
    const zoom = Math.min(1.5, Math.max(0.4, Math.min(canvas.clientWidth / (maxX - minX), canvas.clientHeight / (maxY - minY))));
    setView({
      zoom,
      x: (canvas.clientWidth - (maxX - minX) * zoom) / 2 - minX * zoom,
      y: (canvas.clientHeight - (maxY - minY) * zoom) / 2 - minY * zoom,
    });
  }

  function zoomIn() {
    const canvas = canvasRef.current;
    setView((current) => zoomAt(current, 1.2, (canvas?.clientWidth ?? 0) / 2, (canvas?.clientHeight ?? 0) / 2));
  }

  function zoomOut() {
    const canvas = canvasRef.current;
    setView((current) => zoomAt(current, 1 / 1.2, (canvas?.clientWidth ?? 0) / 2, (canvas?.clientHeight ?? 0) / 2));
  }

  function onCanvasKeyDown(event: React.KeyboardEvent) {
    if (selectedPlaced.length === 0) return;
    const step = event.shiftKey ? 24 : 8;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    if (moves[event.key]) {
      event.preventDefault();
      const [dx, dy] = moves[event.key];
      dispatch({
        type: "MOVE_MANY",
        moves: selectedPlaced.map((placed) => {
          const element = canvasRef.current?.querySelector<HTMLElement>(`[data-card-id="${placed.cardId}"]`);
          return {
            cardId: placed.cardId,
            ...clampToCanvas(placed.x + dx, placed.y + dy, element?.offsetHeight ?? 80),
          };
        }),
      });
    } else if (event.key === "Enter") {
      for (const placed of selectedPlaced) dispatch({ type: "ADD_TO_LINE", cardId: placed.cardId });
    } else if (event.key === "Delete" || event.key === "Backspace") {
      for (const placed of selectedPlaced) dispatch({ type: "REMOVE", cardId: placed.cardId });
    }
  }

  function persist(asNew = false) {
    try {
      const collage = saveCollage({
        id: asNew ? undefined : activeCollageId ?? undefined,
        title: state.title,
        placed: state.placed,
        line: state.line,
        seed: state.seed,
        order: state.order,
        hand: state.hand,
        zones: state.zones,
      });
      setActiveCollageId(collage.id);
      setSaved(loadCollages());
      setFlash({ text: asNew ? "Saved as a new collage" : "Saved in this browser", tone: "ok" });
    } catch {
      setFlash({ text: "Could not save: browser storage is full. Export your collage instead.", tone: "error" });
    }
    window.setTimeout(() => setFlash(null), 4000);
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch { setCopied(false); }
  }

  function openPreview(collage: SavedCollage) {
    setPreview(collage);
    setRenameTitle(collage.title);
  }

  function openCollage(collage: SavedCollage) {
    dispatch({
      type: "LOAD",
      title: collage.title,
      placed: collage.placed,
      line: collage.line,
      seed: collage.seed,
      order: collage.order,
      hand: collage.hand,
      zones: collage.zones,
    });
    setActiveCollageId(collage.id);
    setPreview(null);
  }

  function renameCurrent() {
    if (!preview) return;
    try {
      const renamed = renameCollage(preview.id, renameTitle);
      if (!renamed) return;
      setPreview(renamed);
      setRenameTitle(renamed.title);
      setSaved(loadCollages());
      setFlash({ text: "Renamed", tone: "ok" });
    } catch {
      setFlash({ text: "Could not rename: browser storage is full.", tone: "error" });
    }
    window.setTimeout(() => setFlash(null), 4000);
  }

  async function importFromFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const count = importBackup(await file.text());
      setSaved(loadCollages());
      setFlash({ text: `Imported ${count} ${count === 1 ? "collage" : "collages"}`, tone: "ok" });
    } catch {
      setFlash({ text: "That file is not a valid collage backup.", tone: "error" });
    }
    window.setTimeout(() => setFlash(null), 4000);
  }

  function dealDaily() {
    if (!daily) return;
    rustle();
    dispatch({ type: "DAILY_DEAL", cards: deck, seed: daily.seed, filters: daily.theme.filters });
    setActiveCollageId(null);
    clearDraft();
  }

  function tidyDesk() {
    const tidied = tidyByEra(state.placed, cardsById, WORLD_WIDTH);
    dispatch({ type: "TIDY", placed: tidied });
    fitToPlaced(tidied);
  }

  function alignSelected(axis: "left" | "top") {
    if (selectedPlaced.length < 2) return;
    const value =
      axis === "left"
        ? Math.min(...selectedPlaced.map((placed) => placed.x))
        : Math.min(...selectedPlaced.map((placed) => placed.y));
    dispatch({
      type: "MOVE_MANY",
      moves: selectedPlaced.map((placed) => ({
        cardId: placed.cardId,
        x: axis === "left" ? value : placed.x,
        y: axis === "top" ? value : placed.y,
      })),
    });
  }

  function distributeSelected() {
    const sorted = [...selectedPlaced].sort((a, b) => a.x - b.x);
    if (sorted.length < 3) return;
    const first = sorted[0].x;
    const last = sorted[sorted.length - 1].x;
    const step = (last - first) / (sorted.length - 1);
    dispatch({
      type: "MOVE_MANY",
      moves: sorted.map((placed, index) => ({
        cardId: placed.cardId,
        x: Math.round(first + index * step),
        y: placed.y,
      })),
    });
  }

  function readLine() {
    if (typeof window === "undefined" || !("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") return;
    const utterance = new SpeechSynthesisUtterance(lineText.join(" "));
    utterance.rate = oracleVoice ? 0.7 : 1;
    utterance.pitch = oracleVoice ? 0.6 : 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }

  function pinStatus(card: CollageCard): { label: string; disabled: boolean } {
    if (state.hand.includes(card.id)) return { label: "In hand", disabled: true };
    if (state.placed.some((p) => p.cardId === card.id)) return { label: "On desk", disabled: true };
    if (!state.order.includes(card.id)) return { label: "Drawn", disabled: true };
    return { label: "Pin", disabled: false };
  }

  return (
    <>
      <div className="space-y-5 print:hidden">
        <div className="sticky top-14 z-20 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-shelf px-5 py-3 outline outline-1 outline-outline-quiet">
          <div>
            <p className="font-headline text-lg">The Collage Desk</p>
            <p className="font-label text-xs uppercase tracking-wider text-outline">No timer. No score.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { rustle(); dispatch({ type: "DRAW" }); }}
              disabled={!canDraw}
              title={canDraw ? undefined : drawHint}
              className="rounded-full bg-gold px-4 py-2 font-label text-xs text-ink-on-gold disabled:cursor-not-allowed disabled:opacity-40"
            >
              Draw a card
            </button>
            <button
              type="button"
              onClick={() => { rustle(); dispatch({ type: "DRAW", count: 5 }); }}
              disabled={!canDraw}
              title={canDraw ? undefined : drawHint}
              className="rounded-full bg-sand-container px-4 py-2 font-label text-xs text-parchment disabled:cursor-not-allowed disabled:opacity-40"
            >
              Draw five
            </button>
            <button
              type="button"
              onClick={() => relatedCardId && dispatch({ type: "DRAW_CARD", cardId: relatedCardId })}
              disabled={!canFollow}
              title={canFollow ? "Draw a card from the selected card's era or school" : followHint}
              className="rounded-full bg-sand-container px-4 py-2 font-label text-xs text-parchment disabled:cursor-not-allowed disabled:opacity-40"
            >
              Follow the thread
            </button>
            <button type="button" onClick={() => { rustle(); dispatch({ type: "SHUFFLE", seed: freshSeed() }); }} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded">Shuffle deck</button>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: "NEW", cards: deck, seed: freshSeed() });
                setActiveCollageId(null);
                clearDraft();
              }}
              className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded"
            >
              New
            </button>
            <button type="button" onClick={() => dispatch({ type: "UNDO" })} disabled={state.history.length === 0} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded disabled:opacity-40">Undo</button>
            <button type="button" onClick={() => dispatch({ type: "REDO" })} disabled={state.redo.length === 0} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded disabled:opacity-40">Redo</button>
            <button type="button" onClick={() => { rustle(); dispatch({ type: "CLEAR" }); }} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded">Clear desk</button>
            <button type="button" onClick={() => void persist()} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded">Save</button>
            <button type="button" onClick={() => setExportOpen(true)} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded">Export</button>
            {flash && (
              <span
                aria-live="polite"
                className={`animate-fade-in self-center font-label text-xs ${flash.tone === "error" ? "text-rose" : "text-gold"}`}
              >
                {flash.text}
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)_260px]">
          {/* Left panel */}
          <aside className="space-y-4">
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Deck</p>
              <p className="mt-2 font-headline text-3xl">{state.order.length}</p>
              <p className="font-label text-xs text-outline">cards remaining · {state.hand.length} in hand</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => { setBrowserLimit(60); setBrowserOpen(true); }} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">Browse the deck</button>
                <button type="button" onClick={() => { setPendingFilters(state.filters); setShowFilters(true); }} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded lg:hidden">Filter</button>
              </div>
            </div>
            <div className="hidden space-y-3 rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet lg:block">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Filters</p>
              <FilterChips
                options={options}
                filters={state.filters}
                onChange={(filters) => dispatch({ type: "FILTERS", filters, cards: deck })}
              />
            </div>
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Today&apos;s desk</p>
              <p className="mt-2 font-body text-sm text-faded">{daily?.theme.label ?? "Reading the calendar…"}</p>
              <button type="button" onClick={dealDaily} disabled={!daily} className="mt-2 rounded-full bg-wood px-3 py-1 font-label text-xs text-faded disabled:opacity-40">Deal today&apos;s desk</button>
            </div>
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Recent draws</p>
              <ol className="mt-2 space-y-1 font-label text-xs text-faded">
                {state.recent.length === 0 && <li>Nothing drawn yet</li>}
                {state.recent.map((id) => <li key={id}>{cardsById.get(id)?.text ?? id}</li>)}
              </ol>
            </div>
          </aside>

          {/* Canvas + line + hand */}
          <div className="space-y-4">
            <div
              ref={canvasRef}
              tabIndex={0}
              role="group"
              onKeyDown={onCanvasKeyDown}
              onPointerDown={(e) => {
                if (e.target !== e.currentTarget) return;
                panning.current = { x: view.x, y: view.y, startX: e.clientX, startY: e.clientY };
                e.currentTarget.setPointerCapture?.(e.pointerId);
              }}
              onPointerMove={(e) => {
                const start = panning.current;
                if (!start) return;
                setView((current) => ({
                  ...current,
                  x: start.x + (e.clientX - start.startX),
                  y: start.y + (e.clientY - start.startY),
                }));
              }}
              onPointerUp={() => { panning.current = null; }}
              aria-label="Collage canvas. Arrow keys move the selected cards, Enter adds them to the line, Delete removes them. Shift-click a card to select several. Drag empty space to pan; Ctrl or Cmd with the wheel zooms."
              className="relative h-[420px] cursor-grab overflow-hidden rounded-xl bg-ink-deep outline outline-1 outline-outline-quiet focus:outline-gold lg:h-[560px]"
            >
              {state.placed.length === 0 && state.hand.length === 0 && (
                <div className="pointer-events-none absolute inset-6 flex items-center justify-center rounded-lg border border-dashed border-outline-quiet">
                  <p className="font-body text-sm italic text-outline">Draw a card to begin a thought</p>
                </div>
              )}
              <div
                className="pointer-events-none absolute left-0 top-0"
                style={{
                  width: WORLD_WIDTH,
                  height: WORLD_HEIGHT,
                  transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
                  transformOrigin: "0 0",
                }}
              >
                {showZones && state.zones.map((zone) => (
                  <div
                    key={zone.id}
                    data-zone-id={zone.id}
                    className="absolute z-0 rounded-xl border border-dashed border-outline-quiet/70"
                    style={{ left: zone.x, top: zone.y, width: zone.width, height: zone.height }}
                  >
                    <div
                      className="pointer-events-auto flex items-center gap-1 rounded-t-xl bg-desk/80 px-2 py-1"
                      onPointerDown={(e) => {
                        if ((e.target as HTMLElement).closest("input, button")) return;
                        e.stopPropagation();
                        const point = worldPoint(e);
                        zoneDrag.current = { id: zone.id, offsetX: point.x - zone.x, offsetY: point.y - zone.y };
                        e.currentTarget.setPointerCapture?.(e.pointerId);
                      }}
                      onPointerMove={(e) => {
                        const drag = zoneDrag.current;
                        if (!drag || drag.id !== zone.id) return;
                        const point = worldPoint(e);
                        dispatch({
                          type: "MOVE_ZONE",
                          id: zone.id,
                          ...clampToWorld(point.x - drag.offsetX, point.y - drag.offsetY, zone.width, zone.height),
                        });
                      }}
                      onPointerUp={() => { zoneDrag.current = null; }}
                    >
                      <input
                        value={zone.label}
                        onChange={(e) => dispatch({ type: "RENAME_ZONE", id: zone.id, label: e.target.value })}
                        onPointerDown={(e) => e.stopPropagation()}
                        aria-label={`Zone name ${zone.label}`}
                        className="w-full bg-transparent font-label text-[10px] uppercase tracking-wider text-gold focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => dispatch({ type: "REMOVE_ZONE", id: zone.id })}
                        aria-label={`Remove zone ${zone.label}`}
                        className="font-label text-[10px] text-faded hover:text-rose"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              {state.placed.map((placed) => {
                const card = cardsById.get(placed.cardId);
                if (!card) return null;
                const isSelected = state.selected.includes(placed.cardId);
                return (
                  <div
                    key={placed.cardId}
                    onPointerDown={(e) => {
                      if (e.shiftKey) {
                        dispatch({ type: "SELECT", cardId: placed.cardId, additive: true });
                        dragging.current = null;
                        return;
                      }
                      dragging.current = placed.cardId;
                      dispatch({ type: "SELECT", cardId: placed.cardId });
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                    }}
                    onPointerMove={(e) => {
                      if (dragging.current !== placed.cardId) return;
                      const point = worldPoint(e);
                      dispatch({
                        type: "MOVE",
                        cardId: placed.cardId,
                        ...clampToCanvas(point.x - 90, point.y - 34, e.currentTarget.offsetHeight),
                      });
                    }}
                    onPointerUp={() => { dragging.current = null; }}
                    data-card-id={placed.cardId}
                    style={{ left: placed.x, top: placed.y, transform: `rotate(${placed.rotation}deg)` }}
                    className={`animate-fade-in pointer-events-auto absolute z-10 w-[180px] cursor-grab touch-none rounded-lg bg-desk px-3 py-3 shadow-lg outline outline-1 ${isSelected ? "outline-gold" : "outline-outline-quiet"}`}
                  >
                    {flipped.has(placed.cardId) ? (
                      <div className="space-y-2">
                        {card.attribution && <p className="font-headline text-sm text-gold">{card.attribution}</p>}
                        {card.detail && <p className="font-body text-xs leading-relaxed text-faded">{card.detail}</p>}
                        {card.caveat && <p className="font-body text-[11px] italic leading-relaxed text-outline">{card.caveat}</p>}
                        <p className="font-label text-[10px] leading-relaxed text-outline">
                          {card.sourceRef} · {card.rightsStatus}
                          {card.era ? ` · ${card.era}` : ""}
                        </p>
                        <div
                          className="flex flex-wrap gap-1 font-label text-[10px]"
                          onPointerDown={(e) => e.stopPropagation()}
                        >
                          {card.href && (
                            <Link href={card.href} className="rounded-full bg-gold px-2 py-0.5 text-ink-on-gold">Atlas</Link>
                          )}
                          {!state.line.includes(placed.cardId) && (
                            <button type="button" onClick={() => dispatch({ type: "ADD_TO_LINE", cardId: placed.cardId })} className="rounded-full bg-sand-container px-2 py-0.5 text-parchment">To line</button>
                          )}
                          <button type="button" onClick={() => dispatch({ type: "REMOVE", cardId: placed.cardId })} className="rounded-full bg-wood px-2 py-0.5 text-faded">Remove</button>
                          <button type="button" onClick={() => toggleFlip(placed.cardId)} className="rounded-full bg-wood px-2 py-0.5 text-faded">Flip back</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            // Pointer presses are handled on pointer-down; this covers keyboard activation.
                            if (e.detail === 0) dispatch({ type: "SELECT", cardId: placed.cardId, additive: e.shiftKey });
                          }}
                          className="w-full text-left font-body text-sm text-parchment"
                        >
                          {card.text}
                        </button>
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="flex min-w-0 items-center gap-1 font-label text-[10px] uppercase tracking-wider text-gold">
                            <EraDot era={card.era} />
                            <span className="truncate">{card.kind}</span>
                            {card.caveatFlag && (
                              <span className="rounded-full bg-wood px-1.5 py-0.5 text-[9px] normal-case tracking-normal text-faded">
                                {card.caveatFlag}
                              </span>
                            )}
                          </span>
                          <span className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={() => toggleFlip(placed.cardId)}
                              aria-label={`Information about ${card.text}`}
                              title="What is this card?"
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-wood font-label text-[10px] text-faded hover:text-gold"
                            >
                              ℹ
                            </button>
                            <button
                              type="button"
                              onPointerDown={(e) => e.stopPropagation()}
                              onClick={() => dispatch({ type: "REMOVE", cardId: placed.cardId })}
                              aria-label={`Remove ${card.text} from the desk`}
                              title="Remove from the desk"
                              className="flex h-5 w-5 items-center justify-center rounded-full bg-wood font-label text-[10px] text-faded hover:text-rose"
                            >
                              ✕
                            </button>
                          </span>
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-desk px-3 py-2 outline outline-1 outline-outline-quiet">
              <div className="flex flex-wrap items-center gap-2" aria-label="Eras on this desk">
                {deskEras.length === 0 && <span className="font-label text-[10px] uppercase tracking-wider text-outline">No eras on the desk yet</span>}
                {deskEras.map((era) => (
                  <span key={era} className="flex items-center gap-1 font-label text-[10px] uppercase tracking-wider text-outline">
                    <EraDot era={era} />
                    {era}
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={tidyDesk} disabled={state.placed.length < 2} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded disabled:opacity-40">Tidy by era</button>
                <button type="button" onClick={() => alignSelected("left")} disabled={selectedPlaced.length < 2} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded disabled:opacity-40">Align left</button>
                <button type="button" onClick={() => alignSelected("top")} disabled={selectedPlaced.length < 2} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded disabled:opacity-40">Align top</button>
                <button type="button" onClick={distributeSelected} disabled={selectedPlaced.length < 3} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded disabled:opacity-40">Distribute</button>
                <button type="button" aria-pressed={showZones} onClick={() => setShowZones((value) => !value)} className={`rounded-full px-3 py-1 font-label text-xs ${showZones ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}>Zones</button>
                {showZones && (
                  <button type="button" onClick={addZone} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">Add zone</button>
                )}
                <button type="button" aria-pressed={snap} onClick={() => setSnap((value) => !value)} className={`rounded-full px-3 py-1 font-label text-xs ${snap ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}>Snap</button>
                <button type="button" aria-pressed={soundOn} onClick={() => setSoundOn((value) => !value)} className={`rounded-full px-3 py-1 font-label text-xs ${soundOn ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}>Sound</button>
                <span className="flex items-center gap-1 rounded-full bg-wood px-2 py-0.5 font-label text-xs text-faded" role="group" aria-label="Zoom">
                  <button type="button" aria-label="Zoom out" onClick={zoomOut} className="px-1 hover:text-gold">−</button>
                  <span aria-live="polite" className="min-w-[3ch] text-center">{Math.round(view.zoom * 100)}%</span>
                  <button type="button" aria-label="Zoom in" onClick={zoomIn} className="px-1 hover:text-gold">+</button>
                </span>
                <button type="button" onClick={() => setView({ x: 0, y: 0, zoom: 1 })} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">Reset view</button>
                <button type="button" onClick={() => fitToPlaced()} disabled={state.placed.length === 0} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded disabled:opacity-40">Fit cards</button>
              </div>
            </div>

            <section className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <label htmlFor="collage-title" className="font-label text-xs uppercase tracking-wider text-gold">Title</label>
              <div className="mt-2 flex gap-2">
                <input
                  id="collage-title"
                  value={state.title}
                  onChange={(e) => dispatch({ type: "SET_TITLE", title: e.target.value })}
                  className="w-full rounded-lg bg-ink-deep px-3 py-2 font-body text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
                />
                <button
                  type="button"
                  aria-label="Suggest a title"
                  title="Suggest a title from your line"
                  onClick={() => dispatch({ type: "SET_TITLE", title: suggestTitle(state.line, cardsById) })}
                  className="rounded-lg bg-wood px-3 font-label text-xs text-faded"
                >
                  🎲
                </button>
              </div>
              <p className="mt-4 font-label text-xs uppercase tracking-wider text-gold">Your line so far</p>
              <ol className="mt-2 flex flex-wrap gap-2" aria-label="Assembled line in reading order">
                {state.line.length === 0 && <li className="font-body text-sm italic text-outline">Drop cards on the desk, then add them to your line.</li>}
                {state.line.map((id, index) => (
                  <li key={`${id}-${index}`} className="flex items-center gap-1 rounded-full bg-wood px-3 py-1 font-label text-xs text-parchment">
                    <button type="button" aria-label={`Move ${cardsById.get(id)?.text} left`} onClick={() => dispatch({ type: "REORDER_LINE", from: index, to: index - 1 })} className="text-gold">←</button>
                    <span>{cardsById.get(id)?.text ?? id}</span>
                    <button type="button" aria-label={`Move ${cardsById.get(id)?.text} right`} onClick={() => dispatch({ type: "REORDER_LINE", from: index, to: index + 1 })} className="text-gold">→</button>
                    <button type="button" aria-label={`Remove ${cardsById.get(id)?.text} from line`} onClick={() => dispatch({ type: "REMOVE_FROM_LINE", index })} className="text-faded">✕</button>
                  </li>
                ))}
              </ol>
              <p className="mt-3 font-body text-base italic leading-relaxed text-parchment">{lineText.join(" ")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={readLine} disabled={lineText.length === 0} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded disabled:opacity-40">Read aloud</button>
                <button type="button" aria-pressed={oracleVoice} onClick={() => setOracleVoice((value) => !value)} className={`rounded-full px-3 py-1 font-label text-xs ${oracleVoice ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}>Oracle voice</button>
              </div>
            </section>

            <section className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">Your hand ({state.hand.length})</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {state.hand.length === 0 && <p className="font-body text-sm italic text-outline">No cards in hand — draw some.</p>}
                {state.hand.map((id) => {
                  const card = cardsById.get(id);
                  if (!card) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => placeCard(id)}
                      className="rounded-lg bg-wood px-3 py-2 text-left font-body text-sm text-parchment outline outline-1 outline-outline-quiet hover:outline-gold-leaf"
                    >
                      {card.text}
                      <span className="mt-1 block font-label text-[10px] text-outline">{card.kind} · {card.attribution ?? card.sourceRef.slice(0, 18)}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Right panel */}
          <aside className="space-y-4">
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-label text-xs uppercase tracking-wider text-gold">Saved collages</p>
                <span className="font-label text-[10px] text-outline">{saved.length}</span>
              </div>
              <input
                aria-label="Search saved collages"
                value={savedQuery}
                onChange={(e) => setSavedQuery(e.target.value)}
                placeholder="Search saved…"
                className="mt-2 w-full rounded-lg bg-ink-deep px-2 py-1 font-body text-xs text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
              />
              {savedFiltered.length === 0 ? (
                <p className="mt-2 font-body text-sm text-outline">
                  {saved.length === 0 ? "Nothing saved yet. Finished thoughts stay quietly in this browser." : "No saved collage matches that search."}
                </p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {savedFiltered.map((c) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => openPreview(c)} className="w-full rounded-lg bg-wood px-3 py-2 text-left font-label text-xs text-parchment hover:text-gold">
                        {c.title}
                        <span className="mt-1 block text-[10px] text-outline">{new Date(c.createdAt).toLocaleDateString()}</span>
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={() => persist(true)} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">Save as new</button>
                <button type="button" onClick={() => download(exportBackup(), "scholars-library-collages.json", "application/json")} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">Back up</button>
                <button type="button" onClick={() => fileInputRef.current?.click()} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">Import</button>
                <input ref={fileInputRef} type="file" accept="application/json,.json" className="hidden" onChange={(event) => void importFromFile(event)} />
              </div>
            </div>
            <div className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
              <p className="font-label text-xs uppercase tracking-wider text-gold">How to play</p>
              <p className="mt-2 font-body text-sm leading-relaxed text-faded">
                Draw random cards from the library, place them on the desk and arrange them into a
                thought or a poem. Cards carry source chips; every line is verified and rights-cleared.
              </p>
              <p className="mt-2 font-body text-sm leading-relaxed text-faded">
                Click a card&apos;s source chip to flip it over for context, and use{" "}
                <span className="text-parchment">Follow the thread</span> to draw the next card from the
                same era or school as the one you selected.
              </p>
              <p className="mt-2 font-body text-sm leading-relaxed text-faded">
                Drag the empty desk to pan, use the zoom controls or Ctrl/Cmd + wheel to zoom, and add
                your own labelled zones when you want an argument&apos;s shape.
              </p>
              <details className="mt-3">
                <summary className="cursor-pointer font-label text-xs uppercase tracking-wider text-gold">Keyboard</summary>
                <ul className="mt-2 space-y-1 font-body text-xs text-faded">
                  <li>Arrows move the selected cards · Shift for bigger steps</li>
                  <li>Enter adds them to your line · Delete removes them</li>
                  <li>Shift-click a card to select several · Escape closes dialogs</li>
                </ul>
              </details>
              <p className="mt-3 font-label text-xs text-outline">Saved in this browser · no account, no sharing</p>
            </div>
          </aside>
        </div>
      </div>

      {/* Print keepsake: the desk's line and sources, one page */}
      <section className="hidden print:block">
        <h2 className="font-headline text-2xl">{state.title}</h2>
        <p className="mt-2 font-body text-lg italic">{lineText.join(" ") || "(no line assembled)"}</p>
        <h3 className="mt-4 font-label text-xs uppercase tracking-wider">Sources</h3>
        <ol className="mt-2 font-body text-xs">
          {printSources.map((card) => (
            <li key={card.id}>{card.attribution ? `${card.attribution} — ` : ""}{card.text} ({card.sourceRef})</li>
          ))}
        </ol>
        <p className="mt-4 font-label text-[10px]">Composed in The Scholar&apos;s Library · The Collage Desk</p>
      </section>

      {/* Deck browser */}
      {browserOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/80 p-4" onClick={() => setBrowserOpen(false)}>
          <div ref={browserDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Browse the deck" className="flex max-h-[80vh] w-full max-w-2xl flex-col rounded-xl bg-desk p-6 outline outline-1 outline-outline-quiet" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-headline text-xl">Browse the deck</p>
              <button type="button" aria-label="Close deck browser" onClick={() => setBrowserOpen(false)} className="font-label text-xs text-faded">✕</button>
            </div>
            <label htmlFor="browser-search" className="mt-3 font-label text-[10px] uppercase tracking-wider text-outline">Search cards</label>
            <input
              id="browser-search"
              type="search"
              value={browserQuery}
              onChange={(event) => { setBrowserQuery(event.target.value); setBrowserLimit(60); }}
              placeholder="Thinker, author, era, school…"
              className="mt-1 w-full rounded-lg bg-ink-deep px-3 py-2 font-body text-sm text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
            />
            <div className="mt-3 flex flex-wrap gap-1" role="group" aria-label="Filter by card kind">
              {["all", ...options.kinds].map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={browserKind === kind}
                  onClick={() => { setBrowserKind(kind); setBrowserLimit(60); }}
                  className={`rounded-full px-2 py-1 font-label text-[10px] ${browserKind === kind ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}
                >
                  {kind}
                </button>
              ))}
            </div>
            <div className="mt-3 flex-1 space-y-4 overflow-auto pr-1">
              {browserGroups.length === 0 && <p className="font-body text-sm italic text-outline">No card matches that search.</p>}
              {visibleBrowserGroups.map((group) => (
                <section key={group.kind} aria-label={`${group.kind} cards`}>
                  <p className="font-label text-[10px] uppercase tracking-wider text-gold">{group.kind} · {browserGroups.find((entry) => entry.kind === group.kind)?.cards.length ?? group.cards.length}</p>
                  <ul className="mt-1 space-y-1">
                    {group.cards.map((card) => {
                      const status = pinStatus(card);
                      return (
                        <li key={card.id} className="flex items-center justify-between gap-2 rounded-lg bg-wood/60 px-3 py-2">
                          <div className="min-w-0">
                            <p className="truncate font-body text-sm text-parchment">{card.text}</p>
                            <p className="truncate font-label text-[10px] text-outline">
                              {[card.attribution, card.era, card.school].filter(Boolean).join(" · ")}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={status.disabled}
                            onClick={() => dispatch({ type: "DRAW_CARD", cardId: card.id })}
                            className="shrink-0 rounded-full bg-wood px-3 py-1 font-label text-[10px] text-faded disabled:opacity-40"
                          >
                            {status.label}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
              {browserCards.length > browserLimit && (
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setBrowserLimit((current) => current + 60)}
                    className="rounded-full bg-wood px-3 py-1.5 font-label text-xs text-faded hover:text-gold"
                  >
                    Show more cards
                  </button>
                  <p className="font-label text-[11px] text-outline">
                    Showing {Math.min(browserLimit, browserCards.length)} of {browserCards.length}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Filter chip sheet (mobile) */}
      {showFilters && (
        <div className="fixed inset-0 z-40 flex items-end bg-ink/80" onClick={() => setShowFilters(false)}>
          <div ref={filtersDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Filter the deck" className="w-full rounded-t-xl bg-desk p-6 outline outline-1 outline-outline-quiet" onClick={(e) => e.stopPropagation()}>
            <p className="font-label text-xs uppercase tracking-wider text-gold">Filter the deck</p>
            <div className="mt-4">
              <FilterChips options={options} filters={pendingFilters} onChange={setPendingFilters} />
            </div>
            <button
              type="button"
              onClick={() => {
                dispatch({ type: "FILTERS", filters: pendingFilters, cards: deck });
                setShowFilters(false);
              }}
              className="mt-5 rounded-full bg-gold px-5 py-2 font-label text-xs text-ink-on-gold"
            >
              Apply filters
            </button>
          </div>
        </div>
      )}

      {/* Export preview */}
      {exportOpen && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/80 p-4" onClick={() => setExportOpen(false)}>
          <div ref={exportDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Export your collage" className="w-full max-w-2xl rounded-xl bg-desk p-6 outline outline-1 outline-outline-quiet" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <p className="font-headline text-xl">Export your collage</p>
              <button type="button" aria-label="Close export dialog" onClick={() => setExportOpen(false)} className="font-label text-xs text-faded">✕</button>
            </div>
            <div className="mt-4 flex gap-2" role="group" aria-label="Export format">
              {(["image", "text", "notes"] as const).map((tab) => (
                <button key={tab} type="button" onClick={() => setExportTab(tab)} aria-pressed={exportTab === tab} className={`rounded-full px-4 py-1 font-label text-xs ${exportTab === tab ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}>{tab}</button>
              ))}
            </div>
            <div className="mt-4 max-h-[300px] overflow-auto rounded-lg bg-ink-deep p-4 outline outline-1 outline-outline-quiet">
              {exportTab === "image" ? (
                <div dangerouslySetInnerHTML={{ __html: exportSvg }} />
              ) : (
                <pre className="whitespace-pre-wrap font-body text-xs leading-relaxed text-faded">
                  {exportTab === "notes" ? exportNotes : exportText}
                </pre>
              )}
            </div>
            <p className="mt-3 font-label text-xs text-outline">The source list travels with the export.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {exportTab === "image" ? (
                <button type="button" onClick={() => download(exportSvg, safeFilename(state.title, "", "svg"), "image/svg+xml")} className="rounded-full bg-gold px-5 py-2 font-label text-xs text-ink-on-gold">Download</button>
              ) : (
                <>
                  <button type="button" onClick={() => void copyText(exportTab === "notes" ? exportNotes : exportText)} className="rounded-full bg-gold px-5 py-2 font-label text-xs text-ink-on-gold">{copied ? "Copied!" : exportTab === "notes" ? "Copy notes" : "Copy text"}</button>
                  <button type="button" onClick={() => download(exportTab === "notes" ? exportNotes : exportText, safeFilename(state.title, exportTab === "notes" ? "-notes" : ""), "text/markdown")} className="rounded-full bg-sand-container px-5 py-2 font-label text-xs text-parchment">Download file</button>
                </>
              )}
              <button type="button" onClick={() => setExportOpen(false)} className="rounded-full bg-wood px-5 py-2 font-label text-xs text-faded">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Saved collage preview */}
      {preview && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/80 p-4" onClick={() => setPreview(null)}>
          <div ref={previewDialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Saved collage preview" className="w-full max-w-lg rounded-xl bg-desk p-6 outline outline-1 outline-outline-quiet" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <p className="font-label text-xs uppercase tracking-wider text-gold">Saved in this browser</p>
                <h2 className="mt-1 font-headline text-2xl">{preview.title}</h2>
              </div>
              <button type="button" aria-label="Close saved collage preview" onClick={() => setPreview(null)} className="font-label text-xs text-faded">✕</button>
            </div>
            <div className="mt-3 flex gap-2">
              <input
                aria-label="Rename saved collage"
                value={renameTitle}
                onChange={(event) => setRenameTitle(event.target.value)}
                className="w-full rounded-lg bg-ink-deep px-3 py-1 font-body text-sm text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
              />
              <button type="button" onClick={renameCurrent} className="rounded-full bg-wood px-4 py-1 font-label text-xs text-faded">Rename</button>
            </div>
            <div className="mt-4 rounded-lg bg-ink-deep p-3">
              <p className="font-body text-sm italic text-parchment">
                {preview.line.map((id) => getCardText(id, cardsById)).join(" ") || "(no line assembled)"}
              </p>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {preview.placed.map((p) => (
                <span key={p.cardId} className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded">{getCardText(p.cardId, cardsById)}</span>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={() => openCollage(preview)} className="rounded-full bg-gold px-5 py-2 font-label text-xs text-ink-on-gold">Open on desk</button>
              <button type="button" onClick={() => { openCollage(preview); setExportOpen(true); }} className="rounded-full bg-sand-container px-5 py-2 font-label text-xs text-parchment">Export</button>
              <button type="button" onClick={() => setConfirmDeleteId(preview.id)} className="rounded-full bg-wood px-5 py-2 font-label text-xs text-rose">Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/90 p-4">
          <div ref={deleteDialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-label="Delete collage confirmation" className="w-full max-w-sm rounded-xl bg-desk p-6 outline outline-1 outline-rose/40">
            <p className="font-label text-xs uppercase tracking-wider text-rose">Delete collage?</p>
            <p className="mt-2 font-body text-sm text-faded">Saved in this browser only and cannot be recovered after deletion.</p>
            <p className="mt-2 font-label text-xs text-outline">Tip: export before deleting.</p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirmDeleteId(null)} className="rounded-full bg-wood px-5 py-2 font-label text-xs text-faded">Cancel</button>
              <button type="button" onClick={() => { deleteCollage(confirmDeleteId); setSaved(loadCollages()); setPreview(null); setConfirmDeleteId(null); }} className="rounded-full bg-rose-container px-5 py-2 font-label text-xs text-rose">Delete collage</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function getCardText(id: string, cardsById: Map<string, CollageCard>) {
  return cardsById.get(id)?.text ?? id;
}

/**
 * Keeps keyboard focus inside an open dialog, and returns it to the trigger on close.
 * The dialog container needs `tabIndex={-1}` so it can hold focus when it has no controls.
 */
function useDialogFocus(active: boolean) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!active || !container) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const selector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = () => Array.from(container.querySelectorAll<HTMLElement>(selector));

    (focusable()[0] ?? container).focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Tab") return;
      const items = focusable();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    container.addEventListener("keydown", onKeyDown);
    return () => {
      container.removeEventListener("keydown", onKeyDown);
      previous?.focus();
    };
  }, [active]);

  return ref;
}

function FilterChips({
  options,
  filters,
  onChange,
}: {
  options: ReturnType<typeof filterOptions>;
  filters: CollageFilters;
  onChange: (filters: CollageFilters) => void;
}) {
  const [mode, setMode] = useState<"include" | "exclude">("include");
  const groups: Array<{ label: string; values: string[]; include: keyof CollageFilters; exclude: keyof CollageFilters }> = [
    { label: "Era", values: options.eras, include: "era", exclude: "excludeEra" },
    { label: "School", values: options.schools, include: "school", exclude: "excludeSchool" },
    { label: "Card kind", values: options.kinds, include: "kind", exclude: "excludeKind" },
  ];
  const activeCount = [
    filters.era, filters.school, filters.kind,
    filters.excludeEra, filters.excludeSchool, filters.excludeKind,
  ].filter(Boolean).length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1 rounded-full bg-ink-deep p-0.5" role="group" aria-label="Filter mode">
          {(["include", "exclude"] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
              className={`rounded-full px-2 py-1 font-label text-[10px] ${mode === value ? "bg-gold-leaf text-ink-on-gold" : "text-faded"}`}
            >
              {value === "include" ? "Show" : "Filter out"}
            </button>
          ))}
        </div>
        {activeCount > 0 && (
          <button type="button" onClick={() => onChange({})} className="font-label text-[10px] text-faded hover:text-gold">
            Clear
          </button>
        )}
      </div>
      {groups.map(({ label, values, include, exclude }) => (
        <div key={label}>
          <p className="font-label text-[10px] uppercase tracking-wider text-outline">{label}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {values.map((value) => {
              const included = filters[include] === value;
              const excluded = filters[exclude] === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={included || excluded}
                  aria-label={`${excluded ? "Stop filtering out" : included ? "Stop showing only" : mode === "exclude" ? "Filter out" : "Show only"} ${value}`}
                  onClick={() => {
                    if (mode === "include") {
                      onChange({ ...filters, [include]: included ? undefined : value, [exclude]: undefined });
                    } else {
                      onChange({ ...filters, [exclude]: excluded ? undefined : value, [include]: undefined });
                    }
                  }}
                  className={`rounded-full px-2 py-1 font-label text-[10px] ${excluded ? "bg-rose-container text-rose line-through" : included ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}
                >
                  {value}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
