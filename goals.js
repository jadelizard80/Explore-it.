import { CRAB, shellfish, species } from "./catalog.js";
import { OCTOPUS } from "./hazards.js";
import { isBottomInvertebrate } from "./bivalves.js";

// Use journal IDs, so every fish species has one chance regardless of school size.
export const goalFish = species
  .map((_, id) => id)
  .filter(
    (id) =>
      id !== CRAB &&
      !shellfish(id) &&
      id !== OCTOPUS &&
      !isBottomInvertebrate(id),
  );

export function pickGoal(previous) {
  const choices = goalFish.filter((id) => id !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}
