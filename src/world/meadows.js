import { nearestForest } from "./kelpForests.js";
import { balance } from "../config/balance.js";

// Seagrass plains: square areas of the sandy floor, far apart. Nothing here
// touches the renderer, so coral, boulders and the grass share one layout.
const { size, nearest, spacing } = balance.seagrass;
const half = size / 2;
// The first plain lies west of the start, on the other side from the island.
const first = [-(nearest + half), -10];
const fract = (n) => n - Math.floor(n);
const hash = (i, j, k) =>
  fract(Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.545);

export function meadowAt(i, j) {
  // Move the others a little, so they do not form a grid.
  const shift = (k) =>
    i || j ? (hash(i, j, k) - 0.5) * 0.4 * (spacing - size) : 0;
  const x = first[0] + i * spacing + shift(1);
  let z = first[1] + j * spacing + shift(2);
  // Move overlapping plains just beyond the forest, with a 10 m sand gap.
  const forest = nearestForest(x, z);
  const gap = balance.kelp.size / 2 + half + 10;
  if (Math.abs(x - forest.x) < gap && Math.abs(z - forest.z) < gap)
    z = forest.z + (z < forest.z ? -gap : gap);
  return { x, z };
}
// Metres from this point to the edge of a plain. Negative values are outside.
export function insideMeadow(x, z) {
  const m = nearestMeadow(x, z);
  return half - Math.max(Math.abs(x - m.x), Math.abs(z - m.z));
}
export function nearestMeadow(x, z) {
  const i = Math.round((x - first[0]) / spacing),
    j = Math.round((z - first[1]) / spacing);
  let best,
    least = Infinity;
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++) {
      const m = meadowAt(a, b);
      const d = Math.max(Math.abs(x - m.x), Math.abs(z - m.z));
      if (d < least) {
        least = d;
        best = m;
      }
    }
  return best;
}
