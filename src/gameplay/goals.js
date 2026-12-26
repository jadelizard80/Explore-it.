import { depthNow, risesAtNight } from "../animals/nightRise.js";
import { isJelly } from "../animals/jellies.js";
import { HORSESHOE_CRAB, isPistolShrimp, MANTIS, balance } from "../config/balance.js";
import {
  CRAB,
  isCrab,
  FROG,
  TADPOLE,
  isAshore,
  isBird,
  deepOf,
  shellfish,
  species,
  zones,
} from "../data/catalog.js";
import { OCTOPUS } from "./hazards.js";
import {
  BARNACLE,
  isBivalve,
  isBottomInvertebrate,
} from "../data/bivalves.js";
import { isSnail } from "../animals/snails.js";
import { SHARK, sharks } from "../data/sharks.js";

// Use journal IDs, so every fish species has one chance regardless of school size.
export const goalFish = species
  .map((_, id) => id)
  .filter(
    (id) =>
      !isCrab(id) &&
      !shellfish(id) &&
      !isJelly(id) &&
      id !== MANTIS &&
      !isPistolShrimp(id) &&
      id !== OCTOPUS &&
      !isBottomInvertebrate(id) &&
      id !== HORSESHOE_CRAB &&
      id !== FROG &&
      id !== TADPOLE &&
      (deepOf(id)?.kind ?? "fish") === "fish" &&
      (!isBird(id) || balance.islands.birdGoals),
  );
// Barnacles are crustaceans, but horseshoe crabs are not.
export const isCrustacean = (id) =>
  isCrab(id) ||
  shellfish(id) ||
  isPistolShrimp(id) ||
  id === MANTIS ||
  id === BARNACLE ||
  deepOf(id)?.kind === "crustacean";
export const isMollusk = (id) =>
  isBivalve(id) || isSnail(id) || id === OCTOPUS || deepOf(id)?.kind === "mollusk";
// Net goals can also ask for these.
export const goalInvertebrates = species
  .map((_, id) => id)
  .filter((id) => isCrustacean(id) || isMollusk(id));
// Sharks can only be goals for a diver with a gun.
export { SHARK };
export const goalSharks = Object.keys(sharks);

// A net goal must be caught, so offer only what the net holds. A gun goal must
// be shot, which works on every fish and both sharks once the diver has a gun.
export function goalChoices(wallet, method) {
  if (method === "net")
    return [...goalFish, ...goalInvertebrates].filter((id) => wallet.canNet(id));
  return wallet.owned.length ? [...goalFish, ...goalSharks] : [];
}

export function pickGoal(previous, from = goalFish) {
  const choices = from.filter((id) => id !== previous);
  return choices[Math.floor(Math.random() * choices.length)];
}

export function goalInfo(id, night = false) {
  if (sharks[id]) {
    const { entry, image, where } = sharks[id];
    return { name: entry[0], image, where };
  }
  return {
    name: species[id][0],
    image: id === CRAB ? "crab" : String(id),
    where: isAshore(id)
      ? isBird(id)
        ? "Islands"
        : "Island ponds"
      : (night && risesAtNight(id) ? "Tonight" : zones[id]) +
        " · " +
        Math.round(depthNow(id, night)) +
        " m",
  };
}
