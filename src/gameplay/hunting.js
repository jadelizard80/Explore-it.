import { inSharkRange, limitShark, SIXGILL } from "../animals/sharkDepth.js";
import { isBottomInvertebrate } from "../data/bivalves.js";
import { MathUtils, Vector3 } from "three";
import { SHARK, nameOf } from "../data/sharks.js";
import { MANTIS, balance, isPistolShrimp } from "../config/balance.js";
import {
  FLYINGFISH,
  SARDINE,
  YELLOWFIN,
  isAshore,
  isCrab,
  isLobster,
  shellfish,
} from "../data/catalog.js";
import { hazards, MORAY, OCTOPUS } from "./hazards.js";
import { isJelly } from "../animals/jellies.js";
import { BARRACUDA, isPredator, sameWater } from "../animals/predators.js";
import { localLedge, SAND_Y } from "../world/caves.js";

const { randFloat: random, clamp, damp } = MathUtils;
export const swallowTime = 0.42;

function suitable(h, f, shark) {
  if (shark && !inSharkRange(h, f.position.y)) return false;
  if (!f.available || f.sheltered || f.buried || f.meal || f.arrival < 0.9)
    return false;
  if (h.i === YELLOWFIN)
    return (
      !f.held &&
      !f.unlock &&
      f.position.y < 0 &&
      (f.i === FLYINGFISH || (f.i === SARDINE && f.leader !== undefined))
    );
  if (h.i === BARRACUDA)
    return (
      !f.held &&
      !f.unlock &&
      f.position.y < 0 &&
      sameWater(h.position, f.position) &&
      edible(f) &&
      barracudaFood(f)
    );
  if (h.i === MORAY || h.i === OCTOPUS) return isCrab(f.i) || isLobster(f.i);
  return edible(f);
}

// Open-water fish that any hunter can take. Leave school leaders swimming so
// their followers keep their formation.
export function edible(f) {
  return (
    !isBottomInvertebrate(f.i) &&
    f.size <= 1.6 &&
    !isCrab(f.i) &&
    !shellfish(f.i) &&
    f.i !== MORAY &&
    f.i !== OCTOPUS &&
    !hazards[f.i] &&
    !isJelly(f.i) &&
    !isPredator(f.i) &&
    (f.i !== SARDINE || f.leader !== undefined)
  );
}

// Fish that a great barracuda could eat, including one that the player became.
export const barracudaFood = (f) =>
  !isAshore(f.i) &&
  !isPistolShrimp(f.i) &&
  f.i !== MANTIS &&
  edible({ ...f, leader: 0 });

function nearestPrey(h, school, range, shark) {
  let prey = null;
  for (const f of school) {
    if (!suitable(h, f, shark)) continue;
    const d = h.position.distanceTo(f.position);
    if (d < range) {
      range = d;
      prey = f;
    }
  }
  return prey;
}

// Use the open tunnel between the two stones supporting a reef ledge.
function denDoor(den, point) {
  const side = point.dot(den.axis) >= den.goal.dot(den.axis) ? 1 : -1;
  den.door.copy(den.goal).addScaledVector(den.axis, side * den.clearance);
}

function swimTo(eel, target, dt) {
  const delta = target.clone().sub(eel.position);
  const distance = delta.length();
  if (!distance) return true;
  const turn = Math.atan2(delta.z, -delta.x) - eel.heading;
  eel.heading += clamp(
    Math.atan2(Math.sin(turn), Math.cos(turn)),
    -7 * dt,
    7 * dt,
  );
  eel.incline = Math.atan2(delta.y, Math.hypot(delta.x, delta.z));
  eel.speed = 2.2 * Math.max(0, Math.cos(turn));
  const step = Math.min(distance, eel.speed * dt);
  eel.position.lerp(target, step / distance);
  return step === distance;
}

export function moveMoray(eel, school, player, dt, canHunt) {
  // Replenish distant encounters under a ledge in the new area.
  const relocate = eel.position.distanceTo(player) > 26;
  if (!eel.refuge || relocate) {
    const origin = relocate ? player : eel.position;
    const rock = localLedge(origin.x, origin.z);
    const goal = new Vector3(rock.x, SAND_Y + 0.18 * rock.scale, rock.z);
    eel.refuge = {
      goal,
      axis: new Vector3(Math.sin(rock.angle), 0, Math.cos(rock.angle)),
      clearance: 0.75 * rock.scale + eel.size / 2,
      door: new Vector3(),
      stage: "return",
    };
    eel.prey = null;
    eel.sheltered = false;
    eel.hunger = random(4, 8);
    denDoor(eel.refuge, eel.position);
    if (relocate || eel.arrival === 0) {
      eel.arrival = 0;
      eel.position.copy(goal);
      eel.heading = Math.PI / 2 + rock.angle;
      eel.incline = 0;
      eel.sheltered = true;
      eel.refuge.stage = "rest";
    }
  }
  eel.arrival = Math.min(1, eel.arrival + dt * 1.9);
  const den = eel.refuge;
  if (den.stage === "rest") {
    eel.speed = 0.025;
    if (!canHunt) return;
    eel.hunger -= dt;
    if (eel.hunger > 0) return;
    eel.prey = nearestPrey(eel, school, 7, false);
    if (!eel.prey) {
      eel.hunger = 1;
      return;
    }
    denDoor(den, eel.prey.position);
    den.stage = "leave";
    eel.pursuit = 6;
  }
  if (den.stage === "leave") {
    if (swimTo(eel, den.door, dt)) den.stage = "hunt";
    eel.sheltered = eel.position.distanceTo(den.goal) < 0.75;
    return;
  }
  if (den.stage === "hunt") {
    if (canHunt && hunt(eel, school, dt)) {
      if (eel.prey) return;
      den.pause = swallowTime;
    } else {
      eel.prey = null;
      eel.hunger = random(2, 4);
      den.pause = 0;
    }
    denDoor(den, eel.position);
    den.stage = "return";
  }
  if (den.stage === "return") {
    if (den.pause > 0) {
      den.pause -= dt;
      return;
    }
    if (swimTo(eel, den.door, dt)) den.stage = "enter";
    return;
  }
  if (swimTo(eel, den.goal, dt)) {
    eel.sheltered = true;
    den.stage = "rest";
  }
}

