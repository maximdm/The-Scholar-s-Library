/**
 * ADR-0018: deterministic force-directed layout for the concept graph.
 * Pure, dependency-free and testable: the same input always yields the same output.
 */

export interface LayoutEdge {
  source: string;
  target: string;
}

export interface LayoutOptions {
  width: number;
  height: number;
  iterations?: number;
  padding?: number;
}

export interface Point {
  x: number;
  y: number;
}

export function forceLayout(
  nodeIds: string[],
  edges: LayoutEdge[],
  options: LayoutOptions,
): Record<string, Point> {
  const { width, height, iterations = 260, padding = 56 } = options;
  const n = nodeIds.length;
  if (n === 0) return {};

  const cx = width / 2;
  const cy = height / 2;
  const radius = Math.max(10, Math.min(width, height) / 2 - padding);
  const positions = new Map<string, Point>();
  nodeIds.forEach((id, i) => {
    const angle = (i / n) * Math.PI * 2;
    positions.set(id, { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
  });
  if (n === 1) return { [nodeIds[0]]: { x: cx, y: cy } };

  const k = Math.sqrt(((width - 2 * padding) * (height - 2 * padding)) / n) * 0.9;
  const known = new Set(nodeIds);
  const links = edges.filter((e) => known.has(e.source) && known.has(e.target));

  for (let iteration = 0; iteration < iterations; iteration++) {
    const disp = new Map<string, Point>(nodeIds.map((id) => [id, { x: 0, y: 0 }]));

    // Repulsion between every pair.
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const a = nodeIds[i];
        const b = nodeIds[j];
        const pa = positions.get(a)!;
        const pb = positions.get(b)!;
        let dx = pa.x - pb.x;
        let dy = pa.y - pb.y;
        const distance = Math.hypot(dx, dy) || 0.01;
        const force = (k * k) / distance;
        dx = (dx / distance) * force;
        dy = (dy / distance) * force;
        const da = disp.get(a)!;
        const db = disp.get(b)!;
        da.x += dx; da.y += dy;
        db.x -= dx; db.y -= dy;
      }
    }

    // Spring attraction along edges.
    for (const edge of links) {
      const pa = positions.get(edge.source)!;
      const pb = positions.get(edge.target)!;
      let dx = pa.x - pb.x;
      let dy = pa.y - pb.y;
      const distance = Math.hypot(dx, dy) || 0.01;
      const force = (distance * distance) / k;
      dx = (dx / distance) * force;
      dy = (dy / distance) * force;
      const da = disp.get(edge.source)!;
      const db = disp.get(edge.target)!;
      da.x -= dx; da.y -= dy;
      db.x += dx; db.y += dy;
    }

    // Gravity toward the centre with cooling.
    const temperature = (1 - iteration / iterations) ** 2 * 12 + 0.4;
    for (const id of nodeIds) {
      const point = positions.get(id)!;
      const delta = disp.get(id)!;
      delta.x += (cx - point.x) * 0.02;
      delta.y += (cy - point.y) * 0.02;
      const length = Math.hypot(delta.x, delta.y) || 0.01;
      point.x += (delta.x / length) * Math.min(length, temperature);
      point.y += (delta.y / length) * Math.min(length, temperature);
      point.x = Math.min(width - padding, Math.max(padding, point.x));
      point.y = Math.min(height - padding, Math.max(padding, point.y));
    }
  }

  return Object.fromEntries(positions);
}
