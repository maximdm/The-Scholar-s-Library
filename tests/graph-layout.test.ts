import { describe, expect, it } from "vitest";
import { forceLayout } from "@/lib/graph/layout";
import { loadAllArticles } from "@/lib/content/loader";
import { buildGraph } from "@/lib/graph/build";

describe("forceLayout", () => {
  const ids = ["a", "b", "c", "d", "e"];
  const edges = [{ source: "a", target: "b" }, { source: "b", target: "c" }];
  const options = { width: 800, height: 520 };

  it("is deterministic", () => {
    expect(forceLayout(ids, edges, options)).toEqual(forceLayout(ids, edges, options));
  });

  it("keeps every node inside the padded viewport", () => {
    const positions = forceLayout(ids, edges, options);
    for (const id of ids) {
      expect(positions[id].x).toBeGreaterThanOrEqual(56 - 0.001);
      expect(positions[id].x).toBeLessThanOrEqual(800 - 56 + 0.001);
      expect(positions[id].y).toBeGreaterThanOrEqual(56 - 0.001);
      expect(positions[id].y).toBeLessThanOrEqual(520 - 56 + 0.001);
    }
  });

  it("separates nodes rather than stacking them", () => {
    const positions = Object.values(forceLayout(ids, edges, options));
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        expect(Math.hypot(positions[i].x - positions[j].x, positions[i].y - positions[j].y)).toBeGreaterThan(20);
      }
    }
  });

  it("pulls connected nodes closer than the average pair", () => {
    const positions = forceLayout(ids, edges, options);
    const distance = (a: string, b: string) =>
      Math.hypot(positions[a].x - positions[b].x, positions[a].y - positions[b].y);
    const all: number[] = [];
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) all.push(distance(ids[i], ids[j]));
    }
    const average = all.reduce((sum, d) => sum + d, 0) / all.length;
    expect(distance("a", "b")).toBeLessThan(average);
  });

  it("handles empty and single-node input", () => {
    expect(forceLayout([], [], options)).toEqual({});
    const single = forceLayout(["only"], [], options);
    expect(single.only).toEqual({ x: 400, y: 260 });
  });

  it("lays out the real atlas graph without errors", () => {
    const { nodes, edges } = buildGraph(loadAllArticles().map((a) => a.frontmatter));
    const positions = forceLayout(nodes.map((n) => n.id), edges, options);
    expect(Object.keys(positions)).toHaveLength(nodes.length);
  });
});
