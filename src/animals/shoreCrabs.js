import { holdDisplay, noticeDiver, startDisplay } from "./crabReaction.js";
import { MathUtils, Vector3 } from "three";
import {
  SHORE,
  coastDistance,
  groundAt,
  islandPoint,
  rocksOn,
} from "../world/islands.js";
import { balance, HORSESHOE_CRAB } from "../config/balance.js";

export const blueCrab = {
  entry: [
    "Blue Crab",
    "Callinectes sapidus",
    "Common",
    "Look for blue claws on the sandy seabed or along island shores. Underwater, blue crabs hide beneath ledges or bury themselves in sand. One that raises its claws is ready to pinch.",
    18,
    300,
  ],
  size: 0.29,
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
export const SHORE_CRAB_SIZE = 0.25;
const random = MathUtils.randFloat;
const alarm = 3;

// Crabs walk along the shore from rock to rock, rest under them, and run under
// the nearest one from the diver.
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
// Usually walk on to a neighbouring rock. Following the shore one rock at a
// time keeps the crab on the sand.
function nextGoal(f) {
  const rocks = rocksOn(f.island);
  if (Math.random() < 0.75) {
    // Turn back at either side of the south beach, which has no rocks.
    const at = rocks.indexOf(f.rock),
      step = Math.random() < 0.5 ? 1 : -1;
    f.rock = rocks[at + step] ?? rocks[at - step];
  }
  f.resting = Math.random() < balance.crabs.rockChance;
  if (f.resting) place(f.goal, f.rock.x, f.rock.z, f.size);
  else f.goal.copy(roamSpot(f, f.rock));
}
function nearestRock(f) {
  const { x, z } = f.position;
  const far = (rock) => Math.hypot(rock.x - x, rock.z - z);
  return rocksOn(f.island).reduce((a, b) => (far(b) < far(a) ? b : a));
}
export function settleCrab(f, island) {
  const rocks = rocksOn(island);
  f.island = island;
  f.noticedDiver = false;
  f.display = null;
  f.sandDepth = 0;
  if (wades(f)) {
    f.hiding = f.sheltered = f.resting = false;
    f.incline = f.speed = f.panic = 0;
    f.timer = random(1, 5);
    wade(f.position, f, random(0, 2 * Math.PI));
    f.goal.copy(f.position);
    return;
  }
  f.rock = rocks[Math.floor(Math.random() * rocks.length)];
  f.sheltered = f.hiding = f.resting = false;
  f.incline = f.speed = f.panic = 0;
  f.timer = random(1, 5);
  f.position.copy(roamSpot(f, f.rock));
  f.goal.copy(f.position);
}
export function hideCrab(f) {
  if (wades(f)) {
    f.panic = 3;
    // Start from where it is now, not from where it was heading. A longer way
    // would cut across the beach.
    const { x, z } = f.position;
    const along = Math.atan2(z - f.island.z, x - f.island.x);
    wade(f.goal, f, along + (Math.random() < 0.5 ? -0.2 : 0.2));
    return;
  }
  f.display = null;
  f.hiding = true;
  f.resting = false;
  f.rock = nearestRock(f);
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
export function moveCrab(f, dt, player, island, tracked = false, choose) {
  if (f.island?.key !== island.key) settleCrab(f, island);
  const p = f.position;
  f.panic = Math.max(0, f.panic - dt);
  if (wades(f)) {
    if (!tracked) f.timer -= dt;
    crawl(f, dt);
    return;
  }
  const near = p.distanceTo(player) < alarm;
  const choice = noticeDiver(f, near, choose);
  if (choice === "display") startDisplay(f);
  if (f.display) {
    f.speed = 0;
    if (!holdDisplay(f, dt, player, (x, z) => {
      const coast = coastDistance(island, x, z);
      return coast > SHORE - 1.9 && coast < SHORE + 0.5;
    }))
      f.goal.copy(f.position);
    place(p, p.x, p.z, f.size);
    return;
  }
  if (choice === "burrow" || f.sandDepth) {
    f.speed = 0;
    f.sandDepth = MathUtils.clamp(f.sandDepth + (near ? dt : -dt) * 2, 0, 1);
    f.sheltered = f.sandDepth >= 0.8;
    return;
  }
  if (f.sheltered) {
    f.timer -= dt;
    if (near) f.timer = Math.max(f.timer, 2);
    if (f.timer > 0) return;
    // Come out beside the rock before setting off again.
    f.sheltered = f.hiding = f.resting = false;
    f.goal.copy(roamSpot(f, f.rock));
    f.timer = random(...balance.crabs.pause);
  }
  if (choice === "run") hideCrab(f);
  step.copy(f.goal).sub(p).setY(0);
  const left = step.length();
  if (left < 0.06) {
    f.speed = 0;
    if (f.hiding || (f.resting && !tracked)) {
      f.sheltered = true;
      f.timer = random(...balance.crabs[f.hiding ? "hide" : "rest"]);
    } else if (!tracked && (f.timer -= dt) <= 0) {
      nextGoal(f);
      f.timer = random(...balance.crabs.pause);
    }
    return;
  }
  f.speed = f.hiding ? 2 : 0.45;
  const go = Math.min(left, f.speed * dt) / left;
  // Crabs walk sideways, so face across the direction of travel.
  f.heading = Math.atan2(step.z, -step.x) + Math.PI / 2;
  place(p, p.x + step.x * go, p.z + step.z * go, f.size);
}
