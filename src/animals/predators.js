import { MathUtils, Vector3 } from "three";

import { balance } from "../config/balance.js";
import { SAND_Y } from "../world/caves.js";
import { insideForest, nearestForest } from "../world/kelpForests.js";

const inKelp = (p) => p.y > SAND_Y && insideForest(p.x, p.z) > 0;

// Include the diver during a chase: a bite can reach past the forest edge.
// Cache the decision through the whole approach, even across repeated bites.
export function kelpBlocks(f, player, random = Math.random) {
  if (!inKelp(f.position) && !(f.alert && inKelp(player))) {
    f.kelpBlocked = undefined;
    return false;
  }
  return (f.kelpBlocked ??= random() >= 0.3);
}

// School hunters stay in the world after a refused entry. Turn them back
// and keep their decision while they circle near the same forest edge.
export function turnFromKelp(f, player, random = Math.random) {
  const p = f.position;
  const depth = insideForest(p.x, p.z);
  if (depth <= 0 || p.y <= SAND_Y) {
    if (p.y <= SAND_Y || (depth < -5 && !inKelp(player)))
      f.kelpBlocked = undefined;
    return false;
  }
  if (!kelpBlocks(f, player, random)) return false;
  const center = nearestForest(p.x, p.z);
  const axis = Math.abs(p.x - center.x) > Math.abs(p.z - center.z) ? "x" : "z";
  const sign = p[axis] < center[axis] ? -1 : 1;
  p[axis] += sign * (depth + 0.5 * f.size);
  f.heading = axis === "x" ? (sign > 0 ? Math.PI : 0) : sign * Math.PI / 2;
  f.home.x = p.x;
  f.home.z = p.z;
  f.goal.copy(p);
  f.goal[axis] += sign * 4;
  f.decision = 1;
  return true;
}

// Predators that stay in the water turn away at the edge instead, and break
// off the chase of a diver inside.
export function stayOutOfKelp(f, player, random = Math.random) {
  const p = f.position;
  const depth = insideForest(p.x, p.z);
  const inside = inKelp(p);
  if (!inside && !(f.alert && inKelp(player))) {
    if (p.y <= SAND_Y || depth < -5) f.kelpBlocked = undefined;
    return false;
  }
  if (!kelpBlocks(f, player, random)) return false;
  loseInterest(f, player);
  if (!inside) return true;
  const center = nearestForest(p.x, p.z);
  const axis = Math.abs(p.x - center.x) > Math.abs(p.z - center.z) ? "x" : "z";
  const sign = p[axis] < center[axis] ? -1 : 1;
  p[axis] += sign * depth;
  f.home.x = p.x;
  f.home.z = p.z;
  f.home[axis] += sign * LEAVE;
  f.goal?.copy(f.home);
  return true;
}

export const MAX_HP = 102;
export const BARRACUDA = 24,
  VIPERFISH = 62;
export const BITE = Object.freeze({
  shark: 40,
  [BARRACUDA]: 20,
  [VIPERFISH]: 11,
});

export function isPredator(id) {
  return id === BARRACUDA || id === VIPERFISH;
}

// Use distance instead of rolling a new chance on every animation frame.
export function delayPredator(f, travel) {
  stopHunt(f);
  f.kelpBlocked = undefined;
  f.unlock = travel + MathUtils.randFloat(175, 255);
  f.cooldown = f.panic = f.calm = 0;
  f.gaveUp = false;
}

export function stopHunt(f) {
  f.alert = 0;
  f.retreat = null;
  f.cooldown = 3;
}

// How far it swims off after losing interest.
const LEAVE = 14;
// Sharks and the great barracuda do not vanish when a chase ends. They swim
// away from the diver, and the barracuda stays calm for a while. A hostile
// shark only breaks off, and attacks again as soon as it can reach the diver.
export function loseInterest(f, player) {
  if (!f.hostile) {
    if (f.alert) f.gaveUp = true; // Shown to the player once.
    f.calm = MathUtils.randFloat(...balance.hunters.calm);
  }
  stopHunt(f);
  f.doubt = 0;
  const p = f.position;
  const dx = p.x - player.x,
    dz = p.z - player.z;
  const away = LEAVE / (Math.hypot(dx, dz) || 1);
  f.home.x = p.x + dx * away;
  f.home.z = p.z + dz * away;
  if (!f.goal) return;
  f.goal.copy(f.home);
  f.decision = 10;
  f.returnTrip = null;
}
// The rock shelf hides everything on its other side.
export const sameWater = (p, player) => p.y > SAND_Y === player.y > SAND_Y;
// Only a predator that nobody can see may leave the reef.
export function outOfSight(f, player, view) {
  const distance = f.position.distanceTo(player);
  if (!sameWater(f.position, player)) return distance > 20;
  return distance > 60 || (distance > 47 && !!view && !view.containsPoint(f.position));
}

