import { MathUtils } from "three";
import { isBottomInvertebrate } from "../data/bivalves.js";
import { FROG, deepOf, isBird, isPondAnimal } from "../data/catalog.js";
import { isPartner } from "../animals/burrowPairs.js";
import { overTrench } from "../world/deepTrench.js";
import { CEILING_Y, MOUTH, PASSAGE, SAND_Y, caveDistance, moveDiver } from "../world/caves.js";
import { LANE, SQUASH, rings, wornRim } from "../world/burrowShape.js";
import {
  POND,
  POND_LEVEL,
  RIM,
  SHORE,
  avoidProps,
  coastDistance,
  groundAt,
  nearestIsland,
} from "../world/islands.js";

// How the player gets around as an animal. "p" is the animal's eyes, and "body"
// is the room around them.
const { clamp, lerp } = MathUtils;
const CEILING = 30, // The highest a bird can fly.
  WAVES = 0.45, // The lowest a bird can fly over the sea.
  FALL = 2.5; // m/s, for animals that cannot swim.

// The eyes of an animal are about as far from the ground as a quarter of its
// length. The smallest value still keeps the sand out of the camera.
export const bodyOf = (f) => clamp(0.25 * (f.size ?? 1), 0.06, 1.6);
export function wayOf(f) {
  if (f.i === undefined) return "swim";
  if (isBird(f.i)) return "fly";
  if (f.i === FROG) return "hop";
  if (isPondAnimal(f.i)) return "pond";
  if (f.shore) return "shore";
  const deep = deepOf(f.i);
  return isBottomInvertebrate(f.i) || (deep?.ground && deep.kind !== "fish") ? "crawl" : "swim";
}
// These follow the ground, so looking up or down does not slow them.
export const isLevel = (way) => way === "crawl" || way === "shore";

// Bring the point back inside a coastline of radius "edge".
function keepWithin(p, island, edge) {
  const r = coastDistance(island, p.x, p.z);
  if (r <= edge) return;
  p.x = island.x + ((p.x - island.x) * edge) / r;
  p.z = island.z + ((p.z - island.z) * edge) / r;
}

export function moveAs(way, p, step, dt, body, dens = []) {
  if (way === "swim" || way === "crawl") {
    const den = dens.length && nearestDen(p, dens);
    if (den && moveNearNest(den, p, step, body)) return;
    p.sunk = 0;
    // Animals on the sand sit lower than their eyes need.
    const low = SAND_Y + body;
    if (p.y < low && p.y > SAND_Y - 1 && caveDistance(p.x, p.z) > PASSAGE)
      p.y = low;
    const { x, y: startY, z } = p;
    moveDiver(p, step.x, way === "crawl" ? -FALL * dt : step.y, step.z, body);
    // One that cannot swim stays away from the edge of a cave or a deep trench.
    const { y } = p;
    const edge =
      y > CEILING_Y
        ? caveDistance(p.x, p.z) < MOUTH && y < SAND_Y + 1
        : overTrench(p.x, p.z) && !overTrench(x, z);
    if (way === "crawl" && edge) {
      p.x = x;
      p.z = z;
      p.y = y > CEILING_Y ? Math.max(y, low) : startY;
    }
    // Sea animals cannot leave the water.
    p.y = Math.min(p.y, -0.4);
    return;
  }
  const island = nearestIsland(p.x, p.z);
  p.add(step);
  if (way === "fly") {
    avoidProps(p, island, body);
    p.y = clamp(p.y, Math.max(WAVES, groundAt(p.x, p.z) + body), CEILING);
    return;
  }
  if (way === "pond") {
    keepWithin(p, island, POND - 0.1 - body);
    const top = POND_LEVEL - 0.05;
    p.y = clamp(p.y, Math.min(top, groundAt(p.x, p.z) + body), top);
    return;
  }
  // Frogs stay on dry land and in the pond. Shore animals also wade out on the
  // shelf around the beach.
  keepWithin(p, island, way === "hop" ? SHORE - 0.5 : RIM - 0.1);
  avoidProps(p, island, body);
  const floor = groundAt(p.x, p.z) + body;
  const swims =
    way === "hop" && island.pond && coastDistance(island, p.x, p.z) < POND;
  p.y = swims
    ? clamp(p.y, floor, Math.max(floor, POND_LEVEL + 0.08))
    : Math.max(floor, Math.min(p.y, floor + 0.6) - FALL * dt);
}

