import { jellies } from "./jellies.js";
import { suckers } from "./suckers.js";
import { snails } from "./snails.js";
import { SHARK_LIMIT } from "./sharkDepth.js";
import { barnacles, bivalves } from "../data/bivalves.js";
import { stars } from "./stars.js";
import { balance } from "../config/balance.js";
import { SAND_Y, CEILING_Y } from "../world/caves.js";
import { MAX_DEPTH, MUD_DEPTH } from "../world/deepTrench.js";
import { newFish, RAY, OCTOPUS, STONEFISH } from "../gameplay/hazards.js";
import { abyss } from "../data/abyss.js";
import { deepLife } from "../data/deepLife.js";
import { additions, styles } from "../data/fishGuide.js";
import { LINE_METRES } from "../gameplay/line.js";
import { LOBSTER } from "../data/catalog.js";
import { birds } from "./birds.js";
import { pondSpecies } from "./pondLife.js";
import { blobfish } from "./blobfish.js";
import { flyingFish } from "../data/flyingFish.js";
import { Vector3 as V, MathUtils } from "three";
const { clamp, damp } = MathUtils;
// Cruising speed, turn speed, home range, burst strength.
const traits = [
  [0.17, 3.1, 0.7, 0.74],
  [0.49, 1.8, 2.4, 1.12],
  [0.34, 2.4, 1.45, 0.94],
  [0.09, 2.2, 0.48, 0.7],
  [0.57, 2.15, 2.8, 1.28],
  [0.34, 2.6, 1.35, 1.04],
  [0.61, 3.3, 2.1, 0.98],
  [0.59, 0.95, 3.7, 1.5],
  [0.84, 2.05, 3.45, 0.65],
  [0.21, 2, 0.62, 0.64],
];
const random = MathUtils.randFloat;
for (const [, , , length, , , style, rarity] of additions) {
  const [speed, turn, range, power] = styles[style];
  const difficulty =
    rarity === "Legendary" ? 1.2 : rarity === "Precious" ? 1.08 : 1;
  traits.push([
    speed,
    turn,
    range,
    Math.min(1.5, power * difficulty + length * 0.0007),
    style === "chase",
  ]);
}
traits.push([0.16, 1.2, 0.9, 0.8], [0.32, 3, 0.6, 0.65]);
traits.push(...abyss.map((f) => f.movement));
traits.push(
  ...newFish.map((f) => f.movement),
  ...stars.map((f) => f.movement),
  ...bivalves.map((f) => f.movement),
  ...barnacles.map((f) => f.movement),
  // The American lobster moves exactly like the spiny lobster.
  traits[LOBSTER],
  ...birds.map((f) => [f.speed, 2.4, 1, 1]),
  ...pondSpecies.map(() => [0.4, 3, 1, 0.6]),
  blobfish.movement,
  flyingFish.movement,
  [0.45, 3, 1, 0.7], // Blue crab
  [0.12, 3, 1, 0.5], // Horseshoe crab
  [0.22, 3, 0.6, 0.8], // Common prawn
  [2.2, 3.6, 8, 1.4, true], // Sailfish
  ...snails.map((s) => s.movement),
  [0.15, 3, 0.45, 0.6], // Emerald crab
  [balance.dolphins.speed, balance.dolphins.turn, 8, 1.4], // Dolphin
  [balance.whales.speed, balance.whales.turn, 10, 1.2], // Humpback whale
  [0, 0, 0, 0], // Purple sea urchin
  [0.16, 3, 0.4, 0.8], // Pistol shrimp
  [0.36, 4, 0.55, 1], // Shrimp goby
  [0.38, 5, 1, 1.3], // Peacock mantis shrimp
  [0.18, 3, 0.45, 0.85], // Tiger pistol shrimp
  [0.34, 4, 0.5, 1], // Yellow watchman goby
  ...jellies.map(() => [0.15, 1, 1.2, 0.45]),
  ...suckers.map((s) => s.movement),
  [balance.whaleSharks.speed, balance.whaleSharks.turn, 10, 0.9], // Whale shark
  ...deepLife.map((f) => f.movement),
);
export function createSwimmer([x, y, z, size], i) {
  const [cruise, turn, range, power, fastEscape = false] = traits[i];
  const home = new V(x, y, z);
  return {
    i,
    fastEscape,
    size,
    cruise,
    turn,
    range,
    power,
    home,
    position: home.clone(),
    goal: home.clone(),
    heading: i % 2 ? Math.PI : 0,
    incline: 0,
    speed: cruise,
    panic: 0,
    wary: 0,
    arrival: 1,
    decision: 0,
  };
}
function depthRange(f) {
  return (f.usualY ?? f.home.y) < -40 ? 20 : 2;
}

