import { isJelly } from "./jellies.js";
import { MathUtils, Vector3 } from "three";
import { MANTIS, balance } from "../config/balance.js";
import {
  FROGFISH,
  SARDINE,
  isAshore,
  isCrab,
  shellfish,
  species,
} from "../data/catalog.js";
import { isBottomInvertebrate } from "../data/bivalves.js";
import { hazards } from "../gameplay/hazards.js";
import { hurt, maxHealth } from "../economy/wallet.js";
import { SAND_Y } from "../world/caves.js";
import { insideMeadow } from "../world/meadows.js";
import { insideForest } from "../world/kelpForests.js";
import { hash } from "../world/plantTiles.js";
import { openSand } from "./crabWalk.js";
import { flee } from "./behaviors.js";
import { denAt, isPartner } from "./burrowPairs.js";

const { range, damage, otherChance } = balance.mantis;
const step = 18;
function place(f, i, j) {
  f.cellX = i;
  f.cellZ = j;
  f.absent = true;
  f.prey = null;
  f.randomHunt = undefined;
  f.wait = 2;
  f.punch = 0;
  f.hide = 0;
  f.sheltered = false;
  const pair = denAt(i, j);
  for (let n = 0; n < 40; n++) {
    const x = i * step - 2.8 + (n ? 10 * hash(i, j, n) - 5 : 0);
    const z = j * step - 1.05 + (n ? 10 * hash(i, j, n + 50) - 5 : 0);
    if (
      !openSand(x, z, 1.2) ||
      insideMeadow(x, z) > -1 ||
      insideForest(x, z) > -1
    )
      continue;
    if (pair && Math.hypot(pair.x - x, pair.z - z) < 1.6) continue;
    f.home.set(x, SAND_Y + 0.12, z);
    f.position.copy(f.home);
    f.position.z += 0.39;
    f.heading = Math.PI / 2;
    f.incline = 0;
    f.absent = false;
    return;
  }
}
export function addMantis(list, positions, create) {
  list.mantis = Array.from({ length: 9 }, (_, k) => {
    const f = k ? create(positions[MANTIS], MANTIS) : list[MANTIS];
    if (k) list.push(f);
    f.rockSlot = k;
    place(f, k % 3, Math.floor(k / 3));
    return f;
  });
}

export function smallFish(f) {
  const id = f.i;
  return (
    id !== undefined &&
    species[id][4] <= 30 &&
    !isAshore(id) &&
    !f.shore &&
    !isCrab(id) &&
    !isJelly(id) &&
    !shellfish(id) &&
    !isBottomInvertebrate(id) &&
    !hazards[id] &&
    !isPartner(id) &&
    id !== MANTIS &&
    id !== FROGFISH &&
    (id !== SARDINE || f.leader !== undefined)
  );
}
export const exposed = (f) =>
  f.available &&
  !f.held &&
  !f.meal &&
  !f.snare &&
  !f.absent &&
  !f.unlock &&
  !f.sheltered &&
  !f.buried &&
  f.arrival >= 0.9 &&
  f.position.y > SAND_Y &&
  f.i !== undefined &&
  !f.shore &&
  !isAshore(f.i) &&
  (f.i !== SARDINE || f.leader !== undefined);

function choosePrey(f, school, random) {
  // An empty ambush site must not cause repeated rolls for the rare hunt.
  f.randomHunt ??= random() < otherChance;
  let nearest = range, candidates = 0;
  for (const other of school) {
    if (other === f || !exposed(other) || other.position.z < f.home.z - 0.15)
      continue;
    const d = other.position.distanceTo(f.home);
    if (d >= range) continue;
    if (f.randomHunt) {
      // Reservoir sampling gives every exposed non-crab the same chance.
      if (!isCrab(other.i) && random() < 1 / ++candidates) f.prey = other;
    } else if (isCrab(other.i) && d < nearest) {
      nearest = d;
      f.prey = other;
    }
  }
}

const delta = new Vector3();
function strike(f, prey) {
  const lethal = isCrab(prey.i);
  if (hurt(prey, lethal ? (prey.hp ?? maxHealth(prey)) : damage)) {
    prey.meal = { mouth: prey.position.clone(), elapsed: 0, shot: true };
  } else if (smallFish(prey)) flee(prey, f.position, false);
  f.randomHunt = undefined;
  f.punch = 0.28;
  f.prey = null;
  f.hide = 3.5;
  f.wait = 9;
}

// Watch from the entrance, dash only a short way and commit to one blow.
export function ambush(
  f,
  school,
  dt,
  distance,
  watch = false,
  peaceful = false,
  random = Math.random,
) {
  f.wait = Math.max(0, f.wait - dt);
  f.punch = Math.max(0, f.punch - dt);
  f.hide = Math.max(0, f.hide - dt);
  if (f.punch > 0) return;
  if (watch || peaceful) {
    f.prey = null;
    f.hide = 0;
  } else if (distance < 1.45 || f.panic > 0) {
    f.prey = null;
    f.hide = 2.4;
    f.panic = 0;
  }
  if (!f.prey && !f.hide && !f.wait && !watch && !peaceful) {
    choosePrey(f, school, random);
    f.pursuit = 0.85;
    f.wait = 0.3;
  }
  if (f.prey) {
    const prey = f.prey;
    f.pursuit -= dt;
    if (
      !exposed(prey) ||
      f.pursuit <= 0 ||
      prey.position.z < f.home.z - 0.15 ||
      prey.position.distanceTo(f.home) > range + 0.35
    ) {
      f.prey = null;
      f.hide = 1.6;
      f.wait = 3;
    } else {
      const d = delta.subVectors(prey.position, f.position).length();
      f.heading = Math.atan2(delta.z, -delta.x);
      f.incline = Math.atan2(delta.y, Math.hypot(delta.x, delta.z));
      const reach = f.size * 0.72;
      if (d > 0)
        f.position.addScaledVector(
          delta,
          Math.min(4.6 * dt, Math.max(0, d - reach)) / d,
        );
      f.sheltered = false;
      if (f.position.distanceTo(prey.position) <= reach + 0.05) {
        strike(f, prey);
        return prey;
      }
      return;
    }
  }
  f.goal.copy(f.home);
  if (!f.hide) f.goal.z += 0.39;
  const d = delta.subVectors(f.goal, f.position).length();
  if (d)
    f.position.addScaledVector(
      delta,
      Math.min(1, (dt * (f.hide ? 3.6 : 1.25)) / d),
    );
  f.scanTime = (f.scanTime || 0) + dt * 1.3;
  f.heading = Math.PI / 2 + 0.18 * Math.sin(f.scanTime);
  f.incline = 0.045;
  f.sheltered = f.position.distanceTo(f.home) < 0.16;
}

export function moveMantis(f, school, player, dt, park, calm = false) {
  const k = f.rockSlot;
  const i = Math.round(((player.x + 2.8) / step - (k % 3)) / 3) * 3 + (k % 3);
  const j =
    Math.round(((player.z + 1.05) / step - Math.floor(k / 3)) / 3) * 3 +
    Math.floor(k / 3);
  if (!f.held && !f.meal && (i !== f.cellX || j !== f.cellZ)) place(f, i, j);
  if (f.absent || f.meal || f.home.distanceTo(player) > 15) return;
  return ambush(f, school, dt, calm ? Infinity : f.home.distanceTo(player), f.held, park);
}
