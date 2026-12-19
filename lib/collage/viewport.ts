/** Pure viewport maths for the Collage Desk: pan and zoom over a fixed world. */

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

/** The desk's world in desk coordinates. The viewport shows part of it. */
export const WORLD_WIDTH = 1600;
export const WORLD_HEIGHT = 1200;

export const MIN_ZOOM = 0.4;
export const MAX_ZOOM = 2;

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

/** Zoom by a factor while keeping the viewport point (cx, cy) fixed under the cursor. */
export function zoomAt(view: Viewport, factor: number, cx: number, cy: number): Viewport {
  const zoom = clampZoom(view.zoom * factor);
  const k = zoom / view.zoom;
  return { zoom, x: cx - (cx - view.x) * k, y: cy - (cy - view.y) * k };
}

/** Convert a viewport-relative point into desk (world) coordinates. */
export function toWorld(view: Viewport, px: number, py: number): { x: number; y: number } {
  return { x: (px - view.x) / view.zoom, y: (py - view.y) / view.zoom };
}

/** Keep an object of the given size inside the world. */
export function clampToWorld(
  x: number,
  y: number,
  width: number,
  height: number,
  worldWidth = WORLD_WIDTH,
  worldHeight = WORLD_HEIGHT,
): { x: number; y: number } {
  return {
    x: Math.min(Math.max(0, x), Math.max(0, worldWidth - width)),
    y: Math.min(Math.max(0, y), Math.max(0, worldHeight - height)),
  };
}
