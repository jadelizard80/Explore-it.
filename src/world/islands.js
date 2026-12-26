import { balance } from "../config/balance.js";

// Small steep islands. Nothing here touches the renderer, so navigation,
// animals and the visible terrain all share the same shape.
export const UNDERWATER_ISLAND_RANGE = 45;
export const AFLOAT = 0.6, // Eye height while floating.
  EYE = 1.1; // Eye height above dry land.
// Distances from the centre before the coastline's wobble is applied.
export const SHORE = 12,
  RIM = 13.6,
  BASE = 14.9;
export const REACH = BASE * 1.08; // The widest point at the seabed.
const PEAK = 2.3,
  SHELF = -1,
  FOOT = -8.45;
// Ponds lie in the middle of an island, a little below the ground around them.
export const POND = 3.2,
  POND_LEVEL = 1.95,
  BANK = 3.8;
const POND_DEPTH = 0.85;

// The cave, trench and ledge layouts repeat together every 240 m. This is the
// widest gap between them, so an island on it never blocks an opening.
const block = 240,
  first = [72, 38];
const { spacing, trees, pondChance, rocks } = balance.islands;
const place = (axis, n) =>
  first[axis] + block * Math.round((n * spacing) / block);
const fract = (n) => n - Math.floor(n);
const hash = (seed, k) => fract(Math.sin(seed * 127.1 + k * 311.7) * 43758.545);

const known = new Map();
export function islandAt(i, j) {
  const key = i + "," + j;
  if (!known.has(key)) {
    if (known.size >= 32) known.clear();
    known.set(key, {
      key,
      x: place(0, i),
      z: place(1, j),
      seed: 1.7 + i * 2.31 + j * 4.17,
      pond: hash(1.7 + i * 2.31 + j * 4.17, 33) < pondChance,
    });
  }
  return known.get(key);
}
export function nearestIsland(x, z) {
  return islandAt(
    Math.round((x - first[0]) / spacing),
    Math.round((z - first[1]) / spacing),
  );
}
// Search outwards for the closest island with a pond.
export function nearestPond(x, z) {
  const i = Math.round((x - first[0]) / spacing),
    j = Math.round((z - first[1]) / spacing);
  let best = null,
    least = Infinity;
  for (let ring = 0; ring <= 12 && !best; ring++)
    for (let a = i - ring; a <= i + ring; a++)
      for (let b = j - ring; b <= j + ring; b++) {
        const island = islandAt(a, b);
        const d = Math.hypot(island.x - x, island.z - z);
        if (island.pond && d < least) {
          best = island;
          least = d;
        }
      }
  return best;
}
export function wobble(island, a) {
  return (
    1 +
    0.05 * Math.sin(3 * a + island.seed) +
    0.03 * Math.sin(5 * a + 2 * island.seed)
  );
}
export function islandPoint(island, r, a) {
  const d = r * wobble(island, a);
  return [island.x + d * Math.cos(a), island.z + d * Math.sin(a)];
}
// Distance from the centre as if the coastline were a perfect circle.
export function coastDistance(island, x, z) {
  const dx = x - island.x,
    dz = z - island.z;
  return Math.hypot(dx, dz) / wobble(island, Math.atan2(dz, dx));
}
export function profile(r, pond = false) {
  if (pond && r < BANK) {
    if (r > POND)
      return (
        POND_LEVEL + ((profile(BANK) - POND_LEVEL) * (r - POND)) / (BANK - POND)
      );
    const u = Math.min(1, (POND - r) / 1.5);
    return POND_LEVEL - POND_DEPTH * u * u * (3 - 2 * u);
  }
  if (r < SHORE) return PEAK * (1 - (r / SHORE) ** 2);
  if (r < RIM) return (SHELF * (r - SHORE)) / (RIM - SHORE);
  return SHELF + ((FOOT - SHELF) * (r - RIM)) / (BASE - RIM);
}
// Height of the island here, or -Infinity over open water.
export function groundAt(x, z) {
  const island = nearestIsland(x, z);
  const r = coastDistance(island, x, z);
  return r < BASE ? profile(r, island.pond) : -Infinity;
}
export function onIsland(x, z, margin = 0) {
  const { x: cx, z: cz } = nearestIsland(x, z);
  return Math.hypot(x - cx, z - cz) < REACH + margin;
}

