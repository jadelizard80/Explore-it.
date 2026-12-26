import { MathUtils, Vector3 } from "three";
import { PISTOL, WATCHMAN, TIGER_PISTOL, YELLOW_WATCHMAN, balance, isPistolShrimp } from "../config/balance.js";
import { SAND_Y } from "../world/caves.js";
import { LANE, laneFloor, reaches, restOn, rimFloor, sandAt } from "../world/burrowShape.js";
import { insideMeadow } from "../world/meadows.js";
import { insideForest } from "../world/kelpForests.js";
import { hash } from "../world/plantTiles.js";
import { openSand } from "./crabWalk.js";

const { randFloat, randInt } = MathUtils;
const { loads, rest } = balance.pistol;
const spacing = 18;
const first = [1.5, 4.5];
export const isPartner = (id) => isPistolShrimp(id) || id === WATCHMAN || id === YELLOW_WATCHMAN;

// Keep the group size stable when a burrow comes back into view.
// Split 999 rolls evenly among 1–3 gobies. Only the last roll gives four.
export function gobyCount(i, j) {
  return 1 + Math.floor(hash(i, j, 82) * 1000 / 333);
}

// Relative x, z and facing. Leave the digging lane open on the left.
const posts = [
  [-0.445, -0.214, -0.12],
  [0.48, 0.085, Math.PI],
  [0.08, -0.58, -Math.PI / 2],
  [0.04, 0.59, Math.PI / 2],
];

// Keep the two journal destinations. Elsewhere, only a quarter of the
// reef cells can host a nest. Revisiting a cell gives the same result.
export function denAt(i, j) {
  const journalSite = j === 0 && (i === 0 || i === 1);
  if (!journalSite && hash(i, j, 99) >= 0.25) return null;
  for (let k = 0; k < 36; k++) {
    const x =
      first[0] + spacing * i + (i || j ? 11 * (hash(i, j, 2 * k) - 0.5) : 0);
    const z =
      first[1] +
      spacing * j +
      (i || j ? 11 * (hash(i, j, 2 * k + 1) - 0.5) : 0);
    if (
      insideMeadow(x, z) < -1 &&
      insideForest(x, z) < -1 &&
      openSand(x, z, 1.4)
    )
      return new Vector3(x, SAND_Y, z);
  }
  return null;
}

export function addPairs(list, positions, create) {
  list.pairs = [];
  for (let k = 0; k < 9; k++) {
    const tiger = k % 2 === 1 && positions.length > YELLOW_WATCHMAN;
    const primary = k === 0 || (tiger && k === 1);
    function member(id, reuse = primary) {
      const f = reuse ? list[id] : create(positions[id], id);
      f.denSlot = k;
      if (!reuse) list.push(f);
      return f;
    }
    const species = tiger ? YELLOW_WATCHMAN : WATCHMAN;
    const slots = posts.map((_, n) => member(species, primary && n === 0));
    const pair = {
      slots,
      goby: slots[0],
      shrimp: member(tiger ? TIGER_PISTOL : PISTOL),
    };
    list.pairs.push(pair);
    relocate(pair, k % 3, Math.floor(k / 3));
    if (pair.center) movePair(pair, 0, Infinity);
  }
}
function relocate(pair, i, j) {
  Object.assign(pair, {
    i,
    j,
    center: denAt(i, j),
    gobies: pair.slots.slice(0, gobyCount(i, j)),
    alarm: 0,
    hide: 0,
    flick: 0,
    work: hash(i, j, 77) * 6,
    guard: 1,
    out: 0,
    trip: 0.8 + 0.24 * hash(i, j, 78),
    pile: 0,
    loads: randInt(...loads),
    rest: 0,
    snapWait: randFloat(2, 10),
    visitor: null,
  });
  pair.shrimp.snap = 0;
  pair.load = 0;
  for (const f of [...pair.slots, pair.shrimp]) {
    f.absent = !pair.center || (f !== pair.shrimp && !pair.gobies.includes(f));
    if (!f.meal?.controlled) f.meal = null;
    f.hp = undefined;
    f.sheltered = false;
    if (pair.center) f.home.copy(pair.center);
  }
}

// Undersides in model lengths: [forward, down].
const shrimpBelly = [[0.61, 0.085], [0.5, 0.115], [0.36, 0.125], [0.28, 0.115],
  [0.18, 0.165], [-0.24, 0.165], [-0.34, 0.1], [-0.51, 0.09]];
const gobyBelly = [[0.49, 0.07], [0.4, 0.09], [0.15, 0.11], [-0.35, 0.05]];
const scaled = (belly, size) => belly.map(([a, b]) => [a * size, b * size]);

