import { inSharkRange, limitShark, SIXGILL } from "./sharkDepth.js";
import { isBottomInvertebrate } from "./bivalves.js";
import { MathUtils, Vector3 } from "three";
import { CRAB, LOBSTER, SHRIMP } from "./catalog.js";
import { hazards, MORAY, OCTOPUS } from "./hazards.js";
import { isPredator } from "./predators.js";
import { SAND_Y } from "./caves.js";

const { randFloat: random, clamp, damp } = MathUtils;
export const swallowTime = 0.42;

function suitable(h, f, shark) {
  if (shark && !inSharkRange(h, f.position.y)) return false;
  if (!f.available || f.sheltered || f.buried || f.meal || f.arrival < 0.9)
    return false;
  if (h.i === MORAY || h.i === OCTOPUS) return f.i === CRAB || f.i === LOBSTER;
  // Leave school leaders swimming so their followers keep their formation.
  return (
    !isBottomInvertebrate(f.i) &&
    f.size <= 1.6 &&
    f.i !== CRAB &&
    f.i !== LOBSTER &&
    f.i !== SHRIMP &&
    f.i !== MORAY &&
    f.i !== OCTOPUS &&
    !hazards[f.i] &&
    !isPredator(f.i) &&
    (f.i !== 8 || f.leader !== undefined)
  );
}

// A hunt replaces normal cruising. Turn first, then lunge toward a live
// target. An unsuccessful chase times out rather than teleporting the prey.
export function hunt(h, school, dt, shark = false) {
  const octopus = h.i === OCTOPUS;
  const range = shark ? 10 : 7;
  if (h.hunger === undefined)
    h.hunger = shark ? random(1.5, 4) : octopus ? random(10, 14) : random(4, 8);
  h.hunger -= dt;
  if (h.hunger > 0) return false;
  if (!h.prey) {
    let best = range;
    for (const f of school) {
      if (!suitable(h, f, shark)) continue;
      const d = h.position.distanceTo(f.position);
      if (d < best) {
        best = d;
        h.prey = f;
      }
    }
    if (!h.prey) {
      h.hunger = 1;
      return false;
    }
    h.pursuit = shark ? 4 : 6;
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
    h.hunger = random(2, 4);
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
  const speed = shark ? 6.6 : octopus ? 1.42 : 3.5;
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
  const mouth = h.position.clone().addScaledVector(forward, reach);
  if (
    alignment > 0.85 &&
    mouth.distanceTo(prey.position) < (shark ? 0.55 : 0.34)
  ) {
    prey.meal = {
      mouth,
      elapsed: 0,
      by: shark
        ? h.sixgill
          ? SIXGILL
          : "Shark"
        : octopus
          ? "Octopus"
          : "Moray eel",
    };
    h.prey = null;
    h.hunger = shark ? random(14, 22) : random(22, 36);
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