// ---- The shared burrow of pistol shrimps and gobies. The player's own height
// stays at the sand, because most of the reef is hidden below it. "p.sunk" is
// how far the eyes really are under that.
const WIDE = 0.15, // Radius of the tunnel.
  MOUND = 0.45,
  LIP = 0.06,
  END = -0.47;
const tunnel = rings.slice(1, 6).map(([, y, shift]) => [y, shift]);
// How far the tunnel has moved back from its opening at this height.
function shiftAt(h) {
  for (let k = 1; k < tunnel.length; k++) {
    const [low, a] = tunnel[k - 1],
      [high, b] = tunnel[k];
    if (h <= high) return lerp(a, b, clamp((h - low) / (high - low), 0, 1));
  }
  return 0;
}
// Height of the mound around the opening.
function moundAt(r, angle) {
  for (let k = 6; k < rings.length; k++)
    if (r < rings[k][0]) {
      const [r0, y0] = rings[k - 1],
        [r1, y1] = rings[k];
      return lerp(y0, y1, clamp((r - r0) / (r1 - r0), 0, 1)) * wornRim(angle);
    }
  return 0;
}
function nearestDen(p, dens) {
  let best = null,
    least = 0.9;
  for (const { center } of dens) {
    if (!center) continue;
    const d = Math.hypot(p.x - center.x, p.y - center.y, p.z - center.z);
    if (d < least) {
      least = d;
      best = center;
    }
  }
  return best;
}
export const nearNest = (p, dens) => !!nearestDen(p, dens);
export const usesNest = (f) => f.i !== undefined && isPartner(f.i);

// Out along the digging lane, and across it.
const out = [-Math.cos(LANE), Math.sin(LANE)];
function moveNearNest(center, p, step, body) {
  let h = p.y - SAND_Y - (p.sunk ?? 0);
  let a = (p.x - center.x) * out[0] + (p.z - center.z) * out[1],
    b = -(p.x - center.x) * out[1] + (p.z - center.z) * out[0];
  const da = step.x * out[0] + step.z * out[1],
    db = -step.x * out[1] + step.z * out[0];
  if (h < LIP) {
    // Follow the tunnel. Swimming towards the lane also leads up and out.
    const slope = (shiftAt(h - 0.02) - shiftAt(h + 0.02)) / 0.04;
    h = Math.max(END, h + (step.y + 0.8 * da) / Math.hypot(1, slope));
    a += da;
    b += db;
    if (h < LIP) {
      const room = Math.max(0.02, (WIDE - body) * (h > -0.1 ? 1 : 0.4));
      const middle = -shiftAt(h);
      const off = Math.hypot(a - middle, b / SQUASH) / room;
      if (off > 1) {
        a = middle + (a - middle) / off;
        b /= off;
      }
    }
  } else {
    a += da;
    b += db;
    h += step.y;
    let r = Math.hypot(a, b / SQUASH);
    // Swimming down beside the opening leads into it.
    if (step.y < 0 && r < 0.42 && h < 0.4) {
      const pull = Math.max(0, r - 2 * Math.abs(step.y)) / (r || 1);
      a *= pull;
      b *= pull;
      r *= pull;
    }
    if (r > WIDE - 0.4 * body)
      h = Math.max(h, body + moundAt(r, Math.atan2(b, a)));
    if (r > MOUND * 2) return false;
  }
  p.x = center.x + a * out[0] - b * out[1];
  p.z = center.z + a * out[1] + b * out[0];
  p.sunk = Math.max(0, body - h);
  p.y = SAND_Y + Math.max(h, body);
  return true;
}
// The place just outside the opening, and the direction that faces it.
export function besideNest(center, p, body) {
  p.set(center.x + 0.62 * out[0], SAND_Y + body + 0.12, center.z + 0.62 * out[1]);
  p.sunk = 0;
  return Math.atan2(-out[0], out[1]);
}
