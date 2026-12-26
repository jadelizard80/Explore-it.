import { MathUtils } from "three";

// The shape of a split boulder. The mesh, the fish in its cracks and a player
// who has become a small animal all use it.
const { sin, cos, PI } = Math;
const smoothstep = (lo, hi, value) => MathUtils.smoothstep(value, lo, hi);
export function rockWidth(rock, t) {
  return rock.radius * Math.pow(Math.max(0, 1 - Math.max(0, t) ** 3), 0.36);
}
export const slots = [0.35, 0.58, 0.24];

// Each split winds up the rock. Use the same centre line for the cut in
// the mesh and the route that a fish follows between its walls.
export function angleAt(rock, k, t) {
  const a = rock.seed + k * 2.094;
  return (
    a +
    0.86 +
    0.18 * sin(8 * t + a) +
    0.052 * sin(31 * t + 2 * a) +
    0.36 * (t - 0.4) * cos(a)
  );
}

// Radius, height above the sand and crack depth of the carved surface.
export function carve(rock, a, t) {
  let split = 0;
  for (let k = 0; k < slots.length; k++) {
    const delta = a - angleAt(rock, k, t);
    const gap = Math.abs(Math.atan2(sin(delta), cos(delta)));
    const open = 1 - smoothstep(0.1, 0.45, Math.abs(t - slots[k]));
    split = Math.max(
      split,
      (1 - smoothstep(0.105, 0.216, gap)) * (0.065 + 0.935 * open),
    );
  }
  const q = rock.seed + a * 3;
  const rough =
    0.15 * sin(q + t * 4) +
    0.085 * cos(7 * a - 8 * t) +
    0.07 * sin(13 * a + t * 32) +
    0.044 * sin(37 * a + 45 * t);
  const r = Math.max(
    0,
    rockWidth(rock, t) + (rough - 1.85 * split) * (1 - smoothstep(0.78, 1, t)),
  );
  const y = t * rock.height + 0.085 * sin(a * 5 + 7 * t) * sin(t * PI);
  return [r, y, split];
}