// How far the shrimp is out: 0 is out of sight, 1 is the end of the lane.
const lip = reaches(laneFloor, 0.158);
const deepest = lip - 0.4, farthest = reaches(laneFloor, 0.53);
export const HALFWAY = (lip - deepest) / (farthest - deepest);
const HIDDEN = 0.12;
const towards = (v, goal, step) => v + MathUtils.clamp(goal - v, -step, step);
// Seconds per trip. The shrimp shoves its load against the pile between "dump"
// and "landed", then backs down the same path to collect the next one.
const dump = 2.15, landed = 3.05, roundTrip = 5.4;
// Claws in model lengths: the joint ahead of and below the middle of the body,
// the length to the tip and the angle of that line. The small claw reaches
// further forward while it pushes, so both tips touch the sand.
export const REACH = 0.074;
const claws = [
  { joint: 0.155 + REACH, length: 0.317, bent: 0.064 },
  { joint: 0.155, length: 0.392, bent: 0.097 },
];
const BELOW = 0.022;
const GRIP = 0.022, // Height of the claw tips above the sand, in metres.
  AHEAD = 0.018; // From the tips to the middle of the heap.
// Lower the claws until their tips rest just above the sand. Returns how far
// along the lane they reach.
function lowerClaws(f, x, y, incline, { pile, load }) {
  const c = Math.cos(incline), n = Math.sin(incline);
  f.claws ??= [0, 0];
  let reach = 0;
  for (const [k, { joint, length, bent }] of claws.entries()) {
    const px = x + f.size * (joint * c + BELOW * n),
      py = y + f.size * (joint * n - BELOW * c);
    let down = 0;
    for (let turn = 0; turn < 8; turn++) {
      // The thick part of the claw must also clear the ground below it.
      let drop = Infinity;
      for (const [share, room] of [[1, GRIP * (0.3 + 0.7 * load)], [0.75, 0.08 * f.size], [0.5, 0.09 * f.size], [0.3, 0.085 * f.size]]) {
        const far = f.size * length * share;
        const ground = sandAt(px + far * Math.cos(down), pile) + room;
        drop = Math.min(drop, Math.asin(MathUtils.clamp((py - ground) / far, -1, 1)));
      }
      down += 0.7 * (drop - down);
    }
    f.claws[k] = down + incline - bent;
    reach = Math.max(reach, px + f.size * length * Math.cos(down));
  }
  return reach;
}
function excavate(pair, dt, occupied) {
  const f = pair.shrimp;
  f.digging = false;
  f.carrying = false;
  f.shove = 0;
  if (!occupied || f.meal || pair.alarm || pair.guard < 0.95) {
    // Leave the load where it is and snap backwards into the tunnel.
    pair.trip = 0;
    pair.load = Math.max(0, (pair.load || 0) - 0.5 * dt);
    pair.out = towards(pair.out, 0, dt * 6);
    return;
  }

  // Between shifts the shrimp sits in its doorway, half in and half out.
  if (pair.rest > 0) {
    pair.rest -= dt;
    pair.out = towards(pair.out, pair.rest > 1.3 ? HALFWAY : 0, dt * 0.5);
    if (pair.rest <= 0) pair.loads = randInt(...loads);
    return;
  }

  const previous = pair.trip;
  pair.trip = (previous + dt) % roundTrip;
  if (pair.trip < previous && --pair.loads <= 0) {
    pair.trip = 0;
    pair.rest = randFloat(...rest);
    return;
  }
  const t = pair.trip;
  const smooth = MathUtils.smoothstep;
  pair.out = 0.58 * smooth(t, 0, 0.8) + 0.42 * smooth(t, 0.8, landed)
    - smooth(t, 3.25, 4.65);
  f.digging = pair.out > HIDDEN;
  f.carrying = t < dump;
  f.shove = MathUtils.clamp((t - dump) / (landed - dump), 0, 1);
  // The heap in front of its claws merges into the pile.
  const load = f.carrying ? 1 : 1 - f.shove;
  if (f.carrying && pair.load !== 1) pair.heap = -1; // A new load.
  if (!f.carrying && load < pair.load)
    pair.pile = Math.min(1, pair.pile + 0.14 * (pair.load - load));
  pair.load = load;
}

