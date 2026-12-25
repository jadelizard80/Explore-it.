import { balance } from "../config/balance.js";

// The first forest's northern edge sits due south of spawn.
const { size, nearest, spacing } = balance.kelp;
const half = size / 2;
const firstZ = nearest + half;

export function forestAt(i, j) {
  return { x: i * spacing, z: firstZ + j * spacing };
}

export function nearestForest(x, z) {
  return forestAt(Math.round(x / spacing), Math.round((z - firstZ) / spacing));
}

// Signed distance to the nearest square's edge, positive inside.
export function insideForest(x, z) {
  const f = nearestForest(x, z);
  return half - Math.max(Math.abs(x - f.x), Math.abs(z - f.z));
}
