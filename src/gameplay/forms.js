import { MathUtils } from "three";
import { barracudaFood } from "./hunting.js";
import { BOX, MANOWAR, MANTIS, balance } from "../config/balance.js";
import { abyss } from "../data/abyss.js";
import { isBottomInvertebrate } from "../data/bivalves.js";
import { wayOf } from "./formMoves.js";
import {
  DOLPHIN,
  FIRST_ABYSS,
  FROG,
  HUMPBACK,
  WHALE_SHARK,
  deepOf,
  isBird,
  isCrab,
  SAILFISH,
  shellfish,
} from "../data/catalog.js";
import {
  BARRACUDA,
  BITE,
  isPredator,
  NOTICE,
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
  if (i === WHALE_SHARK) return { kind: "dart", name: "Surge" };
  const deep = deepOf(i);
  if (deep?.kind === "mollusk") return { kind: "ink", name: "Ink" };
  if (deep?.ground && deep.kind !== "fish") return { kind: "hide", name: "Hide" };
  if (deep?.light) return { kind: "flash", name: "Flash" };
  if (isBird(i)) return { kind: "dart", name: "Swoop" };
  if (i === FROG) return { kind: "dart", name: "Leap" };
  if (isCrab(i) || shellfish(i) || isBottomInvertebrate(i))
    return { kind: "hide", name: "Hide" };
  if (abyss[i - FIRST_ABYSS]) return { kind: "flash", name: "Flash" };
  return { kind: "dart", name: "Dart" };
}
// Swimming speeds in m/s, from the way the animal itself moves.
export function speedsOf(f) {
  if (f.i === undefined) return forms.sharkSpeed;
  const slow = forms.slow[wayOf(f)];
  if (slow) return slow;
  const { least, most } = forms;
  return {
    swim: clamp(2 + 1.1 * f.cruise, ...least),
    sprint: clamp(4 + 6 * f.power + (f.fastEscape ? 2 : 0), ...most),
  };
}
// A great barracuda leaves animals alone, but may go after a fish that it could
// eat. It decides once when they meet, or when the player turns into the fish in
// the middle of a chase. "form" keeps the decision.
export function sparesForm(form, f, distance, dt, roll = Math.random) {
  if (!barracudaFood(form.fish)) return true;
  form.spared = Math.max(0, (form.spared || 0) - dt);
  if (form.spared) return true;
  if (f.calm || f.cooldown) form.wanted = false; // The last chase is over.
  else if (!form.wanted && (f.alert || distance <= NOTICE)) {
    form.wanted = roll() < balance.hunters.eatsYou;
    if (!form.wanted) {
      form.spared = MathUtils.randFloat(...balance.hunters.calm);
      return true;
    }
  }
  return false;
}
// Predators never attack these.
export const isFeared = ({ i }) =>
  i === undefined || isPredator(i) || i === DOLPHIN || i === HUMPBACK || i === WHALE_SHARK;
