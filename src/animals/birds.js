import { MathUtils, Vector3 } from "three";
import {
  AFLOAT,
  SHORE,
  groundAt,
  islandPoint,
  rocksOn,
  treesOn,
} from "../world/islands.js";

// "roost" is where a species rests. "circle" is its radius and height in
// flight. Sizes are model lengths, larger than life like the fish.
export const birds = [
  {
    entry: [
      "Brown Noddy",
      "Anous stolidus",
      "Common",
      "Tropical islands around the world. Look in the palm crowns for a dark tern with a pale cap.",
      42,
      190,
    ],
    size: 0.62,
    speed: 4.2,
    roost: "tree",
    circle: [9, 4.2],
  },
  {
    entry: [
      "Ruddy Turnstone",
      "Arenaria interpres",
      "Common",
      "Beaches and rocky shores on every continent except Antarctica. Watch it run along the sand on short orange legs.",
      23,
      110,
    ],
    size: 0.46,
    speed: 4.6,
    roost: "beach",
    circle: [12, 2],
  },
  {
    entry: [
      "White Tern",
      "Gygis alba",
      "Rare",
      "Tropical ocean islands. It lays its single egg on a bare branch without building a nest.",
      29,
      110,
    ],
    size: 0.54,
    speed: 4.4,
    roost: "tree",
    circle: [7.5, 5],
  },
  {
    entry: [
      "Red-footed Booby",
      "Sula sula",
      "Rare",
      "Tropical islands with trees. Look for bright red feet and a blue bill.",
      72,
      1000,
    ],
    size: 0.98,
    speed: 5,
    roost: "ground",
    circle: [14, 4.5],
  },
  {
    entry: [
      "Red-tailed Tropicbird",
      "Phaethon rubricauda",
      "Rare",
      "Islands of the Indian and Pacific Oceans. Two thin red feathers trail behind its white tail.",
      46,
      700,
    ],
    size: 0.86,
    speed: 5,
    roost: "ground",
    circle: [11, 6.2],
  },
  {
    entry: [
      "Great Frigatebird",
      "Fregata minor",
      "Legendary",
      "Soars over tropical oceans for weeks at a time and seldom lands. Look up for long, angled wings and a forked tail.",
      95,
      1250,
    ],
    size: 1.3,
    speed: 4.4,
    roost: "ground",
    circle: [13, 7.6],
  },
];

const random = MathUtils.randFloat;
const FOOT = 0.3; // Height of the body above its feet, per unit of size.
const alarm = 3.4;

// A free place to stand, or null when the trees are full.
function findPerch(f, style, island, flock) {
  const free = (p) =>
    flock.every((o) => o === f || !o.perch || o.perch.distanceTo(p) > 0.8);
  for (let k = 0; k < 24; k++) {
    let spot;
    if (style.roost === "tree") {
      const trees = treesOn(island);
      const tree = trees[Math.floor(Math.random() * trees.length)];
      const a = random(0, 2 * Math.PI);
      spot = new Vector3(
        tree.crown.x + 0.75 * Math.cos(a),
        tree.crown.y + 0.18,
        tree.crown.z + 0.75 * Math.sin(a),
      );
    } else {
      const beach = style.roost === "beach";
      const [x, z] = islandPoint(
        island,
        beach ? random(9.4, SHORE - 0.7) : random(4.6, 9),
        random(0, 2 * Math.PI),
      );
      if (
        [...treesOn(island), ...rocksOn(island)].some(
          (t) => Math.hypot(t.x - x, t.z - z) < 1,
        )
      )
        continue;
      spot = new Vector3(x, groundAt(x, z), z);
    }
    spot.y += FOOT * f.size;
    if (free(spot)) return spot;
  }
  return null;
}
function takeOff(f) {
  f.perch = null;
  f.flying = true;
  f.landing = false;
  f.timer = random(9, 20);
}
export function startle(f, player) {
  if (!f.flying) takeOff(f);
  f.landing = false;
  f.perch = null;
  f.timer = Math.max(f.timer, random(6, 10));
  f.panic = 1.6;
  // Keep circling in the direction that leads away from the diver.
  const p = f.position,
    dx = p.x - f.island.x,
    dz = p.z - f.island.z;
  const cross = dx * (p.z - player.z) - dz * (p.x - player.x);
  if (Math.abs(cross) > 0.5) f.spin = Math.sign(cross);
}
// Place a bird that has just been revealed, caught or shot.
export function settleBird(f, style, island, flock) {
  f.island = island;
  f.spin = Math.random() < 0.5 ? -1 : 1;
  f.perch = f.landing = null;
  f.panic = f.incline = 0;
  const spot =
    f.i !== undefined && style.circle[1] < 7 && Math.random() < 0.6
      ? findPerch(f, style, island, flock)
      : null;
  if (spot) {
    f.perch = spot;
    f.flying = false;
    f.timer = random(5, 16);
    f.position.copy(spot);
    f.heading = random(-Math.PI, Math.PI);
    return;
  }
  takeOff(f);
  const a = random(0, 2 * Math.PI);
  f.position.set(
    island.x + style.circle[0] * Math.cos(a),
    style.circle[1],
    island.z + style.circle[0] * Math.sin(a),
  );
}
// Stand still in front of the diver when the journal tracks this bird.
export function standAt(f, island, x, z) {
  f.island = island;
  f.perch = new Vector3(x, groundAt(x, z) + FOOT * f.size, z);
  f.position.copy(f.perch);
  f.flying = f.landing = false;
  f.panic = f.incline = 0;
  f.timer = 8;
}

