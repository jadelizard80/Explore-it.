// The very bottom. A plain of mud lies at 100 m, and trenches wind through it
// from east to west, down to a second muddy floor at 250 m. This file knows
// only the shape, so swimming, animals and drawing all agree on it.
const { sin, cos, sqrt, abs, max, min, round } = Math;

export const MUD_DEPTH = 100,
  MAX_DEPTH = 250;
// Solid ground lies this much below the diver's lowest position.
const DIVER = 0.8;
export const MUD_Y = -MUD_DEPTH - DIVER,
  FLOOR_Y = -MAX_DEPTH - DIVER;
// Distance between two trenches.
export const ROW = 120;
const FIRST = -45,
  CURVE = 3.5; // Size of the rounded edges at the top and the bottom.

// The middle of the trench that is nearest to a place.
const bend = (x) => FIRST + 9 * sin(x * 0.021) + 5 * sin(x * 0.047);
export function trenchMiddle(x, z) {
  const first = bend(x);
  return first + ROW * round((z - first) / ROW);
}

const lerp = (a, b, t) => a + (b - a) * t;
const round01 = (d) => 1 - sqrt(max(0, 1 - max(0, 1 - d / CURVE) ** 2));
// How far a wall stands from the middle. "side" is -1 for north, 1 for south.
export function wallAt(x, y, side) {
  const h = min(MUD_Y, max(FLOOR_Y, y));
  const base = lerp(15, 12, (MUD_Y - h) / (MUD_Y - FLOOR_Y));
  const rock =
    1.3 * sin(x * 0.19 + h * 0.11 + side * 2) +
    0.9 * sin(x * 0.41 - h * 0.23 + side * 4.1) +
    0.45 * sin(x * 0.9 + h * 0.61 + side) +
    0.8 * sin(h * 0.37 + 0.6 * sin(x * 0.1));
  return base + rock + 3 * round01(MUD_Y - h) - 3 * round01(h - FLOOR_Y);
}
export const lipAt = (x, side) => wallAt(x, MUD_Y, side);

// Low, soft waves in the mud. They only go down, so nothing sinks in.
const dent = (x, z) => 0.015 * (sin(x * 0.7 + sin(z * 0.4)) + cos(z * 0.9 + x * 0.3) - 2);
export const plainHeight = (x, z) => MUD_Y + dent(x, z);
export const floorHeight = (x, z) => FLOOR_Y + dent(x, z);

const sideOf = (off) => (off < 0 ? -1 : 1);
export const overTrench = (x, z) => {
  const off = z - trenchMiddle(x, z);
  return abs(off) < lipAt(x, sideOf(off));
};

// Keep a body of this radius out of the mud and the rock. A body that comes
// from above lands on the plain. Inside a trench it slides along the wall.
export function restInDeep(p, startY, body) {
  const top = MUD_Y + body;
  if (p.y >= top) return;
  p.y = max(p.y, FLOOR_Y + body);
  const middle = trenchMiddle(p.x, p.z),
    off = p.z - middle,
    side = sideOf(off);
  const room = max(1, wallAt(p.x, p.y, side) - 1.1 * body - 0.15);
  if (abs(off) <= room) return;
  // Low animals on the plain, and a diver who was one, are also above it.
  const onPlain = startY > MUD_Y - 0.1 && abs(off) > lipAt(p.x, side);
  if (onPlain || startY >= top - 1e-6) p.y = top;
  else p.z = middle + side * room;
}

export function insideRock(x, y, z) {
  if (y > MUD_Y) return false;
  if (y < FLOOR_Y) return true;
  const off = z - trenchMiddle(x, z);
  return abs(off) > wallAt(x, y, sideOf(off));
}
// Where a net or bullet hits the mud or the rock, up to "range" metres away.
export function deepLimit(from, ray, range) {
  if (from.y + min(0, ray.y) * range > MUD_Y) return range;
  const step = 0.5;
  for (let d = step; d < range + step; d += step) {
    if (!insideRock(from.x + ray.x * d, from.y + ray.y * d, from.z + ray.z * d)) continue;
    let near = d - step,
      far = d;
    for (let k = 0; k < 6; k++) {
      const half = (near + far) / 2;
      if (insideRock(from.x + ray.x * half, from.y + ray.y * half, from.z + ray.z * half)) far = half;
      else near = half;
    }
    return min(range, near);
  }
  return range;
}
// The outline of both edges near a place, for the sonar.
export function trenchEdges(x, z, reach) {
  return [-1, 1].map((side) => {
    const line = [];
    for (let a = x - reach; a <= x + reach; a += 2) {
      const middle = trenchMiddle(x, z) - bend(x) + bend(a);
      line.push([a, middle + side * lipAt(a, side)]);
    }
    return line;
  });
}
// Middle of the trench of a given place, followed to another x. Rounding again
// at the new x could jump to the next trench.
export const followTrench = (x, z, to) => trenchMiddle(x, z) - bend(x) + bend(to);
