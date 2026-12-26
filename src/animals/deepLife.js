import { MathUtils } from "three";
import { deepOf, isDeep } from "../data/catalog.js";
import { balance } from "../config/balance.js";
import { SAND_Y } from "../world/caves.js";
import {
  FLOOR_Y,
  MUD_Y,
  floorHeight,
  followTrench,
  lipAt,
  plainHeight,
  trenchMiddle,
  wallAt,
} from "../world/deepTrench.js";

// Life in the deep trenches. The trenches are long and dark, so the animals
// stay with the diver: one that is left behind comes back ahead, out of sight.
const { clamp, damp, randFloat: random } = MathUtils;
const { sin, cos, atan2, abs, hypot, sign, PI, max, min } = Math;
const SIGHT = 24, // Nothing can be seen beyond this distance.
  LOST = 27,
  CALM = 2.2; // How close the diver may come to an animal on the mud.

// Too far above the mud to see anything down there.
export const seesDeep = (player) => player.y < MUD_Y + SIGHT;
export const isGrounded = (id) => !!deepOf(id)?.ground;

const angle = (a) => atan2(sin(a), cos(a));
// How far from the middle of the trench an animal can be.
function roomFor(f, x, side) {
  return max(1, wallAt(x, clamp(f.position.y, FLOOR_Y + 2, MUD_Y - 1), side) - 0.4 * f.size - 0.4);
}
// Hold a point between the walls, or on the plain beside them.
function within(f, p, x, z) {
  const middle = trenchMiddle(x, z),
    off = p.z - middle,
    side = off < 0 ? -1 : 1;
  if (deepOf(f.i)?.plain) {
    const edge = lipAt(p.x, side) + 0.6 + 0.3 * f.size;
    if (abs(off) < edge) p.z = middle + side * edge;
    return;
  }
  const room = roomFor(f, p.x, side) - (isGrounded(f.i) ? 3.5 : 0);
  if (abs(off) > room) p.z = middle + side * room;
}
const heightAt = (f, x, z) =>
  (deepOf(f.i).plain ? plainHeight(x, z) : floorHeight(x, z)) + deepOf(f.i).stand * f.size;

// Give an animal a new place. "dx" is how far along the trench.
function place(f, player, dx) {
  const { position: p, home, goal } = f;
  p.x = player.x + dx;
  p.y = home.y = f.usualY ?? home.y;
  const middle = followTrench(player.x, player.z, p.x),
    off = player.z - trenchMiddle(player.x, player.z);
  if (deepOf(f.i)?.plain) {
    const side = abs(off) > 6 ? sign(off) : random(-1, 1) < 0 ? -1 : 1;
    const from = lipAt(p.x, side) + 1;
    // Stay near a diver who follows the plain away from the trench.
    p.z = middle + side * max(from + random(0, 8), abs(off) - 9 + random(0, 18));
  } else p.z = middle + random(-1, 1) * roomFor(f, p.x, off < 0 ? -1 : 1);
  within(f, p, p.x, p.z);
  if (isGrounded(f.i)) p.y = home.y = heightAt(f, p.x, p.z);
  home.copy(p);
  goal.copy(p);
  f.heading = random(-PI, PI);
  f.incline = f.panic = f.wary = 0;
  f.decision = f.rest = 0;
  f.passPoint = f.returnTrip = f.stroll = null;
}