// A hunt replaces normal cruising. Turn first, then lunge toward a live
// target. An unsuccessful chase times out rather than teleporting the prey.
export function hunt(h, school, dt, shark = false) {
  const octopus = h.i === OCTOPUS;
  const tuna = h.i === YELLOWFIN;
  const barracuda = h.i === BARRACUDA;
  const range = tuna ? balance.yellowfin.range : shark ? 10 : 7;
  if (tuna && h.hunger === undefined)
    h.hunger = random(...balance.yellowfin.firstHunt);
  if (h.hunger === undefined)
    h.hunger = shark ? random(1.5, 4) : octopus ? random(10, 14) : random(4, 8);
  h.hunger -= dt;
  if (h.hunger > 0) return false;
  if (!h.prey) {
    h.prey = nearestPrey(h, school, range, shark);
    if (!h.prey) {
      h.hunger = 1;
      return false;
    }
    h.pursuit = shark || tuna ? 4 : 6;
  }
  const prey = h.prey;
  const delta = prey.position.clone().sub(h.position);
  h.pursuit -= dt;
  if (
    !suitable(h, prey, shark) ||
    h.pursuit <= 0 ||
    delta.length() > range + 2
  ) {
    h.prey = null;
    h.hunger = tuna ? random(5, 10) : random(2, 4);
    return false;
  }
  const yaw = Math.atan2(delta.z, -delta.x);
  const error = yaw - h.heading;
  const turn = (shark ? 3.4 : 4.3) * dt;
  h.heading += clamp(Math.atan2(Math.sin(error), Math.cos(error)), -turn, turn);
  const alignment = Math.max(0, Math.cos(yaw - h.heading));
  const pitch = Math.atan2(delta.y, Math.hypot(delta.x, delta.z));
  h.incline = octopus ? 0 : clamp(pitch, -0.85, 0.85);
  const forward = new Vector3(
    -Math.cos(h.heading) * Math.cos(h.incline),
    Math.sin(h.incline),
    Math.sin(h.heading) * Math.cos(h.incline),
  );
  const reach = shark ? h.size * 0.43 : h.size * (octopus ? 0.22 : 0.44);
  const speed = tuna
    ? balance.yellowfin.burst
    : shark
      ? 6.6
      : octopus
        ? 1.42
        : barracuda
          ? 6.4
          : 3.5;
  h.speed = damp(h.speed, speed * alignment, 6, dt);
  h.position.addScaledVector(
    forward,
    Math.min(Math.max(0, delta.length() - reach), h.speed * dt),
  );
  if (shark) {
    h.pitch = h.incline;
    limitShark(h);
  } else
    h.position.y = Math.max(SAND_Y + (octopus ? 0.26 : 0.19), h.position.y);
  if (tuna || barracuda) h.position.y = Math.min(h.position.y, -0.35);
  const mouth = h.position.clone().addScaledVector(forward, reach);
  if (
    alignment > 0.85 &&
    mouth.distanceTo(prey.position) < (shark ? 0.55 : 0.34)
  ) {
    prey.meal = {
      mouth,
      elapsed: 0,
      by: tuna
        ? "Yellowfin Tuna"
        : shark
          ? h.sixgill
            ? SIXGILL
            : nameOf(SHARK)
          : octopus
            ? "Octopus"
            : barracuda
              ? "Great Barracuda"
              : "Moray eel",
    };
    h.prey = null;
    h.hunger = tuna
      ? random(...balance.yellowfin.betweenMeals)
      : shark
        ? random(14, 22)
        : random(22, 36);
    h.speed = 0.12;
    h.decision = 0;
  }
  return true;
}

// A missing animal keeps its slot and journal identity, never its old
// position on screen. The caller replenishes it after the recovery period.
export function digest(f, dt) {
  if (!f.meal) return false;
  f.meal.elapsed += dt;
  if (f.meal.elapsed >= 24) {
    f.meal = null;
    return true;
  }
  return false;
}
