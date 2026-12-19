"use client";

import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import Link from "next/link";
import type { CollageCard } from "@/lib/content/types";
import { createCollageState, collageReducer, MAX_HAND } from "@/lib/collage/state";
import { filterOptions, findRelatedCard, freshSeed } from "@/lib/collage/shuffle";
import { clearDraft, deleteCollage, loadCollages, loadDraft, saveCollage, saveDraft } from "@/lib/collage/storage";
import type { SavedCollage } from "@/lib/collage/storage";
import { toMarkdown, toReadingNotes, toSvg } from "@/lib/collage/export";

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

export function CollageDesk({ deck }: { deck: CollageCard[] }) {
  const [state, dispatch] = useReducer(collageReducer, deck, (cards) => createCollageState(cards, 1));
  const [saved, setSaved] = useState<SavedCollage[]>([]);
  const [copied, setCopied] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [pendingFilters, setPendingFilters] = useState(state.filters);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportTab, setExportTab] = useState<"image" | "text" | "notes">("image");
  const [preview, setPreview] = useState<SavedCollage | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [flash, setFlash] = useState<{ text: string; tone: "ok" | "error" } | null>(null);
  const [flipped, setFlipped] = useState<Set<string>>(new Set());
  const [activeCollageId, setActiveCollageId] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<string | null>(null);
  const filtersDialogRef = useDialogFocus(showFilters);
  const exportDialogRef = useDialogFocus(exportOpen);
  const previewDialogRef = useDialogFocus(preview !== null);
  const deleteDialogRef = useDialogFocus(confirmDeleteId !== null);

  const cardsById = useMemo(() => new Map(deck.map((c) => [c.id, c])), [deck]);
  const options = useMemo(() => filterOptions(deck), [deck]);
  const exportData = useMemo(
    () => ({ title: state.title, placed: state.placed, line: state.line, cardsById }),
    [state.title, state.placed, state.line, cardsById],
  );

  useEffect(() => {
    setSaved(loadCollages());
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
        activeCollageId: activeCollageId ?? undefined,
      });
    }, 400);
    return () => window.clearTimeout(timeout);
  }, [state.title, state.placed, state.line, state.seed, state.order, state.hand, state.filters, activeCollageId]);

  // Escape closes the topmost overlay; keeps keyboard users from getting stuck in a dialog.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (confirmDeleteId) setConfirmDeleteId(null);
      else if (exportOpen) setExportOpen(false);
      else if (preview) setPreview(null);
      else if (showFilters) setShowFilters(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDeleteId, exportOpen, preview, showFilters]);

  const lineText = state.line.map((id) => cardsById.get(id)?.text ?? id);
  const exportText = toMarkdown(exportData);
  const exportNotes = toReadingNotes(exportData);
  const exportSvg = toSvg(exportData);
  const canDraw = state.order.length > 0 && state.hand.length < MAX_HAND;
  const drawHint = state.order.length === 0 ? "The deck is empty" : `Hand full (${MAX_HAND}) — place a card first`;
  const selectedCard = state.selected ? cardsById.get(state.selected) : undefined;
  const relatedCardId = selectedCard ? findRelatedCard(state.order, cardsById, selectedCard) : undefined;
  const canFollow = Boolean(relatedCardId) && state.hand.length < MAX_HAND;
  const followHint = state.hand.length >= MAX_HAND
    ? drawHint
    : !selectedCard
      ? "Select a card on the desk first"
      : "No related card left in the deck";
  const CARD_WIDTH = 180;

  function toggleFlip(cardId: string) {
    setFlipped((previous) => {
      const next = new Set(previous);
      if (next.has(cardId)) next.delete(cardId);
      else next.add(cardId);
      return next;
    });
  }

  /** Keep a card's top-left corner inside the visible desk, whatever its text length. */
  function clampToCanvas(x: number, y: number, cardHeight: number) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: Math.max(0, x), y: Math.max(0, y) };
    return {
      x: Math.min(Math.max(0, x), Math.max(0, canvas.clientWidth - CARD_WIDTH)),
      y: Math.min(Math.max(0, y), Math.max(0, canvas.clientHeight - cardHeight)),
    };
  }

  function placeCard(cardId: string) {
    const index = state.placed.length;
    dispatch({ type: "PLACE", cardId, x: 40 + (index % 3) * 210, y: 40 + Math.floor(index / 3) * 110 });
  }

  function pointerCoords(event: React.PointerEvent) {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: event.clientX - rect.left - 90, y: event.clientY - rect.top - 34 };
  }

  function onCanvasKeyDown(event: React.KeyboardEvent) {
    if (!state.selected) return;
    const placed = state.placed.find((p) => p.cardId === state.selected);
    if (!placed) return;
    const step = event.shiftKey ? 24 : 8;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
    };
    if (moves[event.key]) {
      event.preventDefault();
      const [dx, dy] = moves[event.key];
      const element = canvasRef.current?.querySelector<HTMLElement>(`[data-card-id="${state.selected}"]`);
      dispatch({
        type: "MOVE",
        cardId: state.selected,
        ...clampToCanvas(placed.x + dx, placed.y + dy, element?.offsetHeight ?? 80),
      });
    } else if (event.key === "Enter") {
      dispatch({ type: "ADD_TO_LINE", cardId: state.selected });
    } else if (event.key === "Delete" || event.key === "Backspace") {
      dispatch({ type: "REMOVE", cardId: state.selected });
    }
  }

  function persist() {
    try {
      const collage = saveCollage({
        id: activeCollageId ?? undefined,
        title: state.title,
        placed: state.placed,
        line: state.line,
        seed: state.seed,
        order: state.order,
        hand: state.hand,
      });
      setActiveCollageId(collage.id);
      setSaved(loadCollages());
      setFlash({ text: "Saved in this browser", tone: "ok" });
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

  function openCollage(collage: SavedCollage) {
    dispatch({
      type: "LOAD",
      title: collage.title,
      placed: collage.placed,
      line: collage.line,
      seed: collage.seed,
      order: collage.order,
      hand: collage.hand,
    });
    setActiveCollageId(collage.id);
    setPreview(null);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-shelf px-5 py-3 outline outline-1 outline-outline-quiet">
        <div>
          <p className="font-headline text-lg">The Collage Desk</p>
          <p className="font-label text-xs uppercase tracking-wider text-outline">No timer. No score.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => dispatch({ type: "DRAW" })}
            disabled={!canDraw}
            title={canDraw ? undefined : drawHint}
            className="rounded-full bg-gold px-4 py-2 font-label text-xs text-ink-on-gold disabled:cursor-not-allowed disabled:opacity-40"
          >
            Draw a card
          </button>
          <button
            type="button"
            onClick={() => dispatch({ type: "DRAW", count: 5 })}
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
          <button type="button" onClick={() => dispatch({ type: "SHUFFLE", seed: freshSeed() })} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded">Shuffle deck</button>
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
          <button type="button" onClick={() => dispatch({ type: "CLEAR" })} className="rounded-full bg-wood px-4 py-2 font-label text-xs text-faded">Clear desk</button>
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
            <button type="button" onClick={() => { setPendingFilters(state.filters); setShowFilters(true); }} className="mt-3 rounded-full bg-wood px-3 py-1 font-label text-xs text-faded lg:hidden">Filter the deck</button>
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
            aria-label="Collage canvas. Arrow keys move the selected card, Enter adds it to the line, Delete removes it."
            className="relative h-[380px] overflow-hidden rounded-xl bg-ink-deep outline outline-1 outline-outline-quiet focus:outline-gold"
          >
            {state.placed.length === 0 && state.hand.length === 0 && (
              <div className="pointer-events-none absolute inset-6 flex items-center justify-center rounded-lg border border-dashed border-outline-quiet">
                <p className="font-body text-sm italic text-outline">Draw a card to begin a thought</p>
              </div>
            )}
            {state.placed.map((placed) => {
              const card = cardsById.get(placed.cardId);
              if (!card) return null;
              const isSelected = state.selected === placed.cardId;
              return (
                <div
                  key={placed.cardId}
                  onPointerDown={(e) => {
                    dragging.current = placed.cardId;
                    dispatch({ type: "SELECT", cardId: placed.cardId });
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }}
                  onPointerMove={(e) => {
                    if (dragging.current !== placed.cardId) return;
                    const { x, y } = pointerCoords(e);
                    dispatch({
                      type: "MOVE",
                      cardId: placed.cardId,
                      ...clampToCanvas(x, y, e.currentTarget.offsetHeight),
                    });
                  }}
                  onPointerUp={() => { dragging.current = null; }}
                  data-card-id={placed.cardId}
                  style={{ left: placed.x, top: placed.y, transform: `rotate(${placed.rotation}deg)` }}
                  className={`absolute w-[180px] cursor-grab touch-none rounded-lg bg-desk px-3 py-3 shadow-lg outline outline-1 ${isSelected ? "outline-gold" : "outline-outline-quiet"}`}
                >
                  {flipped.has(placed.cardId) ? (
                    <div className="space-y-2">
                      {card.attribution && <p className="font-headline text-sm text-gold">{card.attribution}</p>}
                      {card.detail && <p className="font-body text-xs leading-relaxed text-faded">{card.detail}</p>}
                      {card.caveat && <p className="font-body text-[11px] italic leading-relaxed text-outline">{card.caveat}</p>}
                      <p className="font-label text-[10px] leading-relaxed text-outline">
                        {card.sourceRef} · {card.rightsStatus}
                      </p>
                      <div className="flex flex-wrap gap-1 font-label text-[10px]">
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
                        onClick={() => dispatch({ type: "SELECT", cardId: placed.cardId })}
                        className="w-full text-left font-body text-sm text-parchment"
                      >
                        {card.text}
                      </button>
                      <div className="mt-2 flex items-center justify-between gap-1">
                        <span className="font-label text-[10px] uppercase tracking-wider text-gold">{card.kind}</span>
                        <button
                          type="button"
                          onClick={() => toggleFlip(placed.cardId)}
                          aria-label={`Source details for ${card.text}`}
                          className="font-label text-[10px] text-faded hover:text-gold"
                        >
                          {card.sourceRef.slice(0, 14)}…
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <section className="rounded-xl bg-desk p-4 outline outline-1 outline-outline-quiet">
            <label htmlFor="collage-title" className="font-label text-xs uppercase tracking-wider text-gold">Title</label>
            <input
              id="collage-title"
              value={state.title}
              onChange={(e) => dispatch({ type: "SET_TITLE", title: e.target.value })}
              className="mt-2 w-full rounded-lg bg-ink-deep px-3 py-2 font-body text-parchment outline outline-1 outline-outline-quiet focus:outline-gold"
            />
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
            <p className="font-label text-xs uppercase tracking-wider text-gold">Saved collages</p>
            {saved.length === 0 ? (
              <p className="mt-2 font-body text-sm text-outline">No saved collages yet. They stay in this browser.</p>
            ) : (
              <ol className="mt-3 space-y-2">
                {saved.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => setPreview(c)} className="w-full rounded-lg bg-wood px-3 py-2 text-left font-label text-xs text-parchment hover:text-gold">
                      {c.title}
                      <span className="mt-1 block text-[10px] text-outline">{new Date(c.createdAt).toLocaleDateString()}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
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
            <p className="mt-3 font-label text-xs text-outline">Saved in this browser · no account, no sharing</p>
          </div>
        </aside>
      </div>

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
                <button type="button" onClick={() => download(exportSvg, `${state.title.replace(/\s+/g, "-").toLowerCase() || "untitled-thought"}.svg`, "image/svg+xml")} className="rounded-full bg-gold px-5 py-2 font-label text-xs text-ink-on-gold">Download</button>
              ) : (
                <>
                  <button type="button" onClick={() => void copyText(exportTab === "notes" ? exportNotes : exportText)} className="rounded-full bg-gold px-5 py-2 font-label text-xs text-ink-on-gold">{copied ? "Copied!" : exportTab === "notes" ? "Copy notes" : "Copy text"}</button>
                  <button type="button" onClick={() => download(exportTab === "notes" ? exportNotes : exportText, `${state.title.replace(/\s+/g, "-").toLowerCase() || "untitled-thought"}${exportTab === "notes" ? "-notes" : ""}.md`, "text/markdown")} className="rounded-full bg-sand-container px-5 py-2 font-label text-xs text-parchment">Download file</button>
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
    </div>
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
  filters: { era?: string; school?: string; kind?: string };
  onChange: (filters: { era?: string; school?: string; kind?: string }) => void;
}) {
  const groups: [string, string[], string | undefined, string][] = [
    ["Era", options.eras, filters.era, "era"],
    ["School", options.schools, filters.school, "school"],
    ["Card kind", options.kinds, filters.kind, "kind"],
  ];
  return (
    <div className="space-y-3">
      {groups.map(([label, values, current, key]) => (
        <div key={key}>
          <p className="font-label text-[10px] uppercase tracking-wider text-outline">{label}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {values.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={current === value}
                onClick={() => onChange({ ...filters, [key]: current === value ? undefined : value })}
                className={`rounded-full px-2 py-1 font-label text-[10px] ${current === value ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded"}`}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