// Fill the water around a diver who has just arrived.
export function settleDeep(school, player) {
  for (const f of school) {
    if (!isDeep(f.i)) continue;
    place(f, player, random(3, SIGHT) * (random(-1, 1) < 0 ? -1 : 1));
    f.arrival = 1;
  }
}
// Bring back an animal that is far away. It appears in the dark.
export function stayNear(f, player) {
  const dx = f.position.x - player.x,
    dz = f.position.z - player.z;
  // The trench can lie between the diver and an animal on the plain.
  if (abs(dx) < LOST && abs(dz) < (deepOf(f.i)?.plain ? 40 : LOST)) return;
  const side = abs(dx) < 40 && dx ? -sign(dx) : random(-1, 1) < 0 ? -1 : 1;
  place(f, player, side * random(19, SIGHT));
  f.arrival = 0;
}
// After swimming, stay out of the rock and turn along the trench.
export function keepInTrench(f) {
  const { position: p, goal, home } = f;
  p.y = clamp(p.y, FLOOR_Y + 0.35 * f.size + 0.2, MUD_Y - 0.5);
  const { z } = p;
  within(f, p, p.x, p.z);
  within(f, home, p.x, p.z);
  if (z === p.z) return;
  f.panic = min(f.panic, 0.4);
  // Swim on in the direction it faces, a little away from the wall.
  const way = cos(f.heading) < 0 ? 1 : -1;
  goal.x = p.x + way * 6;
  goal.z = p.z + sign(trenchMiddle(p.x, p.z) - p.z) * 2.5;
  f.decision = random(3, 6);
}

// Walk, crawl or stand on the mud. In the sanctuary they live on its sand.
export function moveOnMud(f, dt, player, park) {
  const { ground, kind, stand } = deepOf(f.i);
  const p = f.position;
  f.arrival = min(1, f.arrival + dt * 1.9);
  f.panic = max(0, f.panic - dt);
  const dx = p.x - player.x,
    dz = p.z - player.z;
  const scared = !park && !f.panic && hypot(dx, p.y - player.y, dz) < CALM;
  if (scared) {
    // Fish shoot away. The others only hurry.
    f.panic = kind === "fish" ? 1.1 : 2.5;
    const a = atan2(dz, dx) + random(-0.5, 0.5);
    f.stroll = { x: p.x + 6 * cos(a), z: p.z + 6 * sin(a) };
    f.rest = 0;
  }
  f.rest = max(0, (f.rest ?? 0) - dt);
  if (!f.stroll && !f.rest) {
    const a = random(-PI, PI),
      far = random(0.6, 2.4) * f.range;
    f.stroll = { x: p.x + far * cos(a), z: p.z + far * sin(a) };
  }
  let speed = 0;
  if (f.stroll) {
    const x = f.stroll.x - p.x,
      z = f.stroll.z - p.z;
    const way = atan2(z, -x);
    // Crabs walk sideways, whichever side is closer.
    let turn = angle(way - f.heading);
    if (ground === "sideways") turn = angle(turn - (turn < 0 ? -1 : 1) * (PI / 2));
    const most = f.turn * (f.panic ? 5 : 0.7) * dt;
    f.heading += clamp(turn, -most, most);
    const pace = f.panic ? (kind === "fish" ? 1.6 + 1.6 * f.power : 2.4 * f.cruise) : f.cruise;
    speed = abs(turn) < 0.9 ? pace : 0.2 * pace;
    const left = hypot(x, z);
    if (left < 0.15 || (!f.panic && random(0, 1) < dt * 0.02)) {
      f.stroll = null;
      // The tripod fish and the lizardfish mostly wait.
      f.rest = ground === "stand" || ground === "rest" ? random(12, 35) : random(1, 6);
    } else {
      const step = min(left, speed * dt);
      p.x += (x / left) * step;
      p.z += (z / left) * step;
    }
  }
  f.speed = damp(f.speed, speed, 6, dt);
  if (park) {
    p.y = damp(p.y, SAND_Y + stand * f.size, 6, dt);
    return;
  }
  const { z } = p;
  within(f, p, p.x, p.z);
  if (z !== p.z) f.stroll = null;
  // Fish that hurry leave the mud for a moment.
  const lift = kind === "fish" && f.panic ? 0.5 * f.size * sin(PI * min(1, f.panic)) : 0;
  p.y = damp(p.y, heightAt(f, p.x, p.z) + lift, 8, dt);
  f.home.copy(p);
}
export const deepCopies = (id) => deepOf(id)?.count ?? balance.deep.dragonfish;
