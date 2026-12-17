import { createRng } from "@/lib/prng";

/**
 * ADR-0020: pure Lights Out helpers. Pressing a light toggles it and its
 * orthogonal neighbours; the puzzle is solved when every light is off.
 */

export interface LightsOutState {
  size: number;
  initial: boolean[];
  lights: boolean[];
  presses: number;
  hintsUsed: number;
}

function press(lights: boolean[], size: number, index: number): void {
  const row = Math.floor(index / size);
  const col = index % size;
  lights[index] = !lights[index];
  if (row > 0) lights[index - size] = !lights[index - size];
  if (row < size - 1) lights[index + size] = !lights[index + size];
  if (col > 0) lights[index - 1] = !lights[index - 1];
  if (col < size - 1) lights[index + 1] = !lights[index + 1];
}

export function generateLightsOut(
  seed: number,
  config?: { size?: number; toggles?: number },
): LightsOutState {
  const rng = createRng(seed);
  const size = Math.max(3, Math.min(7, config?.size ?? 5));
  const lights = Array<boolean>(size * size).fill(false);
  const toggles = Math.max(3, config?.toggles ?? size + 1);
  for (let count = 0; count < toggles; count += 1) {
    press(lights, size, Math.floor(rng() * lights.length));
  }
  if (lights.every((lit) => !lit)) press(lights, size, Math.floor(lights.length / 2));
  return { size, initial: [...lights], lights, presses: 0, hintsUsed: 0 };
}

export function toggleLightsOut(state: LightsOutState, index: number): LightsOutState {
  if (index < 0 || index >= state.lights.length) return state;
  const lights = [...state.lights];
  press(lights, state.size, index);
  return { ...state, lights, presses: state.presses + 1 };
}

export function resetLightsOut(state: LightsOutState): LightsOutState {
  return { ...state, lights: [...state.initial], presses: 0 };
}

export function isLightsOutSolved(state: LightsOutState): boolean {
  return state.lights.every((lit) => !lit);
}

/** Classic chase solver: try every first-row pattern (2^size), chase downward. */
export function lightsOutSolution(state: LightsOutState): number[] | null {
  const { size } = state;
  for (let mask = 0; mask < 1 << size; mask += 1) {
    const grid = [...state.lights];
    const presses: number[] = [];
    for (let col = 0; col < size; col += 1) {
      if (mask & (1 << col)) {
        press(grid, size, col);
        presses.push(col);
      }
    }
    for (let row = 1; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        const above = (row - 1) * size + col;
        if (grid[above]) {
          const index = row * size + col;
          press(grid, size, index);
          presses.push(index);
        }
      }
    }
    if (grid.slice((size - 1) * size).every((lit) => !lit)) return presses;
  }
  return null;
}

export function lightsOutHint(state: LightsOutState): LightsOutState | null {
  const solution = lightsOutSolution(state);
  if (!solution || solution.length === 0) return null;
  const next = toggleLightsOut(state, solution[0]);
  return { ...next, hintsUsed: state.hintsUsed + 1 };
}
