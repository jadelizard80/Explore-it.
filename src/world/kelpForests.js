import { balance } from "../config/balance.js";
import { insideMeadow } from "./meadows.js";
import { REACH, nearestIsland } from "./islands.js";

// Kelp forests: rare square areas of the reef. Nothing here touches the
// renderer, so coral, the kelp and the sonar share one layout.
const { size, nearest, spacing } = balance.kelp;
const half = size / 2;
// The first forest lies south of the start.
const first = [half, nearest + half];
const fract = (n) => n - Math.floor(n);
const hash = (i, j, k) =>
  fract(Math.sin(i * 91.7 + j * 263.3 + k * 47.9) * 43758.545);

function clear(x, z) {
  const island = nearestIsland(x, z);
  return (
    insideMeadow(x, z) < -half - 10 &&
    Math.hypot(island.x - x, island.z - z) > half * Math.SQRT2 + REACH + 10
  );
}
const known = new Map();
export function forestAt(i, j) {
  const key = i + "," + j;
  if (known.has(key)) return known.get(key);
  const x = first[0] + i * spacing,
    z = first[1] + j * spacing;
  let spot = { x, z };
  // Move the others a little, and off any seagrass plain or island.
  if (i || j)
    for (let k = 0; k < 60; k++) {
      const shift = (n) => (hash(i, j, 2 * k + n) - 0.5) * 0.3 * spacing;
      spot = { x: x + shift(1), z: z + shift(2) };
      if (clear(spot.x, spot.z)) break;
    }
  if (known.size >= 64) known.clear();
  known.set(key, spot);
  return spot;
}
export function nearestForest(x, z) {
  const i = Math.round((x - first[0]) / spacing),
    j = Math.round((z - first[1]) / spacing);
  let best,
    least = Infinity;
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++) {
      const f = forestAt(a, b);
      const d = Math.max(Math.abs(x - f.x), Math.abs(z - f.z));
      if (d < least) {
        least = d;
        best = f;
      }
    }
  return best;
}
// Metres from this point to the edge of a forest. Negative values are outside.
export function insideForest(x, z) {
  const f = nearestForest(x, z);
  return half - Math.max(Math.abs(x - f.x), Math.abs(z - f.z));
}
