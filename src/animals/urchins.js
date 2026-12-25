import { balance } from "../config/balance.js";
import { hash, TILE } from "../world/plantTiles.js";
import { kelpAt, stalkPoint } from "../world/kelp.js";
import { insideForest, nearestForest } from "../world/kelpForests.js";

const { min, max } = balance.urchins;
const side = balance.kelp.size / TILE;

// Walk the forest tiles in a repeatable permutation, one urchin per occupied
// tile. Start near the middle so a journal visit always has a nearby specimen.
export function urchinSites({ x, z }) {
  const count = min + Math.floor(hash(x, z, 51) * (max - min + 1));
  const sites = [];
  const left = Math.ceil(x / TILE - side / 2);
  const north = Math.ceil(z / TILE - side / 2);
  for (let k = 0; k < side * side && sites.length < count; k++) {
    const index = ((side / 2) * (side + 1) + 3571 * k) % (side * side);
    const i = left + (index % side),
      j = north + Math.floor(index / side);
    const start = Math.floor(hash(i, j, 61) * 9);
    for (let n = 0; n < 9; n++) {
      const cell = (start + n) % 9;
      const plant = kelpAt(i, j, cell % 3, Math.floor(cell / 3));
      if (!plant) continue;
      const up = sites.length
        ? (2 + Math.floor(hash(i, j, 62) * 7)) / 12
        : 4 / 12;
      sites.push({ plant, up });
      break;
    }
  }
  return sites;
}

let current, sites;
export function nearbyUrchins(player) {
  if (insideForest(player.x, player.z) < -22) return [];
  const forest = nearestForest(player.x, player.z);
  if (forest.x !== current?.x || forest.z !== current?.z) {
    current = forest;
    sites = urchinSites(forest);
  }
  return sites;
}

export function cling(f, site, t, player) {
  stalkPoint(f.position, site.plant, site.up, t, player);
  f.position.x += f.size * 0.23;
  f.home.copy(f.position);
}
