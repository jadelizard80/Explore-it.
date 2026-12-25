import { SAND_Y } from "../world/caves.js";

// Append after the octopus to preserve existing journal saves.
export const FIRST_STAR = 71;
export const stars = [
  {
    entry: [
      "Common Starfish",
      "Asterias rubens",
      "Common",
      "On sandy and rocky seabeds in the North Atlantic. Hundreds of tiny tube feet carry it so slowly that it seems to stand still.",
      25,
      185,
    ],
    spawn: [-0.68, SAND_Y + 0.01, -2.56, 0.82],
    movement: [0.0005, 0.12, 0.35, 1],
  },
  {
    entry: [
      "Common Brittle Star",
      "Ophiothrix fragilis",
      "Common",
      "Among shells and gravel in the northeast Atlantic. It lifts its spiny arms into the current to catch drifting food.",
      18,
      11,
    ],
    spawn: [0.52, SAND_Y + 0.01, -3.37, 0.72],
    movement: [0.048, 0.6, 0.48, 1],
  },
  {
    entry: [
      "Black Brittle Star",
      "Ophiocomina nigra",
      "Common",
      "On gravel and rocks in the northeast Atlantic. Watch how it rows across the seabed with its dark, flexible arms.",
      21,
      16,
    ],
    spawn: [0.36, SAND_Y + 0.01, -1.55, 0.76],
    movement: [0.085, 0.75, 0.45, 1],
  },
];
export function isStar(id) {
  return id >= FIRST_STAR && id < FIRST_STAR + stars.length;
}

// Trace small loops on clear sand. Keep the disc facing the same way as
// different arms take the lead, without following the diver or swimming up.
export function creep(f, dt) {
  const previous = f.trail ?? 0;
  // Compensate for the changing slope of the figure eight.
  const tangent = Math.hypot(Math.cos(previous), 0.9 * Math.cos(2 * previous));
  const angle = previous + (dt * f.cruise) / (f.range * tangent);
  f.trail = angle;
  f.position.x = f.home.x + f.range * Math.sin(angle);
  f.position.z = f.home.z + f.range * 0.45 * Math.sin(2 * angle);
  f.position.y = f.home.y;
}
