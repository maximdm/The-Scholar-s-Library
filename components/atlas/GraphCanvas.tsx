"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { forceLayout } from "@/lib/graph/layout";
import {
  ANTIQUE_GOLD,
  BLUE_CONTAINER,
  DEEP_INK,
  OUTLINE,
  OUTLINE_QUIET,
  PARCHMENT,
  READING_DESK,
  SAND,
  WOOD,
} from "@/lib/design/tokens";

export interface ConceptNode {
  id: string;
  label: string;
  kind: "thinker" | "idea" | "school" | "work";
  href: string;
  era?: string;
  school?: string;
  scenarioId?: string;
}

export interface ConceptEdge {
  source: string;
  target: string;
  kind: string;
}

const WIDTH = 800;
const HEIGHT = 520;
const MIN_SCALE = 0.5;
const MAX_SCALE = 2.5;
const KINDS = ["all", "thinker", "idea", "school", "work"] as const;

function wrap(label: string, max = 14): string[] {
  const words = label.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    if ((line + " " + word).trim().length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = (line + " " + word).trim();
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 2);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function nodeFill(kind: ConceptNode["kind"]): string {
  if (kind === "thinker") return READING_DESK;
  if (kind === "idea") return WOOD;
  if (kind === "school") return BLUE_CONTAINER;
  return DEEP_INK;
}

function focusRadius(kind: ConceptNode["kind"]): number {
  if (kind === "school") return 46;
  if (kind === "thinker") return 36;
  return 32;
}

/** ADR-0018: custom SVG concept graph with a deterministic force layout. */
export function GraphCanvas({ nodes, edges }: { nodes: ConceptNode[]; edges: ConceptEdge[] }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all");
  const [era, setEra] = useState("");
  const [school, setSchool] = useState("");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [focusedNode, setFocusedNode] = useState<string | null>(null);
  const [view, setView] = useState({ x: 0, y: 0, scale: 1 });
  const [dragging, setDragging] = useState(false);
  const [draggingNode, setDraggingNode] = useState<string | null>(null);
  const [manual, setManual] = useState<Record<string, { x: number; y: number }>>({});
  const [showLabels, setShowLabels] = useState(true);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    unitsPerPixel: number;
  } | null>(null);
  const nodeDragRef = useRef<{
    id: string;
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    unitsPerPixel: number;
    scale: number;
    moved: boolean;
  } | null>(null);
  const lastDragEndRef = useRef(0);

  const eras = useMemo(
    () => Array.from(new Set(nodes.map((node) => node.era).filter(Boolean))).sort() as string[],
    [nodes],
  );
  const schools = useMemo(
    () => Array.from(new Set(nodes.map((node) => node.school).filter(Boolean))).sort() as string[],
    [nodes],
  );

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return nodes.filter(
      (node) =>
        (kind === "all" || node.kind === kind) &&
        (!era || node.era === era) &&
        (!school || node.school === school) &&
        (!needle || node.label.toLowerCase().includes(needle)),
    );
  }, [nodes, kind, era, school, query]);

  const idsKey = visible.map((node) => node.id).join(",");
  const visibleEdges = useMemo(() => {
    const ids = new Set(visible.map((node) => node.id));
    return edges.filter((edge) => ids.has(edge.source) && ids.has(edge.target));
  }, [visible, edges]);

  const layout = useMemo(
    () => forceLayout(visible.map((node) => node.id), visibleEdges, { width: WIDTH, height: HEIGHT }),
    // idsKey stands in for the id array; visibleEdges changes with it.
    [idsKey, visibleEdges],
  );
  const positions = useMemo(() => ({ ...layout, ...manual }), [layout, manual]);

  const neighbours = useMemo(() => {
    if (!selected) return new Set<string>();
    const set = new Set<string>([selected]);
    for (const edge of visibleEdges) {
      if (edge.source === selected) set.add(edge.target);
      if (edge.target === selected) set.add(edge.source);
    }
    return set;
  }, [selected, visibleEdges]);

  const detail = nodes.find((node) => node.id === selected);
  const menuNode = menu ? nodes.find((node) => node.id === menu.id) : undefined;

  // Dragged positions belong to one filtered view; a new view gets a fresh layout.
  useEffect(() => {
    setManual({});
  }, [idsKey]);

  // Keep the selection truthful when a filter hides it.
  useEffect(() => {
    if (selected && !visible.some((node) => node.id === selected)) setSelected(null);
  }, [selected, visible]);

  // Deep link: ?node=slug is read once and then kept in sync.
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("node");
    if (requested && nodes.some((node) => node.id === requested)) setSelected(requested);
  }, [nodes]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (selected) url.searchParams.set("node", selected);
    else url.searchParams.delete("node");
    window.history.replaceState(null, "", url.toString());
  }, [selected]);

  // Context menu: focus its first item, close on outside press, and drop it when its node is filtered out.
  useEffect(() => {
    if (!menu) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onPointer = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenu(null);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [menu]);

  useEffect(() => {
    if (menu && !visible.some((node) => node.id === menu.id)) setMenu(null);
  }, [menu, visible]);

  // Wheel zoom needs a non-passive listener to prevent page scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = svg.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const vx = ((event.clientX - rect.left) * WIDTH) / rect.width;
      const vy = ((event.clientY - rect.top) * HEIGHT) / rect.height;
      setView((previous) => {
        const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
        const scale = clamp(previous.scale * factor, MIN_SCALE, MAX_SCALE);
        const ratio = scale / previous.scale;
        return {
          scale,
          x: vx - (vx - previous.x) * ratio,
          y: vy - (vy - previous.y) * ratio,
        };
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  function zoomBy(factor: number) {
    setView((previous) => {
      const scale = clamp(previous.scale * factor, MIN_SCALE, MAX_SCALE);
      const ratio = scale / previous.scale;
      const cx = WIDTH / 2;
      const cy = HEIGHT / 2;
      return {
        scale,
        x: cx - (cx - previous.x) * ratio,
        y: cy - (cy - previous.y) * ratio,
      };
    });
  }

  function centerOn(id: string) {
    const point = positions[id];
    if (!point) return;
    setView((previous) => ({
      ...previous,
      x: WIDTH / 2 - point.x * previous.scale,
      y: HEIGHT / 2 - point.y * previous.scale,
    }));
  }

  function openMenuAt(id: string, clientX?: number, clientY?: number) {
    const container = containerRef.current;
    const point = positions[id];
    if (!container || !point) return;
    const rect = container.getBoundingClientRect();
    let x = 8;
    let y = 8;
    if (rect.width && rect.height) {
      if (clientX !== undefined && clientY !== undefined) {
        x = clientX - rect.left;
        y = clientY - rect.top;
      } else {
        x = ((view.x + point.x * view.scale) * rect.width) / WIDTH;
        y = ((view.y + point.y * view.scale) * rect.height) / HEIGHT;
      }
    }
    setSelected(id);
    setMenu({
      id,
      x: clamp(x, 8, Math.max(8, rect.width - 232)),
      y: clamp(y, 8, Math.max(8, rect.height - 220)),
    });
  }

  function closeMenu(returnFocus = true) {
    if (menu && returnFocus) document.getElementById(`concept-node-${menu.id}`)?.focus();
    setMenu(null);
  }

  function onMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      closeMenu();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      items[(index + step + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setMenu(null);
    }
  }

  function onPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || dragRef.current || nodeDragRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y,
      unitsPerPixel: WIDTH / rect.width,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  }

  function startNodeDrag(event: React.PointerEvent<SVGGElement>, id: string) {
    event.stopPropagation();
    if (event.button !== 0) return;
    const svg = svgRef.current;
    const rect = svg?.getBoundingClientRect();
    const point = positions[id];
    if (!svg || !rect?.width || !point) return;
    nodeDragRef.current = {
      id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: point.x,
      originY: point.y,
      unitsPerPixel: WIDTH / rect.width,
      scale: view.scale,
      moved: false,
    };
    svg.setPointerCapture(event.pointerId);
    setDraggingNode(id);
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    const nodeDrag = nodeDragRef.current;
    if (nodeDrag && nodeDrag.pointerId === event.pointerId) {
      const dx = ((event.clientX - nodeDrag.startX) * nodeDrag.unitsPerPixel) / nodeDrag.scale;
      const dy = ((event.clientY - nodeDrag.startY) * nodeDrag.unitsPerPixel) / nodeDrag.scale;
      if (Math.hypot(dx, dy) > 2) nodeDrag.moved = true;
      setManual((previous) => ({
        ...previous,
        [nodeDrag.id]: { x: nodeDrag.originX + dx, y: nodeDrag.originY + dy },
      }));
      return;
    }

    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    setView((previous) => ({
      ...previous,
      x: drag.originX + (event.clientX - drag.startX) * drag.unitsPerPixel,
      y: drag.originY + (event.clientY - drag.startY) * drag.unitsPerPixel,
    }));
  }

  function endDrag(event: React.PointerEvent<SVGSVGElement>) {
    const nodeDrag = nodeDragRef.current;
    if (nodeDrag && nodeDrag.pointerId === event.pointerId) {
      if (nodeDrag.moved) lastDragEndRef.current = Date.now();
      nodeDragRef.current = null;
      setDraggingNode(null);
      if (svgRef.current?.hasPointerCapture(event.pointerId)) {
        svgRef.current.releasePointerCapture(event.pointerId);
      }
      return;
    }
    if (dragRef.current?.pointerId === event.pointerId) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
      dragRef.current = null;
      setDragging(false);
    }
  }

  function moveFocus(nodeId: string, dx: number, dy: number) {
    const from = positions[nodeId];
    if (!from) return;
    let best: string | null = null;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const candidate of visible) {
      if (candidate.id === nodeId) continue;
      const point = positions[candidate.id];
      if (!point) continue;
      const ox = point.x - from.x;
      const oy = point.y - from.y;
      const distance = Math.hypot(ox, oy);
      if (distance === 0) continue;
      const alignment = (ox * dx + oy * dy) / distance;
      if (alignment <= 0.3) continue;
      const score = distance / alignment;
      if (score < bestScore) {
        bestScore = score;
        best = candidate.id;
      }
    }
    if (best) {
      setSelected(best);
      document.getElementById(`concept-node-${best}`)?.focus();
    }
  }

  function onNodeKeyDown(event: React.KeyboardEvent<SVGGElement>, nodeId: string) {
    const isSelected = selected === nodeId;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      setSelected(isSelected ? null : nodeId);
    } else if (event.key === "Escape") {
      setSelected(null);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveFocus(nodeId, 1, 0);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveFocus(nodeId, -1, 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      moveFocus(nodeId, 0, -1);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      moveFocus(nodeId, 0, 1);
    } else if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      openMenuAt(nodeId);
    }
  }

  const selectClass =
    "rounded-full bg-wood px-3 py-1 font-label text-xs text-faded outline outline-1 outline-outline-quiet hover:text-gold focus-visible:text-gold";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter nodes by kind">
          {KINDS.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setKind(option)}
              aria-pressed={kind === option}
              className={`rounded-full px-3 py-1 font-label text-xs capitalize transition-colors ${
                kind === option ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded hover:text-gold"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 font-label text-xs text-outline">
          <span className="sr-only">Search nodes</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search nodes…"
            aria-label="Search nodes"
            className="w-40 rounded-full bg-wood px-3 py-1 font-label text-xs text-parchment outline outline-1 outline-outline-quiet placeholder:text-outline focus-visible:text-gold sm:w-52"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {eras.length > 0 && (
          <label className="flex items-center gap-1.5 font-label text-xs text-outline">
            Era
            <select value={era} onChange={(event) => setEra(event.target.value)} className={selectClass} aria-label="Filter by era">
              <option value="">All eras</option>
              {eras.map((option) => (
                <option key={option} value={option}>{option.replace(/-/g, " ")}</option>
              ))}
            </select>
          </label>
        )}
        {schools.length > 0 && (
          <label className="flex items-center gap-1.5 font-label text-xs text-outline">
            School
            <select value={school} onChange={(event) => setSchool(event.target.value)} className={selectClass} aria-label="Filter by school">
              <option value="">All schools</option>
              {schools.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        )}
        <button type="button" onClick={() => setShowLabels((value) => !value)} aria-pressed={showLabels} className={selectClass}>
          Labels
        </button>
        {selected && (
          <button type="button" onClick={() => setSelected(null)} className={selectClass}>
            Clear
          </button>
        )}

        <div className="ml-auto flex items-center gap-1.5" role="group" aria-label="Zoom and view">
          <button type="button" onClick={() => zoomBy(1 / 1.25)} aria-label="Zoom out" className={selectClass}>−</button>
          <span className="min-w-12 text-center font-label text-xs text-outline" aria-live="polite">
            {Math.round(view.scale * 100)}%
          </span>
          <button type="button" onClick={() => zoomBy(1.25)} aria-label="Zoom in" className={selectClass}>+</button>
          <button type="button" onClick={() => setView({ x: 0, y: 0, scale: 1 })} className={selectClass}>Reset view</button>
          <button type="button" onClick={() => setManual({})} className={selectClass}>Re-layout</button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div ref={containerRef} className="relative overflow-hidden rounded-2xl bg-ink-deep outline outline-1 outline-outline-quiet">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="group"
            aria-label={`Interactive concept graph with ${visible.length} nodes and ${visibleEdges.length} connections`}
            className={`h-auto w-full ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
            style={{ touchAction: "none", userSelect: "none" }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onDoubleClick={() => setView({ x: 0, y: 0, scale: 1 })}
          >
            <defs>
              <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                <path d="M 32 0 L 0 0 0 32" fill="none" stroke={OUTLINE_QUIET} strokeOpacity="0.5" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width={WIDTH} height={HEIGHT} fill="url(#grid)" />

            {visible.length === 0 && (
              <text
                x={WIDTH / 2}
                y={HEIGHT / 2}
                textAnchor="middle"
                fill={OUTLINE}
                fontSize={14}
                fontFamily="Georgia, serif"
              >
                No nodes match these filters.
              </text>
            )}

            <g transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
              {visibleEdges.map((edge) => {
                const a = positions[edge.source];
                const b = positions[edge.target];
                if (!a || !b) return null;
                const active = selected !== null && (edge.source === selected || edge.target === selected);
                return (
                  <g key={`${edge.source}-${edge.target}`}>
                    <line
                      x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                      stroke={active ? ANTIQUE_GOLD : OUTLINE_QUIET}
                      strokeWidth={active ? 2 : 1}
                      strokeOpacity={selected && !active ? 0.25 : 0.9}
                    />
                    {(showLabels || active) && (
                      <text
                        x={(a.x + b.x) / 2}
                        y={(a.y + b.y) / 2}
                        textAnchor="middle"
                        fontSize={8.5}
                        fontFamily="Arial, sans-serif"
                        fill={active ? ANTIQUE_GOLD : OUTLINE}
                        opacity={active ? 1 : 0.55}
                        stroke={DEEP_INK}
                        strokeWidth={2.5}
                        paintOrder="stroke"
                        style={{ pointerEvents: "none" }}
                      >
                        {edge.kind.replace(/-/g, " ")}
                      </text>
                    )}
                  </g>
                );
              })}

              {visible.map((node) => {
                const point = positions[node.id];
                if (!point) return null;
                const isSelected = selected === node.id;
                const isNeighbour = neighbours.has(node.id);
                const dimmed = selected !== null && !isNeighbour;
                const lines = wrap(node.label);
                const fill = nodeFill(node.kind);
                const stroke = isSelected ? ANTIQUE_GOLD : isNeighbour && selected ? SAND : OUTLINE_QUIET;
                const strokeWidth = isSelected ? 2.5 : 1.5;
                const isDragging = draggingNode === node.id;
                return (
                  <g
                    key={node.id}
                    id={`concept-node-${node.id}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.kind}: ${node.label}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      if (Date.now() - lastDragEndRef.current < 250) return;
                      setSelected(isSelected ? null : node.id);
                    }}
                    onKeyDown={(event) => onNodeKeyDown(event, node.id)}
                    onFocus={() => setFocusedNode(node.id)}
                    onBlur={() => setFocusedNode((current) => (current === node.id ? null : current))}
                    onPointerDown={(event) => startNodeDrag(event, node.id)}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      openMenuAt(node.id, event.clientX, event.clientY);
                    }}
                    className="cursor-pointer focus-visible:outline-none"
                    opacity={dimmed ? 0.3 : 1}
                    style={{
                      transform: `translate(${point.x}px, ${point.y}px)`,
                      transition: isDragging ? "none" : "transform 180ms ease-out",
                    }}
                  >
                    <g
                      style={{
                        transform: isDragging ? "scale(1.08)" : "scale(1)",
                        transition: "transform 120ms ease-out",
                      }}
                    >
                      {focusedNode === node.id && (
                        <circle
                          r={focusRadius(node.kind)}
                          fill="none"
                          stroke={ANTIQUE_GOLD}
                          strokeWidth={1.5}
                          strokeDasharray="4 3"
                        />
                      )}
                      {node.kind === "thinker" ? (
                        <circle r={30} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
                      ) : node.kind === "school" ? (
                        <rect x={-40} y={-20} width={80} height={40} rx={20} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
                      ) : node.kind === "work" ? (
                        <rect x={-20} y={-20} width={40} height={40} transform="rotate(45)" fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
                      ) : (
                        <rect x={-42} y={-22} width={84} height={44} rx={8} fill={fill} stroke={stroke} strokeWidth={strokeWidth} />
                      )}
                      {lines.map((line, index) => (
                        <text
                          key={index}
                          x={0}
                          y={(index - (lines.length - 1) / 2) * 12 + 3.5}
                          textAnchor="middle"
                          fill={isSelected ? ANTIQUE_GOLD : PARCHMENT}
                          fontSize={10}
                          fontFamily="Arial, sans-serif"
                          style={{ pointerEvents: "none" }}
                        >
                          {line}
                        </text>
                      ))}
                    </g>
                  </g>
                );
              })}
            </g>
          </svg>
          <p className="border-t border-outline-quiet px-4 py-2 font-label text-[11px] text-outline" aria-live="polite">
            {visible.length} of {nodes.length} nodes · {visibleEdges.length} connections · drag nodes or the canvas, scroll or ± to zoom, Enter to focus, right-click for info
          </p>

          {menu && menuNode && (
            <div
              ref={menuRef}
              role="menu"
              aria-label={`Information for ${menuNode.label}`}
              onKeyDown={onMenuKeyDown}
              className="absolute z-20 w-56 rounded-xl bg-desk p-2 font-label text-xs shadow-xl outline outline-1 outline-outline-quiet"
              style={{ left: menu.x, top: menu.y }}
            >
              <div className="px-2 pb-2 pt-1">
                <p className="text-[10px] uppercase tracking-wider text-gold">{menuNode.kind}</p>
                <p className="font-headline text-base text-parchment">{menuNode.label}</p>
                <p className="mt-1 text-outline">
                  {[menuNode.era?.replace(/-/g, " "), menuNode.school].filter(Boolean).join(" · ") || "No metadata"}
                </p>
                <p className="mt-0.5 text-outline">
                  {visibleEdges.filter((edge) => edge.source === menuNode.id || edge.target === menuNode.id).length} connections in view
                </p>
              </div>
              <div className="my-1 h-px bg-outline-quiet" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  centerOn(menuNode.id);
                  setMenu(null);
                }}
                className="block w-full rounded-md px-2 py-1.5 text-left text-faded hover:bg-wood hover:text-gold focus:bg-wood focus:text-gold focus:outline-none"
              >
                Center in graph
              </button>
              <Link
                role="menuitem"
                href={menuNode.href}
                onClick={() => setMenu(null)}
                className="block w-full rounded-md px-2 py-1.5 text-left text-faded hover:bg-wood hover:text-gold focus:bg-wood focus:text-gold focus:outline-none"
              >
                Read the full article
              </Link>
              <Link
                role="menuitem"
                href={menuNode.scenarioId ? `/campaign/${menuNode.scenarioId}` : "/campaign"}
                onClick={() => setMenu(null)}
                className="block w-full rounded-md px-2 py-1.5 text-left text-faded hover:bg-wood hover:text-gold focus:bg-wood focus:text-gold focus:outline-none"
              >
                Open in campaign
              </Link>
            </div>
          )}
        </div>

        <aside className="card p-5" aria-live="polite">
          {detail ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-label text-[11px] uppercase tracking-wider text-gold">{detail.kind}</p>
                  <h2 className="mt-1 font-headline text-2xl">{detail.label}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => centerOn(detail.id)}
                  className="rounded-full bg-wood px-2.5 py-1 font-label text-[11px] text-faded hover:text-gold"
                >
                  Center
                </button>
              </div>
              <ul className="mt-4 space-y-1.5 font-label text-xs text-faded" aria-label="Connections">
                {visibleEdges
                  .filter((edge) => edge.source === detail.id || edge.target === detail.id)
                  .map((edge) => {
                    const otherId = edge.source === detail.id ? edge.target : edge.source;
                    const other = nodes.find((node) => node.id === otherId);
                    return (
                      <li key={`${edge.source}-${edge.target}-${edge.kind}`} className="flex justify-between gap-2">
                        <span className="text-outline">{edge.kind.replace(/-/g, " ")}</span>
                        <button
                          type="button"
                          onClick={() => setSelected(otherId)}
                          className="text-right text-parchment hover:text-gold"
                        >
                          {other?.label ?? otherId}
                        </button>
                      </li>
                    );
                  })}
              </ul>
              <Link href={detail.href} className="btn-primary mt-5 w-full">
                Read the full article
              </Link>
              <Link
                href={detail.scenarioId ? `/campaign/${detail.scenarioId}` : "/campaign"}
                className="mt-3 block text-center font-label text-xs text-gold hover:underline"
              >
                Open in campaign →
              </Link>
            </>
          ) : (
            <>
              <p className="font-label text-[11px] uppercase tracking-wider text-gold">Node detail</p>
              <p className="mt-2 font-body text-sm leading-relaxed text-faded">
                Select a node to see its type, its connections and a link to the full article. Use the
                arrow keys to move between nodes when one has focus.
              </p>
              <dl className="mt-4 space-y-2 font-label text-xs">
                <div className="flex items-center gap-2"><span className="h-4 w-4 rounded-full border border-outline" aria-hidden="true" /><dt className="text-faded">Thinker</dt></div>
                <div className="flex items-center gap-2"><span className="h-3.5 w-5 rounded border border-outline" aria-hidden="true" /><dt className="text-faded">Idea</dt></div>
                <div className="flex items-center gap-2"><span className="h-3.5 w-5 rounded-full bg-blue-container" aria-hidden="true" /><dt className="text-faded">School</dt></div>
                <div className="flex items-center gap-2"><span className="h-3 w-3 rotate-45 border border-outline" aria-hidden="true" /><dt className="text-faded">Work</dt></div>
              </dl>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