// A fish keeps its species depth as a reference even when it settles elsewhere.
// Roll once on departure. Finish both legs before scheduling another trip.
export function changeDepth(f, dt, roll = Math.random, sample = Math.random) {
  if (f.depthDelay === Infinity) return;
  const usual = (f.usualY ??= f.home.y);
  if (f.returnDepth || f.swimmingHome) {
    if (Math.abs(f.position.y - f.home.y) > 0.12) return;
    if (f.swimmingHome) {
      f.swimmingHome = false;
      f.depthDelay = random(20, 55);
      return;
    }
    f.returnDepth = false;
    f.swimmingHome = true;
    f.home.y = usual;
    if (f.goal) f.goal.y = usual;
    return;
  }
  f.depthDelay = (f.depthDelay ?? random(15, 50)) - dt;
  if (f.depthDelay > 0) return;
  const shallow = usual >= SAND_Y;
  // Fish of the deep trenches never leave them.
  const trench = usual < -MUD_DEPTH;
  let floor = shallow ? SAND_Y + 0.35 : -(trench ? MAX_DEPTH : MUD_DEPTH) + 0.35;
  let ceiling = shallow ? -0.7 : trench ? -MUD_DEPTH - 2 : CEILING_Y - 0.35;
  if (f.sixgill) {
    ceiling = -SHARK_LIMIT - 1;
    floor = -MUD_DEPTH + 1;
  } else if (f.sixgill === false && !shallow) floor = -SHARK_LIMIT + 1;
  const up = ceiling - usual,
    down = usual - floor;
  if (up < 1 && down < 1) return;
  const rise = down < 1 || (up >= 1 && sample() < 0.5);
  const amount = 1 + sample() * (Math.min(depthRange(f), rise ? up : down) - 1);
  f.home.y = usual + (rise ? amount : -amount);
  f.returnDepth = roll() < 0.99;
  f.depthDelay = f.returnDepth ? 0 : Infinity;
}

function outwardGoal(f, source, angle, range) {
  const p = f.position;
  const bearing = Math.atan2(p.z - source.z, source.x - p.x) + angle;
  // A diver directly above or below still leaves a horizontal escape route.
  const height = f.home.y + random(-0.25, 0.25);
  f.goal.set(
    p.x - range * Math.cos(bearing),
    (height - p.y) * (p.y - source.y) < 0 ? p.y : height,
    p.z + range * Math.sin(bearing),
  );
}
export function flee(f, source, fromDiver = true) {
  f.returnTrip = null;
  f.panic = f.fastEscape ? 1.35 : random(0.75, 1.05);
  f.wary = fromDiver ? random(4, 6) : 0;
  const side = Math.random() < 0.5 ? -1 : 1;
  outwardGoal(
    f,
    source,
    side * (f.fastEscape ? 0.78 : random(0.22, 0.65)),
    f.fastEscape ? 14 : 6,
  );
  f.decision = 0;
}

function wanderAway(f, player) {
  // Pick a new course on the outward half of the circle, not around the
  // original home point. Change course again before reaching the goal.
  outwardGoal(f, player, random(-1.44, 1.44), Math.max(1.3, f.range));
  f.decision = random(0.8, 1.8);
}