export function movePair(pair, dt, distance, guardPresent = true, occupied = true) {
  const { center, gobies, shrimp } = pair;
  pair.lookout = guardPresent ? gobies.find(f => !f.meal) : null;
  const watching = !!pair.lookout;
  // The watchman warns the shrimp before retreating itself. Wait for clear
  // water, then let the goby check outside first.
  if (distance < (watching ? 2.65 : 1.55)) {
    if (!pair.alarm && watching) pair.flick = 0.52;
    pair.alarm = 3.8;
  } else pair.alarm = Math.max(0, pair.alarm - dt);
  if (distance < 1.85) pair.hide = 2;
  else pair.hide = Math.max(0, pair.hide - dt);
  pair.flick = Math.max(0, pair.flick - dt);
  pair.guard = towards(
    pair.guard,
    pair.hide && pair.flick < 0.25 ? 0 : 1,
    dt * (pair.hide ? 3.5 : 1.25),
  );
  if (!pair.alarm) pair.work += dt;
  excavate(pair, dt, occupied);
  for (let n = 0; n < gobies.length; n++) {
    const goby = gobies[n];
    if (goby.meal) continue;
    const [x, z, facing] = posts[goby === pair.lookout ? 0 : n];
    const phase = pair.work + 1.7 * n;
    // Back over the rim, then drop in tail first.
    const reach = Math.hypot(x, z);
    const rim = reaches(rimFloor, 0.158) - 0.36;
    const s = MathUtils.lerp(rim, reaches(rimFloor, reach), pair.guard);
    const lie = restOn(rimFloor, s, scaled(gobyBelly, goby.size), 0.09);
    const settled = MathUtils.smoothstep(pair.guard, 0.72, 1);
    const along = MathUtils.lerp(lie.x, reach, settled) / reach;
    const sway = facing + 0.11 * Math.sin(phase * 1.32);
    const outward = Math.atan2(z, -x) - sway;
    goby.sheltered = pair.guard < 0.2;
    goby.position.set(
      center.x + x * along,
      center.y + MathUtils.lerp(lie.y, 0.093, settled),
      center.z + z * along,
    );
    goby.heading = sway +
      Math.atan2(Math.sin(outward), Math.cos(outward)) * (1 - settled);
    goby.incline = MathUtils.lerp(
      lie.incline, 0.145 + 0.018 * Math.sin(phase * 2.7), settled);
    goby.shade = MathUtils.smoothstep(pair.guard, 0.15, 0.5);
    goby.warning = pair.flick;
  }
  if (!shrimp.meal) {
    // Walk up the tunnel floor, tip over the worn lip and level out.
    const s = MathUtils.lerp(deepest, farthest, pair.out);
    const { x, y, incline } =
      restOn(laneFloor, s, scaled(shrimpBelly, shrimp.size), 0.1);
    shrimp.position.set(
      center.x - x * Math.cos(LANE),
      center.y + y,
      center.z + x * Math.sin(LANE),
    );
    // The claws hold the heap on the ground and push it.
    if (shrimp.carrying || (shrimp.shove && pair.load))
      // Sand that has been pushed never rolls back.
      pair.heap = Math.max(pair.heap, lowerClaws(shrimp, x, y, incline, pair) + AHEAD);
    const pushing = shrimp.carrying || (shrimp.shove > 0 && shrimp.shove < 1);
    // It takes hold of the sand before it comes into view.
    shrimp.press = pushing && pair.out < HIDDEN + 0.1 ? 1
      : towards(shrimp.press ?? 0, pushing ? 1 : 0, dt * 5);
    shrimp.heading = LANE;
    shrimp.incline = incline;
    shrimp.tuck = 1 - MathUtils.smoothstep(pair.out, 0.66, 0.86);
    shrimp.sheltered = pair.out < HIDDEN;
    shrimp.shade = MathUtils.smoothstep(pair.out, HIDDEN, HALFWAY - 0.05);
  }
}

export function updatePairs(pairs, player, dt, threats, park, record, calm = false) {
  const col = Math.round((player.x - first[0]) / spacing);
  const row = Math.round((player.z - first[1]) / spacing);
  for (const [k, pair] of pairs.entries()) {
    const i = Math.round((col - (k % 3)) / 3) * 3 + (k % 3);
    const j = Math.round((row - Math.floor(k / 3)) / 3) * 3 + Math.floor(k / 3);
    if (pair.i !== i || pair.j !== j) relocate(pair, i, j);
    if (!pair.center) continue;
    let d = calm ? Infinity : player.distanceTo(pair.center);
    for (const other of threats) d = Math.min(d, other.distanceTo(pair.center));
    movePair(pair, dt, park ? Infinity : d, !park || !!record[pair.goby.i],
      !park || !!record[pair.shrimp.i]);
  }
}