// Aim along the tangent while peeling away from the bite. As the barracuda
// reaches its circling radius, ease out the outward part of the turn.
function circleDiver(f, player) {
  const p = f.position;
  const dx = p.x - player.x,
    dz = p.z - player.z;
  const radius = Math.hypot(dx, dz);
  const x = radius > 0.01 ? dx / radius : Math.cos(f.heading);
  const z = radius > 0.01 ? dz / radius : -Math.sin(f.heading);
  const outward = MathUtils.clamp((5.45 - radius) * 0.7, -2, 2.6);
  const tangent = 3.4 * f.circleSide;
  f.retreat.set(
    p.x + x * outward - z * tangent,
    player.y,
    p.z + z * outward + x * tangent,
  );
}

// Barracudas and viperfish notice the diver from this many metres.
export const NOTICE = 7;
// A bite starts a distinct retreat so contact cannot hurt every frame.
// "shark" is for hostile sharks only. The others never hunt the diver.
export function pursue(f, player, dt, shark = false, roll = Math.random) {
  const p = f.position;
  const distance = p.distanceTo(player);
  f.cooldown = Math.max(0, (f.cooldown || 0) - dt);
  const stays = !shark && f.i === BARRACUDA;
  const { loseInterest: chance, again, lost } = balance.hunters;
  f.calm = Math.max(0, (f.calm || 0) - dt);
  f.doubt = Math.max(0, (f.doubt || 0) - dt);
  if (f.alert && distance > 11 && !shark) {
    if (!stays) stopHunt(f);
    else if (distance > lost) loseInterest(f, player);
    else if (!f.doubt) {
      f.doubt = again;
      if (roll() < chance) loseInterest(f, player);
    }
  }
  if (!f.alert) {
    // A shark that has noticed the diver once finds them again anywhere.
    const notices = shark ? (f.hunting ? Infinity : 8.5) : NOTICE;
    if (f.cooldown || f.calm || distance > notices) return null;
    f.hunting = shark;
    f.alert = 0;
    f.panic = 0;
  }
  f.alert += dt;
  const circling = f.i === BARRACUDA && !shark;
  if (
    f.retreat &&
    (f.backTime <= 0 || (!circling && p.distanceTo(f.retreat) < 0.45))
  ) {
    f.retreat = null;
    f.alert = dt;
    // Decide after each bite whether to come back for another.
    if (stays && roll() < chance) {
      loseInterest(f, player);
      return null;
    }
  }
  if (f.retreat && circling) circleDiver(f, player);
  const delta = (f.retreat || player).clone().sub(p);
  const error = Math.atan2(delta.z, -delta.x) - f.heading;
  const turn = dt * (shark ? 3.8 : 6);
  f.heading += MathUtils.clamp(
    Math.atan2(Math.sin(error), Math.cos(error)),
    -turn,
    turn,
  );
  const facing = Math.max(
    0,
    Math.cos(Math.atan2(delta.z, -delta.x) - f.heading),
  );
  const speed = f.retreat
    ? circling
      ? 5.4
      : 4.8
    : f.alert < 0.85
      ? 0.65
      : shark
        ? 4.3
        : 6.4;
  f.speed = MathUtils.damp(f.speed, speed * facing, 10, dt);
  f.incline = Math.atan2(delta.y, Math.hypot(delta.x, delta.z));
  // Stop when the jaws reach the diver, before the body crosses the camera.
  const reach = shark ? 2.4 : 0.55 * f.size + 0.46;
  const room = f.retreat ? delta.length() : Math.max(0, distance - reach);
  const step = Math.min(room, dt * f.speed);
  const horizontal = step * Math.cos(f.incline);
  p.x -= horizontal * Math.cos(f.heading);
  p.y += step * Math.sin(f.incline);
  p.z += horizontal * Math.sin(f.heading);
  if (f.retreat) {
    f.backTime -= dt;
    return "retreat";
  }
  if (f.alert < 0.85 || p.distanceTo(player) > reach + 0.015) return "chase";
  if (circling) {
    f.circleSide = Math.random() < 0.5 ? -1 : 1;
    f.retreat = new Vector3();
    circleDiver(f, player);
    f.backTime = 2.65;
  } else {
    const away = new Vector3(Math.cos(f.heading), 0, -Math.sin(f.heading));
    f.retreat = p.clone().addScaledVector(away, 6);
    f.backTime = 2.1;
  }
  f.speed = 0;
  return "hit";
}
