import { MathUtils, Vector3 as V } from "three";
import { balance } from "../config/balance.js";
import { BLOBFISH, habitatDepth, isAshore, isDeep } from "../data/catalog.js";
import { CEILING_Y, SAND_Y, axisDistance, nearestOpening } from "../world/caves.js";
import { flee } from "./behaviors.js";

// Every night deep fish swim up a level, and at sunrise they go back down.
// Fish from the slope and the trench pass through a cave or trench opening to
// the reef. Fish from the abyss rise to the depth of the trench.
const { randFloat: random, clamp, damp } = MathUtils;
const { wait, speed, share, reef } = balance.nightRise;
// Nothing can be seen beyond this distance.
const SIGHT = 24;

// Blobfish float just above the bottom and stay there. Animals of the deep
// trenches never see the difference between day and night.
export const risesAtNight = (id) =>
  id !== BLOBFISH && !isAshore(id) && -habitatDepth(id) < CEILING_Y && !isDeep(id);

// How deep a species lives at this time of day, in metres.
export function depthNow(id, night) {
  const usual = habitatDepth(id);
  if (!night || !risesAtNight(id)) return usual;
  if (usual > 40) return usual * share;
  // Spread the visitors between the sand and the middle of the reef's water.
  return reef[0] + ((id * 0.618) % 1) * (reef[1] - reef[0]);
}

function arrive(f, y) {
  f.emerging = false;
  f.usualY = f.home.y = f.goal.y = y;
  f.returnDepth = f.swimmingHome = false;
  f.depthDelay = random(15, 50);
  f.decision = 0;
  f.returnTrip = f.passPoint = null;
}

// A new dive at night starts with everyone already in place.
export function settleNight(school) {
  for (const f of school) {
    if (!risesAtNight(f.i) || f.usualY === undefined) continue;
    const y = -depthNow(f.i, true);
    f.position.y += y - f.home.y;
    arrive(f, y);
  }
}

const inShaft = (p) => p.y <= SAND_Y + 0.4 && p.y >= CEILING_Y - 0.4;

// The next point on the way. Rock divides the reef from the deep water, so
// fish cross it only inside an opening.
function nextPoint(f, y) {
  const p = f.position;
  const up = y > SAND_Y;
  if (up ? p.y > SAND_Y + 0.4 : p.y < CEILING_Y - 0.4) {
    // Climb or dive at a slant, straight ahead.
    const ahead = Math.max(5, Math.abs(y - p.y));
    return new V(p.x - ahead * Math.cos(f.heading), y, p.z + ahead * Math.sin(f.heading));
  }
  const hole = nearestOpening(p.x, p.z);
  const x = clamp(p.x, hole.x - hole.half, hole.x + hole.half);
  if (inShaft(p) || axisDistance(hole, p.x, p.z) < 1.2)
    return new V(x, up ? SAND_Y + 1.5 : CEILING_Y - 1.5, hole.z);
  return new V(x, up ? CEILING_Y - 1 : SAND_Y + 1.2, hole.z);
}

// Nobody is watching this fish, so it can take the trip at once. If it ends
// near the diver, let the last part be seen.
function skipAhead(f, y, player) {
  const p = f.position;
  if (y > SAND_Y !== player.y > SAND_Y || Math.abs(y - player.y) > SIGHT) {
    p.y = y;
    return arrive(f, y);
  }
  f.arrival = 0;
  const crosses = p.y > SAND_Y !== y > SAND_Y;
  const hole = nearestOpening(player.x, player.z);
  if (crosses && axisDistance(hole, player.x, player.z) < 26) {
    // Come out of the opening, one after another.
    p.set(
      clamp(player.x + random(-6, 6), hole.x - hole.half, hole.x + hole.half),
      y > SAND_Y ? SAND_Y - 1.5 : CEILING_Y + 1,
      hole.z,
    );
    f.heading = random(-Math.PI, Math.PI);
    f.emerging = true;
    f.home.copy(p);
    return;
  }
  const angle = random(-Math.PI, Math.PI),
    away = random(18, 22);
  p.set(player.x + away * Math.cos(angle), y, player.z + away * Math.sin(angle));
  f.home.copy(p);
  f.goal.copy(p);
  arrive(f, y);
}

// Returns true while the fish is travelling between its two levels.
// "calm" fish are not afraid of the player.
export function riseAndSink(f, night, dt, player, visible, calm = false) {
  if (!risesAtNight(f.i) || f.usualY === undefined) return false;
  const y = -depthNow(f.i, night);
  if (Math.abs(f.usualY - y) < 0.01) return false;
  if (f.nextLevel !== y) {
    f.nextLevel = y;
    // A fish that is already on its way turns around at once.
    f.levelWait = f.trek ? 0 : random(...wait);
    f.climb = random(...speed);
  }
  if ((f.levelWait -= dt) > 0) return false;
  const p = f.position;
  // The rock hides a fish that is well below the shaft from a diver above.
  const hidden = player.y > SAND_Y && p.y < CEILING_Y - 4;
  if (!f.emerging && (!visible || hidden || p.distanceTo(player) > SIGHT)) {
    skipAhead(f, y, player);
    if (!f.emerging) return false;
  }
  // An attack or a scare comes first.
  if (f.alert || f.panic || f.wary) return false;
  // There is no room to flee inside the shaft, so keep going there.
  if (!calm && p.distanceTo(player) < 2.2 && !inShaft(p)) {
    flee(f, player);
    return false;
  }
  f.arrival = Math.min(1, f.arrival + dt * 1.9);
  const way = nextPoint(f, y).sub(p);
  const flat = Math.hypot(way.x, way.z);
  if (flat > 0.4) {
    const error = Math.atan2(way.z, -way.x) - f.heading;
    f.heading += clamp(Math.atan2(Math.sin(error), Math.cos(error)), -2.6 * dt, 2.6 * dt);
  }
  f.incline = damp(f.incline, clamp(Math.atan2(way.y, flat), -0.95, 0.95), 4, dt);
  f.speed = damp(f.speed, f.climb, 2, dt);
  p.addScaledVector(way.normalize(), f.speed * dt);
  f.home.copy(p);
  f.goal.copy(p);
  f.usualY = p.y;
  if (Math.abs(p.y - y) < 0.3) arrive(f, y);
  // It has already moved in this frame, even if it has just arrived.
  return true;
}
