import { MathUtils, Vector3 } from "three";
import { GOLDEN_KOI } from "../config/balance.js";
import { POND, POND_LEVEL, groundAt, islandPoint } from "../world/islands.js";

// Animals that live in island ponds. The golden koi keeps its first journal
// entry in catalog.js, so only the new species are listed here.
export const pondSpecies = [
  {
    entry: [
      "Green Frog",
      "Lithobates clamitans",
      "Common",
      "Ponds and slow streams of eastern North America. Look on the bank and the lily pads. It leaps away when you get close.",
      8,
      60,
    ],
    size: 0.4,
  },
  {
    entry: [
      "Green Frog Tadpole",
      "Lithobates clamitans, larva",
      "Common",
      "The young of the green frog. It breathes with gills in shallow ponds and can take a year to grow legs.",
      6,
      5,
    ],
    size: 0.24,
  },
];
export const KOI_SIZE = 0.72;

const random = MathUtils.randFloat;
const full = 2 * Math.PI;
// Lily pads in pond coordinates: distance, bearing and radius.
export const lilyPads = [
  [1.9, 0.5, 0.34],
  [2.3, 1.25, 0.28],
  [1.5, 2.6, 0.31],
  [2.4, 3.5, 0.36],
  [2, 4.9, 0.29],
  [2.5, 5.6, 0.33],
];
const FOOT = 0.2; // Height of a frog's body above its feet, per unit of size.
function frogSpot(island, size) {
  const pad = Math.random() < 0.45;
  const [r, a] = pad
    ? lilyPads[Math.floor(Math.random() * lilyPads.length)]
    : [random(POND + 0.15, POND + 0.6), random(0, full)];
  const [x, z] = islandPoint(island, r, a);
  const y = pad ? POND_LEVEL + 0.02 : groundAt(x, z);
  return new Vector3(x, y + FOOT * size, z);
}
function swimSpot(f, island) {
  const koi = f.i === GOLDEN_KOI;
  const [x, z] = islandPoint(
    island,
    (koi ? 1.9 : 2.5) * Math.sqrt(Math.random()),
    random(0, full),
  );
  const top = POND_LEVEL - (koi ? 0.24 : 0.07);
  const low = groundAt(x, z) + (koi ? 0.24 : 0.08);
  return new Vector3(x, Math.max(low, top - random(0, 0.12)), z);
}
export function settleInPond(f, island, frog) {
  f.island = island;
  f.panic = f.incline = f.speed = 0;
  f.jump = null;
  f.timer = random(2, 12);
  f.heading = random(-Math.PI, Math.PI);
  f.position.copy(frog ? frogSpot(island, f.size) : swimSpot(f, island));
  f.goal.copy(f.position);
}
// Wait in front of the diver when the journal tracks this animal.
export function waitInPond(f, island, frog) {
  settleInPond(f, island, frog);
  // The open middle of the pond, or a lily pad on the near side.
  const [r, a] = frog ? lilyPads[1] : [0.9, Math.PI / 2];
  const [x, z] = islandPoint(island, r, a);
  f.position.set(
    x,
    frog
      ? POND_LEVEL + 0.02 + FOOT * f.size
      : POND_LEVEL - (f.i === GOLDEN_KOI ? 0.24 : 0.07),
    z,
  );
  f.goal.copy(f.position);
  f.heading = 0;
  f.timer = 10;
}
export function startlePond(f, frog, player) {
  f.panic = 1.4;
  if (!frog) {
    // Of a few places, take the one farthest from the diver.
    for (let k = 0; k < 6; k++) {
      const spot = swimSpot(f, f.island);
      if (spot.distanceTo(player) > f.goal.distanceTo(player))
        f.goal.copy(spot);
    }
    return;
  }
  if (f.jump) return;
  let to = frogSpot(f.island, f.size);
  for (let k = 0; k < 7; k++) {
    const spot = frogSpot(f.island, f.size);
    if (spot.distanceTo(player) > to.distanceTo(player)) to = spot;
  }
  leap(f, to);
}
function leap(f, to) {
  const from = f.position.clone();
  const length = Math.max(0.01, from.distanceTo(to));
  // A long way takes several hops across the bank and the water.
  const hops = Math.max(1, Math.round(length / 1.3));
  f.jump = { from, to, hops, time: 0, duration: 0.5 * hops };
  f.heading = Math.atan2(to.z - from.z, from.x - to.x);
}

const step = new Vector3();
export function movePond(f, dt, player, island, frog, tracked = false) {
  if (f.island?.key !== island.key) settleInPond(f, island, frog);
  const p = f.position;
  f.panic = Math.max(0, f.panic - dt);
  if (!tracked) f.timer -= dt;
  if (frog) {
    if (!f.jump) {
      f.speed = f.incline = 0;
      if (!tracked && p.distanceTo(player) < 2) startlePond(f, true, player);
      else if (f.timer <= 0) leap(f, frogSpot(island, f.size));
      return;
    }
    const { from, to, hops, duration } = f.jump;
    f.jump.time += dt;
    const u = Math.min(1, f.jump.time / duration);
    const hop = (u * hops) % 1;
    p.lerpVectors(from, to, u);
    p.y = Math.max(p.y, groundAt(p.x, p.z) + FOOT * f.size, POND_LEVEL);
    if (u < 1) p.y += 0.42 * Math.sin(Math.PI * hop);
    f.incline = u < 1 ? 0.6 * Math.cos(Math.PI * hop) : 0;
    f.speed = 1;
    if (u < 1) return;
    p.copy(to);
    f.jump = null;
    f.timer = random(4, 14);
    return;
  }
  if (!tracked && !f.panic && p.distanceTo(player) < 1.7)
    startlePond(f, false, player);
  step.copy(f.goal).sub(p);
  const left = step.length();
  if (left < 0.12 && !tracked) {
    f.goal.copy(swimSpot(f, island));
    return;
  }
  const koi = f.i === GOLDEN_KOI;
  const pace = left < 0.12 ? 0 : (koi ? 0.42 : 0.3) * (f.panic ? 3.2 : 1);
  f.speed = MathUtils.damp(f.speed, pace, 4, dt);
  if (left > 0.001)
    p.addScaledVector(step, Math.min(left, f.speed * dt) / left);
  if (left < 0.12) return;
  const turn = Math.atan2(step.z, -step.x) - f.heading;
  f.heading += MathUtils.clamp(
    Math.atan2(Math.sin(turn), Math.cos(turn)),
    -5 * dt,
    5 * dt,
  );
}
