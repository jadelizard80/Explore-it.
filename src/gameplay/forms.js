import { BOX, MANOWAR, MANTIS, balance } from "../config/balance.js";
import { abyss } from "../data/abyss.js";
import { isBottomInvertebrate } from "../data/bivalves.js";
import {
  DOLPHIN,
  FIRST_ABYSS,
  HUMPBACK,
  isBird,
  isCrab,
  isPondAnimal,
  SAILFISH,
  shellfish,
} from "../data/catalog.js";
import {
  BARRACUDA,
  BITE,
  isPredator,
  VIPERFISH,
} from "../animals/predators.js";
import {
  EEL,
  hazards,
  LIONFISH,
  MORAY,
  OCTOPUS,
  PUFFER,
  RAY,
  STONEFISH,
} from "./hazards.js";

// The player can turn into an animal. Sharks have no journal ID, so their "i"
// is undefined here, as in wallet.js.
const { forms } = balance;
const clamp = (x, least, most) => Math.min(most, Math.max(least, x));

// Anything that swims or walks under water. Birds, pond animals and animals
// fixed to the reef floor stay as they are.
export const canBecome = (f) =>
  f.i === undefined ||
  (!f.shore &&
    !isBird(f.i) &&
    !isPondAnimal(f.i) &&
    !isBottomInvertebrate(f.i));

const bites = {
  [BARRACUDA]: BITE[BARRACUDA],
  [VIPERFISH]: BITE[VIPERFISH],
  [MORAY]: forms.morayBite,
  [SAILFISH]: forms.sailfishStrike,
};
const stings = {
  [PUFFER]: "Spines",
  [LIONFISH]: "Venom",
  [STONEFISH]: "Venom",
  [EEL]: "Shock",
  [RAY]: "Sting",
  [BOX]: "Sting",
  [MANOWAR]: "Sting",
};
// What the F key does.
export function abilityOf({ i }) {
  if (i === MANTIS) return { kind: "punch", name: "Punch", damage: balance.mantis.damage };
  if (i === undefined)
    return { kind: "bite", name: "Bite", damage: BITE.shark };
  if (bites[i])
    return {
      kind: "bite",
      name: i === SAILFISH ? "Strike" : "Bite",
      damage: bites[i],
    };
  if (stings[i])
    return { kind: "sting", name: stings[i], damage: hazards[i].damage };
  if (i === OCTOPUS) return { kind: "ink", name: "Ink" };
  if (i === DOLPHIN) return { kind: "sonar", name: "Echolocate" };
  if (i === HUMPBACK) return { kind: "sonar", name: "Sing" };
  if (isCrab(i) || shellfish(i)) return { kind: "hide", name: "Hide" };
  if (abyss[i - FIRST_ABYSS]) return { kind: "flash", name: "Flash" };
  return { kind: "dart", name: "Dart" };
}
// Swimming speeds in m/s, from the way the animal itself moves.
export function speedsOf(f) {
  if (f.i === undefined) return forms.sharkSpeed;
  const { least, most } = forms;
  return {
    swim: clamp(2 + 1.1 * f.cruise, ...least),
    sprint: clamp(4 + 6 * f.power + (f.fastEscape ? 2 : 0), ...most),
  };
}
// Predators never attack these.
export const isFeared = ({ i }) =>
  i === undefined || isPredator(i) || i === DOLPHIN || i === HUMPBACK;