// Check both ends of the swim step against the same camera. Looking away
// or panning back and forth must not give the fish extra return rolls.
export function observePass(f, before, view, roll = Math.random) {
  if (!view || f.arrival < 1) return;
  const margin = f.size * 0.5;
  let start = Infinity,
    end = Infinity;
  for (const plane of view.planes) {
    start = Math.min(start, plane.distanceToPoint(before));
    end = Math.min(end, plane.distanceToPoint(f.position));
  }
  if (
    end > 0 &&
    (!f.passPoint ||
      !view.containsPoint(f.passPoint) ||
      f.passPoint.distanceTo(f.position) > 6)
  ) {
    f.passPoint = f.position.clone();
  }
  if (start >= -margin && end < -margin && f.passPoint) {
    if (roll() < 0.3) {
      f.returnTrip = { point: f.passPoint, delay: random(1.5, 3) };
    } else {
      // Give a departing fish a clear run beyond the edge of the screen.
      f.returnTrip = null;
      if (!f.panic && !f.wary) setCourse(f, f.heading, random(5, 8));
    }
    f.passPoint = null;
  }
}

function setCourse(f, heading, seconds) {
  const distance = Math.max(3, (0.42 + f.cruise) * seconds);
  f.goal.set(
    f.position.x - distance * Math.cos(heading),
    f.home.y + random(-0.32, 0.32),
    f.position.z + distance * Math.sin(heading),
  );
  f.decision = seconds;
  f.pace = random(0.86, 1.16);
}

function cruise(f, dt) {
  const p = f.position;
  const trip = f.returnTrip;
  if (trip) {
    trip.delay -= dt;
    if (trip.delay <= 0) {
      if (p.distanceTo(trip.point) > 0.55) {
        f.goal.copy(trip.point);
        f.decision = 0;
        return;
      }
      f.returnTrip = null;
    }
  }
  if (f.decision > 0 && p.distanceTo(f.goal) > 0.55) return;
  // Continue from the current bearing. Only bend back toward the wider
  // reef once the fish has travelled well beyond its starting patch.
  const dx = f.home.x - p.x,
    dz = f.home.z - p.z;
  const bearing =
    Math.hypot(dx, dz) > 18 + f.range
      ? Math.atan2(dz, -dx) + random(-0.88, 0.88)
      : f.heading + random(-0.72, 0.72);
  setCourse(f, bearing, random(3.5, 7));
}
export function leftBehind(f, player, yaw, speed) {
  const p = f.position;
  // Replenish distant waters outside the diver's view as they travel.
  const along =
    (p.x - player.x) * Math.sin(yaw) - (p.z - player.z) * Math.cos(yaw);
  const passed = speed > 0.5 && along < -3.5 - (f.i % 7) * 1.25;
  return passed || Math.hypot(p.x - player.x, p.z - player.z) > LINE_METRES + 3;
}
function glideRay(f, dt) {
  const p = f.position;
  f.glideTime = (f.glideTime ?? 0) + dt;
  const time = f.glideTime;
  const error = Math.atan2(f.goal.z - p.z, p.x - f.goal.x) - f.heading;
  const arc = clamp(Math.atan2(Math.sin(error), Math.cos(error)), -0.56, 0.56);
  f.yawRate = damp(
    f.yawRate ?? 0,
    clamp(arc + 0.09 * Math.sin(time * 0.65), -0.56, 0.56),
    2,
    dt,
  );
  f.heading += f.yawRate * dt;
  f.speed = damp(
    f.speed,
    (f.cruise + 0.24) * (1 + 0.19 * Math.sin(time * 0.87)),
    1.7,
    dt,
  );
  const height =
    Math.max(SAND_Y + 0.63, f.home.y - 0.13) + 0.105 * Math.sin(time * 0.54);
  f.incline = damp(f.incline, clamp((height - p.y) * 1.7, -0.17, 0.17), 3, dt);
  p.x -= dt * f.speed * Math.cos(f.heading);
  p.z += dt * f.speed * Math.sin(f.heading);
  p.y += dt * f.speed * Math.sin(f.incline);
}

