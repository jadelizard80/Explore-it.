import { BOX, MANOWAR } from "../config/balance.js";
import { MathUtils } from "three";
import { SAND_Y, MOUTH, caveDistance } from "../world/caves.js";

// Stable journal IDs. Puffer and lionfish already have entries in fishGuide.
export const PUFFER = 36,
  LIONFISH = 42,
  STONEFISH = 66,
  EEL = 67,
  RAY = 68,
  MORAY = 69,
  OCTOPUS = 70;
export const hazards = {
  [BOX]: { damage: 40, radius: 0.5, trailing: 1.9, perSecond: 2, duration: 30 },
  [MANOWAR]: { damage: 60, radius: 0.45, trailing: 6.8, perSecond: 10, duration: Infinity },
  [PUFFER]: { damage: 7, radius: 0.93 },
  [LIONFISH]: { damage: 20, radius: 1.08 },
  [STONEFISH]: { damage: 60, radius: 0.99, perSecond: 4, duration: 5 },
  [EEL]: { damage: 30, radius: 2.1 },
  [RAY]: { damage: 10, radius: 1.22 },
};

export const sandHeight = SAND_Y + 0.16;
export const newFish = [
  {
    entry: [
      "Reef Stonefish",
      "Synanceia verrucosa",
      "Rare",
      "Look for a camouflaged outline on the sand. It stays still and never pursues you. Aim from a safe distance.",
      34,
      1620,
    ],
    zone: "Reef",
    spawn: [-2.1, sandHeight, -6.1, 1.05],
    movement: [0.01, 1, 0.1, 0.1],
    shape: [0.45, 0.4, 0.165, 0.79],
    aspect: 0.397,
  },
  {
    entry: [
      "Electric Eel",
      "Electrophorus electricus",
      "Rare",
      "A visitor to the fictional reserve. Stay outside its short electric discharge and aim along the body.",
      165,
      16400,
    ],
    zone: "Trench",
    spawn: [2, -30, -14, 2.6],
    movement: [0.46, 1.8, 2.9, 1.1],
    shape: [0.5, 0.39, 0.052, 1],
    aspect: 0.139,
  },
  {
    entry: [
      "Bluespotted Stingray",
      "Taeniura lymma",
      "Rare",
      "Look for blue spots gliding over shallow sand. Aim for the broad disc and avoid the trailing tail.",
      72,
      3400,
    ],
    zone: "Reef",
    spawn: [4.3, -7.2, -7, 1.95],
    movement: [0.38, 1.6, 2.6, 1],
    shape: [0.48, 0.36, 0.11, 0.56],
    aspect: 0.225,
  },
  {
    entry: [
      "Spotted Moray Eel",
      "Gymnothorax moringa",
      "Rare",
      "Watch the gap beneath a rock ledge. The moray darts out after crabs and lobsters, then slips back under the same rock.",
      105,
      4200,
    ],
    zone: "Reef",
    spawn: [-4.3, -7.37, -5.1, 2.05],
    movement: [0.34, 2.45, 1.35, 1],
    shape: [0.5, 0.4, 0.07, 1],
    aspect: 0.179,
  },
  {
    entry: [
      "Day Octopus",
      "Octopus cyanea",
      "Precious",
      "Look for eight arms gliding across the sand. It stalks crabs and lobsters and gathers them beneath its arms.",
      65,
      2700,
    ],
    zone: "Reef",
    spawn: [3.8, -7.74, -5.9, 1.48],
    movement: [0.21, 2.5, 0.92, 0.7],
    shape: [0.58, 0.39, 0.14, 0.99],
    aspect: 0.344,
  },
];

// Contact only hurts once until the diver clears the animal.
export function contactDamage(f, player) {
  const hazard = hazards[f.i];
  // The trailing tentacles can sting even when the bell is overhead.
  const p = f.position;
  const y = MathUtils.clamp(player.y, p.y - (hazard.trailing || 0) * (f.size ?? 1), p.y);
  const d = Math.hypot(p.x - player.x, y - player.y, p.z - player.z);
  if (d > hazard.radius + 0.45) f.touching = false;
  if (f.touching || d > hazard.radius) return 0;
  f.touching = true;
  return hazard.damage;
}

// Recycle only beyond sonar range and never position a stonefish over a hole.
export function restOnSand(f, player, yaw, relocate = false) {
  if (
    !relocate &&
    Math.hypot(f.position.x - player.x, f.position.z - player.z) <= 23
  )
    return;
  const side = MathUtils.randFloat(-5, 5);
  for (let ahead = 16; ahead >= 6; ahead -= 2) {
    const x = player.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side;
    const z = player.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side;
    if (caveDistance(x, z) < MOUTH + 1) continue;
    f.position.set(x, sandHeight, z);
    f.home.copy(f.position);
    f.touching = false;
    return;
  }
}

// Debuffs run on whole seconds of active play, independent of the render rate.
export function stingEffect(id, { duration, perSecond } = hazards[id]) {
  return { id, duration, perSecond, elapsed: 0, ticks: 0 };
}
// Damage still to come, so a weaker sting never cuts a stronger one short.
export function stingLeft(effect) {
  if (!effect) return 0;
  return (effect.duration - effect.ticks) * effect.perSecond;
}
export function tickSting(effect, elapsed) {
  const { duration, perSecond } = effect;
  effect.elapsed += elapsed;
  const ticks = Math.min(duration, Math.floor(effect.elapsed + 1e-9));
  const damage = (ticks - effect.ticks) * perSecond;
  effect.ticks = ticks;
  return damage;
}