const groves = new WeakMap();
export function treesOn(island) {
  if (!groves.has(island)) {
    const [least, most] = trees;
    const count =
      least + Math.floor(hash(island.seed, 1) * (most - least + 1) * 0.9999);
    // Keep the south open. That is where the journal and settings land.
    groves.set(
      island,
      Array.from({ length: count }, (_, k) => {
        const a =
          -Math.PI / 2 +
          (k % 2 ? 1 : -1) * (0.45 + 0.5 * hash(island.seed, k + 2));
        const r = 4.5 + 1.6 * hash(island.seed, k + 5);
        const [x, z] = islandPoint(island, r, a);
        const height = 4.3 + 1.2 * hash(island.seed, k + 8),
          lean = 0.7 + 0.6 * hash(island.seed, k + 11);
        const y = groundAt(x, z) - 0.15;
        return {
          x,
          y,
          z,
          crown: {
            x: x + lean * Math.cos(a),
            y: y + height,
            z: z + lean * Math.sin(a),
          },
        };
      }),
    );
  }
  return groves.get(island);
}

// Rocks along the waterline. The south beach stays open for landing.
const shores = new WeakMap();
export function rocksOn(island) {
  if (!shores.has(island))
    shores.set(
      island,
      Array.from({ length: rocks }, (_, k) => {
        const share =
          (k + 0.5 + 0.5 * (hash(island.seed, k + 60) - 0.5)) / rocks;
        const a = Math.PI / 2 + 0.3 + share * (2 * Math.PI - 0.6);
        const r = SHORE - 0.9 + 1.2 * hash(island.seed, k + 80);
        const [x, z] = islandPoint(island, r, a);
        const size = 0.5 + 0.32 * hash(island.seed, k + 100);
        return { x, z, y: groundAt(x, z), size, angle: a + k };
      }),
    );
  return shores.get(island);
}

// Highest position for the submarine: afloat, or driving on the ground.
export function surfaceHeight(x, z) {
  return Math.max(AFLOAT, groundAt(x, z) + EYE);
}
// Where the cliff is at a given height.
function cliffAt(y) {
  const u = (y - SHELF) / (FOOT - SHELF);
  return RIM + (BASE - RIM) * Math.min(1, Math.max(0, u));
}
export function avoidIsland(p, floor, margin = 0.55) {
  if (p.y < floor) return;
  const island = nearestIsland(p.x, p.z);
  const r = coastDistance(island, p.x, p.z);
  if (r > BASE + margin + 0.05) return;
  // At the surface the submarine floats over the cliff and onto the beach.
  if (p.y > AFLOAT - 0.5) {
    for (const t of treesOn(island)) goAround(p, t, 0.6);
    for (const rock of rocksOn(island)) goAround(p, rock, rock.size + 0.45);
    p.y = Math.max(p.y, groundAt(p.x, p.z) + EYE);
    return;
  }
  pushOff(p, island, r, cliffAt(p.y) + margin);
}
// Trunks and rocks on land, for an animal of the player's size.
export function avoidProps(p, island, body) {
  for (const t of treesOn(island))
    if (p.y < t.crown.y - 0.4) goAround(p, t, 0.2 + body);
  for (const rock of rocksOn(island))
    if (p.y < rock.y + rock.size + body) goAround(p, rock, rock.size + body);
}
function goAround(p, { x, z }, edge) {
  const d = Math.hypot(p.x - x, p.z - z);
  if (d >= edge) return;
  p.x = x + (d ? ((p.x - x) * edge) / d : edge);
  p.z = z + (d ? ((p.z - z) * edge) / d : 0);
}
function pushOff(p, island, r, edge) {
  if (r >= edge) return;
  if (r < 0.01) p.x += r = 0.01;
  p.x = island.x + ((p.x - island.x) * edge) / r;
  p.z = island.z + ((p.z - island.z) * edge) / r;
}
// Keep an animal's whole body in the water beside the cliff.
export function skirtIsland(p, reach) {
  const island = nearestIsland(p.x, p.z);
  if (Math.hypot(p.x - island.x, p.z - island.z) > REACH + reach + 0.3) return;
  pushOff(
    p,
    island,
    coastDistance(island, p.x, p.z),
    cliffAt(p.y) + reach + 0.3,
  );
}
// How far a net or bullet travels before it meets the island.
export function islandLimit(from, ray, range) {
  const { x, z } = nearestIsland(from.x, from.z);
  if (Math.hypot(x - from.x, z - from.z) > REACH + range) return range;
  for (let d = 0.2; d < range; d += 0.2)
    if (
      from.y + ray.y * d <
      groundAt(from.x + ray.x * d, from.z + ray.z * d) - 0.02
    )
      return d;
  return range;
}