const beforeStep = new V();
export function moveFish(f, dt, player, yaw, speed, park, view) {
  const p = f.position;
  // Passing a fish does not remove it. Replenish only after the diver
  // has left both the swimmer and its original territory far behind.
  if (
    speed > 0.5 &&
    f.leader === undefined &&
    Math.hypot(p.x - player.x, p.z - player.z) > 48 &&
    Math.hypot(f.home.x - player.x, f.home.z - player.z) > 40 &&
    !view?.containsPoint(p)
  ) {
    const ahead = random(23, 29),
      side = random(-9, 9);
    f.home.x = player.x + ahead * Math.sin(yaw) + side * Math.cos(yaw);
    f.home.z = player.z - ahead * Math.cos(yaw) + side * Math.sin(yaw);
    p.copy(f.home);
    f.arrival = 0;
    f.decision = f.panic = f.wary = 0;
    f.passPoint = f.returnTrip = null;
  }
  f.arrival = Math.min(1, f.arrival + dt * 1.9);
  f.panic = Math.max(0, f.panic - dt);
  beforeStep.copy(p);
  f.decision -= dt;
  const dist = p.distanceTo(player);
  if (
    !park &&
    !f.panic &&
    dist < (f.fastEscape ? 3.5 : 1.95) + 0.2 * f.size + 0.32 * speed
  )
    flee(f, player);
  if (f.wary && !f.panic) {
    // Do not head back while the diver is still close.
    f.wary = Math.max(dist > 6 ? 0 : 0.1, f.wary - dt);
    if (!f.wary) {
      f.home.x = p.x;
      f.home.z = p.z;
      f.decision = 0;
    }
  }
  const cruising =
    !f.panic &&
    !f.wary &&
    f.i !== RAY &&
    f.i !== OCTOPUS &&
    f.i !== STONEFISH &&
    f.leader === undefined;
  if (cruising) changeDepth(f, dt);
  const offset = f.wary ? p.clone().sub(player) : null;
  const retarget = !f.panic && (f.decision <= 0 || p.distanceTo(f.goal) < 0.17);
  if (offset && (retarget || f.goal.clone().sub(p).dot(offset) < 0)) {
    if (f.panic)
      outwardGoal(f, player, random(-0.55, 0.55), f.fastEscape ? 14 : 6);
    else wanderAway(f, player);
  } else if (!f.panic && !f.wary) cruise(f, dt);
  if (f.i === RAY) {
    glideRay(f, dt);
    observePass(f, beforeStep, view);
    return;
  }
  // A horizontal return to the camera should not reset a settled depth.
  if (
    cruising &&
    (f.depthDelay === Infinity || f.returnDepth || f.swimmingHome)
  ) {
    f.goal.y = f.home.y;
    if (f.returnTrip) f.returnTrip.point.y = f.home.y;
  }
  const delta = f.goal.clone().sub(p);
  const horizontal = Math.hypot(delta.x, delta.z);
  const error = Math.atan2(delta.z, -delta.x) - f.heading;
  const angle = Math.atan2(Math.sin(error), Math.cos(error));
  const turn = f.panic ? 14 : f.wary ? Math.max(3, f.turn) : f.turn;
  f.heading += clamp(angle, -turn * dt, turn * dt);
  f.incline = damp(
    f.incline,
    clamp(
      Math.atan2(delta.y, cruising ? Math.min(1.4, horizontal) : horizontal),
      -0.68,
      0.68,
    ),
    4,
    dt,
  );
  const distance = delta.length();
  const gait = f.panic
    ? f.fastEscape
      ? 9
      : 3.5 + 1.3 * f.power
    : f.wary
      ? f.cruise * clamp((distance / f.range) * 1.65, 0.12, 1.3)
      : (0.36 + f.cruise) * (f.pace ?? 1);
  f.speed = damp(
    f.speed,
    gait * clamp(Math.cos(angle), f.panic || f.wary ? 0.08 : 0.42, 1),
    f.panic ? 15 : f.wary ? 6 : 3,
    dt,
  );
  const direction = new V(
    -Math.cos(f.heading) * Math.cos(f.incline),
    Math.sin(f.incline),
    Math.sin(f.heading) * Math.cos(f.incline),
  );
  // Turn in place if the diver crosses our path before we finish turning.
  if (offset && direction.dot(offset) < 0) {
    direction.y = 0;
    if (direction.dot(offset) < 0) return;
  }
  p.addScaledVector(direction, dt * f.speed);
  observePass(f, beforeStep, view);
}
