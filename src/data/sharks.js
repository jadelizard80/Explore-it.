import { MUD_DEPTH } from "../world/deepTrench.js";
import { SHARK_LIMIT, SIXGILL } from "../animals/sharkDepth.js";
import { CRAB, depths, isCatchable, species, zones } from "./catalog.js";

// The two sharks patrol on their own, apart from the numbered species. The
// journal, goals and messages know them by these names instead of a number.
export const SHARK = "shark";
export const sharks = {
  [SHARK]: {
    entry: [
      "Blacktip Reef Shark",
      "Carcharhinus melanopterus",
      "Rare",
      "Warm, shallow reefs and lagoons of the Indo-Pacific, often with its black-tipped back fin above the water. In Aqua it patrols down to 50 m.",
      140,
      14000,
    ],
    image: "9",
    zone: "Reef",
    depth: depths.Reef,
    where: "0–" + SHARK_LIMIT + " m",
  },
  [SIXGILL]: {
    entry: [
      SIXGILL,
      "Hexanchus griseus",
      "Legendary",
      "Dark, deep water around the world. It rests far down by day and swims up to feed at night. Most sharks have five gill slits, but this one has six. In Aqua it patrols below 50 m.",
      420,
      450000,
    ],
    image: "sixgill",
    zone: "Abyss",
    depth: 58,
    where: SHARK_LIMIT + "–" + MUD_DEPTH + " m",
  },
};
export const isShark = (id) => Object.hasOwn(sharks, id);
export const nameOf = (id) => (sharks[id]?.entry ?? species[id])[0];

// What the journal shows about an animal. No net holds a shark.
export const journalIds = [...Object.keys(sharks), ...species.keys()];
export function journalEntry(id) {
  const shark = sharks[id];
  const [name, latin, rarity, habitat, length, weight] = shark?.entry ?? species[id];
  return {
    name, latin, rarity, habitat, length, weight,
    zone: shark?.zone ?? zones[id],
    image: shark?.image ?? (Number(id) === CRAB ? "crab" : String(id)),
    catchable: !shark && isCatchable(id),
  };
}
