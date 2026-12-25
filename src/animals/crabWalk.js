import { MathUtils } from "three";
import { isLobster, walkerStyle } from "../data/catalog.js";
import { onIsland } from "../world/islands.js";
import {
  MOUTH,
  caveDistance,
  localBoulder,
  localLedge,
  nearCoral,
  prawnLedge,
} from "../world/caves.js";

const random = MathUtils.randFloat;

const within = (rock, x, z, edge) =>
  !!rock && Math.hypot(x - rock.x, z - rock.z) < edge;
// Open sand, clear of cave mouths, islands, rocks and coral.
export function openSand(x, z, size) {
  const reach = size / 2;
  const ledge = localLedge(x, z),
    small = prawnLedge(ledge),
    boulder = localBoulder(x, z);
  return (
    caveDistance(x, z) > MOUTH + 0.55 + reach &&
    !onIsland(x, z, size) &&
    !within(ledge, x, z, 1.1 * ledge.scale + reach) &&
    !(small && within(small, x, z, 1.1 * small.scale + reach)) &&
    !(boulder && within(boulder, x, z, boulder.radius + reach + 0.45)) &&
    !nearCoral(x, z, reach)
  );
}
export function clearPath(f, x, z) {
  const p = f.position;
  if (!openSand(x, z, f.size)) return false;
  // An animal that starts in a tight spot may walk out of it, but not into another.
  const steps = Math.ceil(Math.hypot(x - p.x, z - p.z) / 0.15);
  let out = false;
  for (let k = 0; k < steps; k++) {
    const open = openSand(
      p.x + ((x - p.x) * k) / steps,
      p.z + ((z - p.z) * k) / steps,
      f.size,
    );
    if (out && !open) return false;
    out ||= open;
  }
  return true;
}
function setOff(f, x, z, cover) {
  f.goal.set(x, f.home.y, z);
  f.walking = true;
  f.cover = false;
  f.toRock = cover;
}
// Stop at one of the two open ends of the ledge.
function walkToRock(f, rock) {
  const p = f.position;
  const ax = Math.sin(rock.angle),
    az = Math.cos(rock.angle);
  const near = (p.x - rock.x) * ax + (p.z - rock.z) * az >= 0 ? 1 : -1;
  for (const side of [near, -near]) {
    const reach = side * (1.1 * rock.scale + f.size / 2 + 0.1);
    const x = rock.x + reach * ax,
      z = rock.z + reach * az;
    if (!clearPath(f, x, z)) continue;
    setOff(f, x, z, true);
    return true;
  }
  return false;
}
function chooseGoal(f, tracked) {
  const { walk, rockChance, rockRange } = walkerStyle(f.i);
  const p = f.position,
    rock = localLedge(p.x, p.z);
  const seek =
    !tracked &&
    !f.rest &&
    within(rock, p.x, p.z, rockRange) &&
    (f.seeking || Math.random() < rockChance);
  if (seek && walkToRock(f, rock)) {
    f.seeking = false;
    return;
  }
  // Coral often blocks the straight way. Go around it in several walks.
  f.seeking = seek;
  const toRock = Math.atan2(rock.z - p.z, rock.x - p.x);
  for (let k = 0; k < 24; k++) {
    // An animal the journal is tracking stays close to where it was found.
    // Settle for shorter walks when the longer ones are blocked.
    const far = tracked ? random(0.4, 0.8) : random(...walk) * (1 - k / 27);
    const a = seek ? toRock + random(-1.3, 1.3) : random(0, 2 * Math.PI);
    const x = p.x + far * Math.cos(a),
      z = p.z + far * Math.sin(a);
    if (clearPath(f, x, z)) return setOff(f, x, z, false);
  }
  f.seeking = false;
  f.pause = 0.5;
}
// Crabs and lobsters walk to a destination on the reef, rest there, then
// choose another one.
export function walkSeabed(f, dt, tracked = false) {
  const { pause, speed } = walkerStyle(f.i);
  const p = f.position;
  p.y = f.home.y;
  f.speed = 0;
  if (!f.walking) {
    f.pause = (f.pause ?? 0) - dt;
    if (f.pause <= 0) chooseGoal(f, tracked);
    if (!f.walking) return;
  }
  const dx = f.goal.x - p.x,
    dz = f.goal.z - p.z;
  const left = Math.hypot(dx, dz);
  let pace = speed;
  if (isLobster(f.i)) {
    // Lobsters walk forwards, so turn toward the goal before setting off.
    const turn = Math.atan2(dz, -dx) - f.heading;
    const error = Math.atan2(Math.sin(turn), Math.cos(turn));
    f.heading += MathUtils.clamp(error, -1.9 * dt, 1.9 * dt);
    pace *= Math.max(0, Math.cos(error)) ** 6;
  }
  const go = Math.min(left, pace * dt);
  if (left > 0) {
    p.x += (dx * go) / left;
    p.z += (dz * go) / left;
  }
  f.speed = pace;
  if (left > go) return;
  f.speed = 0;
  f.walking = false;
  f.pause = random(...pause);
  // takeCover() brings the animal in under the ledge from here.
  f.cover = f.toRock && !tracked;
}