const to = new Vector3();
export function moveBird(f, style, dt, player, island, flock, tracked = false) {
  if (f.island?.key !== island.key) settleBird(f, style, island, flock);
  const p = f.position;
  f.panic = Math.max(0, f.panic - dt);
  if (!tracked) f.timer -= dt;
  if (!f.flying) {
    if (p.distanceTo(player) < alarm) startle(f, player);
    else if (f.timer <= 0) takeOff(f);
    else if (style.roost === "beach" && !tracked) return run(f, dt, island);
    else {
      f.speed = 0;
      f.incline = 0;
      return;
    }
  }
  if (f.landing && f.perch.distanceTo(player) < alarm + 1) startle(f, player);
  const [radius, height] = style.circle;
  if (f.landing) to.copy(f.perch).sub(p);
  else {
    if (f.timer <= 0) {
      f.perch = findPerch(f, style, island, flock);
      f.landing = !!f.perch;
      f.timer = 10;
    }
    // Aim a little ahead on the circle, so the course is always curved.
    const a =
      Math.atan2(p.z - island.z, p.x - island.x) + f.spin * (3 / radius);
    to.set(
      island.x + radius * Math.cos(a),
      height + 0.7 * Math.sin(f.timer * 0.8),
      island.z + radius * Math.sin(a),
    ).sub(p);
  }
  const left = to.length();
  const pace =
    f.cruise * (f.panic ? 1.5 : f.landing ? MathUtils.clamp(left, 0.3, 1) : 1);
  f.speed = MathUtils.damp(f.speed, pace, 3, dt);
  const step = Math.min(left, f.speed * dt);
  if (left > 0) p.addScaledVector(to, step / left);
  const turn = Math.atan2(to.z, -to.x) - f.heading;
  f.heading += MathUtils.clamp(
    Math.atan2(Math.sin(turn), Math.cos(turn)),
    -5 * dt,
    5 * dt,
  );
  f.incline = MathUtils.damp(
    f.incline,
    MathUtils.clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.5, 0.5),
    4,
    dt,
  );
  // Fly over the hill and the waves, also on the way to a low perch.
  p.y = Math.max(p.y, groundAt(p.x, p.z) + FOOT * f.size);
  if (!f.landing) {
    const low = Math.max(groundAt(p.x, p.z) + 1, AFLOAT + 0.4);
    if (p.y < low) p.y = Math.min(low, p.y + 3 * dt);
  } else if (step === left) {
    p.copy(f.perch);
    f.flying = f.landing = false;
    f.timer = random(8, 22);
    f.speed = f.incline = 0;
  }
}
// Turnstones hurry along the beach with short stops.
function run(f, dt, island) {
  const p = f.position;
  const going = Math.sin(f.timer * 1.7 + f.size * 40) > -0.1;
  f.speed = going ? 0.75 : 0;
  f.incline = going ? 0 : -0.3 * Math.max(0, Math.sin(f.timer * 7));
  if (!going) return;
  const a = Math.atan2(p.z - island.z, p.x - island.x);
  const next = a + (f.spin * f.speed * dt) / 10.5;
  const r = Math.hypot(p.x - island.x, p.z - island.z);
  const x = island.x + r * Math.cos(next),
    z = island.z + r * Math.sin(next);
  f.heading = Math.atan2(z - p.z, p.x - x);
  p.set(x, groundAt(x, z) + FOOT * f.size, z);
  f.perch.copy(p);
}
