import { MathUtils, Vector3 } from "three";
import {
  SHORE,
  coastDistance,
  groundAt,
  islandPoint,
  rocksOn,
} from "../world/islands.js";
import { HORSESHOE_CRAB } from "../config/balance.js";

export const blueCrab = {
  entry: [
    "Blue Crab",
    "Callinectes sapidus",
    "Common",
    "Look for blue claws on the sandy seabed or along island shores. Underwater, blue crabs hide beneath ledges or bury themselves in sand.",
    18,
    300,
  ],
  size: 0.62,
};
export const horseshoeCrab = {
  entry: [
    "Atlantic Horseshoe Crab",
    "Limulus polyphemus",
    "Rare",
    "Sandy bays of the western Atlantic. Look in the shallow water along an island's beach for a brown dome with a long tail.",
    30,
    900,
  ],
  size: 0.66,
};
export const SHORE_CRAB_SIZE = 0.78;
const random = MathUtils.randFloat;
const alarm = 3;

// Crabs roam on the sand around one rock and run under it from the diver.
function place(p, x, z, size) {
  return p.set(x, groundAt(x, z) + 0.17 * size, z);
}
// Horseshoe crabs crawl on the sand under the shallow water around the beach.
// They do not use the rocks. "along" is the bearing from the island's centre.
const wades = (f) => f.i === HORSESHOE_CRAB;
function wade(p, f, along, r = SHORE + random(0.5, 1.2)) {
  const [x, z] = islandPoint(f.island, r, along);
  f.along = along;
  return wadeAt(p, x, z, f.size);
}
const wadeAt = (p, x, z, size) => p.set(x, groundAt(x, z) + 0.07 * size, z);
function roamSpot(f, rock) {
  const spot = new Vector3();
  for (let k = 0; k < 20; k++) {
    const a = random(0, 2 * Math.PI),
      r = rock.size + random(0.4, 1.5);
    const x = rock.x + r * Math.cos(a),
      z = rock.z + r * Math.sin(a);
    const coast = coastDistance(f.island, x, z);
    if (coast > SHORE - 1.9 && coast < SHORE + 0.5)
      return place(spot, x, z, f.size);
  }
  return place(spot, rock.x, rock.z, f.size);
}
export function settleCrab(f, island) {
  const rocks = rocksOn(island);
  f.island = island;
  if (wades(f)) {
    f.hiding = f.sheltered = false;
    f.incline = f.speed = f.panic = 0;
    f.timer = random(1, 5);
    wade(f.position, f, random(0, 2 * Math.PI));
    f.goal.copy(f.position);
    return;
  }
  f.rock = rocks[Math.floor(Math.random() * rocks.length)];
  f.sheltered = f.hiding = false;
  f.incline = f.speed = f.panic = 0;
  f.timer = random(1, 5);
  f.position.copy(roamSpot(f, f.rock));
  f.goal.copy(f.position);
}
export function hideCrab(f) {
  if (wades(f)) {
    f.panic = 3;
    wade(f.goal, f, f.along + (Math.random() < 0.5 ? -0.2 : 0.2));
    return;
  }
  f.hiding = true;
  f.panic = 1;
  place(f.goal, f.rock.x, f.rock.z, f.size);
}
// Wait on the open sand when the journal tracks this crab.
export function waitOnShore(f, island) {
  settleCrab(f, island);
  if (wades(f)) {
    wade(f.position, f, Math.PI / 2, SHORE + 0.6);
    f.goal.copy(f.position);
    f.heading = 0;
    f.timer = 8;
    return;
  }
  const [x, z] = islandPoint(island, SHORE - 0.8, Math.PI / 2);
  place(f.position, x, z, f.size);
  f.goal.copy(f.position);
  f.timer = 8;
}
const step = new Vector3();
function crawl(f, dt) {
  const p = f.position;
  step.copy(f.goal).sub(p).setY(0);
  const left = step.length();
  if (left < 0.06) {
    f.speed = 0;
    if (f.timer > 0) return;
    // Short legs along the coast keep the whole path in the water.
    wade(f.goal, f, f.along + random(-0.15, 0.15));
    f.timer = random(4, 12);
    return;
  }
  f.speed = f.panic ? 0.5 : 0.13;
  const go = Math.min(left, f.speed * dt) / left;
  const turn = Math.atan2(step.z, -step.x) - f.heading;
  f.heading += MathUtils.clamp(
    Math.atan2(Math.sin(turn), Math.cos(turn)),
    -2 * dt,
    2 * dt,
  );
  wadeAt(p, p.x + step.x * go, p.z + step.z * go, f.size);
}
export function moveCrab(f, dt, player, island, tracked = false) {
  if (f.island?.key !== island.key) settleCrab(f, island);
  const p = f.position;
  f.panic = Math.max(0, f.panic - dt);
  if (!tracked) f.timer -= dt;
  if (wades(f)) {
    crawl(f, dt);
    return;
  }
  const near = p.distanceTo(player) < alarm;
  if (f.sheltered) {
    if (near) f.timer = Math.max(f.timer, 2);
    if (f.timer > 0) return;
    f.sheltered = f.hiding = false;
    f.goal.copy(roamSpot(f, f.rock));
  }
  if (near && !tracked && !f.hiding) hideCrab(f);
  step.copy(f.goal).sub(p).setY(0);
  const left = step.length();
  if (left < 0.06) {
    f.speed = 0;
    if (f.hiding) {
      f.sheltered = true;
      f.timer = random(4, 7);
    } else if (f.timer <= 0) {
      f.goal.copy(roamSpot(f, f.rock));
      f.timer = random(2, 6);
    }
    return;
  }
  f.speed = f.hiding ? 2 : 0.45;
  const go = Math.min(left, f.speed * dt) / left;
  // Crabs walk sideways, so face across the direction of travel.
  f.heading = Math.atan2(step.z, -step.x) + Math.PI / 2;
  place(p, p.x + step.x * go, p.z + step.z * go, f.size);
}
