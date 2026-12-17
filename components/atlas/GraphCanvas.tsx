"use client";

import { useMemo, useState } from "react";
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
}

export interface ConceptEdge {
  source: string;
  target: string;
  kind: string;
}

const WIDTH = 800;
const HEIGHT = 520;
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

/** ADR-0018: custom SVG concept graph with a deterministic force layout. */
export function GraphCanvas({ nodes, edges }: { nodes: ConceptNode[]; edges: ConceptEdge[] }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all");
  const [selected, setSelected] = useState<string | null>(null);

  const visible = useMemo(
    () => nodes.filter((node) => kind === "all" || node.kind === kind),
    [nodes, kind],
  );
  const idsKey = visible.map((n) => n.id).join(",");
  const visibleEdges = useMemo(() => {
    const ids = new Set(visible.map((n) => n.id));
    return edges.filter((e) => ids.has(e.source) && ids.has(e.target));
  }, [visible, edges]);
  const positions = useMemo(
    () => forceLayout(visible.map((n) => n.id), visibleEdges, { width: WIDTH, height: HEIGHT }),
    // idsKey stands in for the id array; visibleEdges changes with it
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [idsKey, visibleEdges],
  );

  const neighbours = useMemo(() => {
    if (!selected) return new Set<string>();
    const set = new Set<string>([selected]);
    for (const edge of visibleEdges) {
      if (edge.source === selected) set.add(edge.target);
      if (edge.target === selected) set.add(edge.source);
    }
    return set;
  }, [selected, visibleEdges]);

  const detail = nodes.find((n) => n.id === selected);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter nodes by kind">
          {KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={`rounded-full px-3 py-1 font-label text-xs capitalize transition-colors ${
                kind === k ? "bg-gold-leaf text-ink-on-gold" : "bg-wood text-faded hover:text-gold"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <p className="font-label text-xs text-outline">
            {visible.length} of {nodes.length} nodes · tap a node to focus
          </p>
          {selected && (
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-full bg-wood px-3 py-1 font-label text-xs text-faded hover:text-gold"
            >
              Clear selection
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="overflow-x-auto rounded-2xl bg-ink-deep outline outline-1 outline-outline-quiet">
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label={`Concept graph with ${visible.length} nodes and ${visibleEdges.length} connections`}
            className="h-auto min-w-[640px] w-full"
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
                No nodes match this filter.
              </text>
            )}

            {visibleEdges.map((edge) => {
              const a = positions[edge.source];
              const b = positions[edge.target];
              if (!a || !b) return null;
              const active = selected !== null && (edge.source === selected || edge.target === selected);
              return (
                <line
                  key={`${edge.source}-${edge.target}`}
                  x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                  stroke={active ? ANTIQUE_GOLD : OUTLINE_QUIET}
                  strokeWidth={active ? 2 : 1}
                  strokeOpacity={selected && !active ? 0.25 : 0.9}
                />
              );
            })}

            {visible.map((node) => {
              const point = positions[node.id];
              if (!point) return null;
              const isSelected = selected === node.id;
              const isNeighbour = neighbours.has(node.id);
              const dimmed = selected !== null && !isNeighbour;
              const lines = wrap(node.label);
              const fill = node.kind === "thinker" ? READING_DESK : node.kind === "idea" ? WOOD : node.kind === "school" ? BLUE_CONTAINER : DEEP_INK;
              const stroke = isSelected ? ANTIQUE_GOLD : isNeighbour && selected ? SAND : OUTLINE_QUIET;
              return (
                <g
                  key={node.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.kind}: ${node.label}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelected(isSelected ? null : node.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelected(isSelected ? null : node.id);
                    }
                  }}
                  className="cursor-pointer focus-visible:outline-none"
                  opacity={dimmed ? 0.3 : 1}
                >
                  {node.kind === "thinker" ? (
                    <circle cx={point.x} cy={point.y} r={30} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.5 : 1.5} />
                  ) : node.kind === "school" ? (
                    <rect x={point.x - 40} y={point.y - 20} width={80} height={40} rx={20} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.5 : 1.5} />
                  ) : node.kind === "work" ? (
                    <rect x={point.x - 20} y={point.y - 20} width={40} height={40} transform={`rotate(45 ${point.x} ${point.y})`} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.5 : 1.5} />
                  ) : (
                    <rect x={point.x - 42} y={point.y - 22} width={84} height={44} rx={8} fill={fill} stroke={stroke} strokeWidth={isSelected ? 2.5 : 1.5} />
                  )}
                  {lines.map((line, i) => (
                    <text
                      key={i}
                      x={point.x}
                      y={point.y + (i - (lines.length - 1) / 2) * 12 + 3.5}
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
              );
            })}
          </svg>
        </div>

        <aside className="card p-5" aria-live="polite">
          {detail ? (
            <>
              <p className="font-label text-[11px] uppercase tracking-wider text-gold">{detail.kind}</p>
              <h2 className="mt-1 font-headline text-2xl">{detail.label}</h2>
              <ul className="mt-4 space-y-1.5 font-label text-xs text-faded" aria-label="Connections">
                {visibleEdges
                  .filter((e) => e.source === detail.id || e.target === detail.id)
                  .map((e) => {
                    const otherId = e.source === detail.id ? e.target : e.source;
                    const other = nodes.find((n) => n.id === otherId);
                    return (
                      <li key={`${e.source}-${e.target}-${e.kind}`} className="flex justify-between gap-2">
                        <span className="text-outline">{e.kind.replace(/-/g, " ")}</span>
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
              <Link href="/campaign" className="mt-3 block text-center font-label text-xs text-gold hover:underline">
                Open in campaign →
              </Link>
            </>
          ) : (
            <>
              <p className="font-label text-[11px] uppercase tracking-wider text-gold">Node detail</p>
              <p className="mt-2 font-body text-sm leading-relaxed text-faded">
                Select a node to see its type, its connections and a link to the full article.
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
