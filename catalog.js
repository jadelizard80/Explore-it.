import { bivalves } from "./bivalves.js";
import { stars } from "./stars.js";
export const species = [
  [
    "Mandarinfish",
    "Synchiropus splendidus",
    "Precious",
    "Sheltered Pacific lagoons, where branching coral and rubble hide tiny crustaceans.",
    7.2,
    5,
  ],
  [
    "Imperial Gold Koi",
    "Cyprinus carpio",
    "Precious",
    "Freshwater ponds and slow waters. A guest of the atoll’s fictional mixed-water sanctuary.",
    58,
    3400,
  ],
  [
    "Queen Angelfish",
    "Holacanthus ciliaris",
    "Precious",
    "Warm western Atlantic reefs, where it grazes on sponges among sea fans and coral ledges.",
    39,
    1450,
  ],
  [
    "Psychedelic Frogfish",
    "Histiophryne psychedelica",
    "Rare",
    "Rocky crevices among coral rubble in the waters of eastern Indonesia.",
    8.6,
    24,
  ],
  [
    "Coral Trout",
    "Plectropomus leopardus",
    "Rare",
    "Indo-Pacific reef slopes and channels, often near ledges that conceal ambush predators.",
    64,
    3800,
  ],
  [
    "Ribbon Eel",
    "Rhinomuraena quaesita",
    "Rare",
    "Sandy burrows and narrow hideaways along Indo-Pacific reef slopes.",
    108,
    215,
  ],
  [
    "Regal Blue Tang",
    "Paracanthurus hepatus",
    "Rare",
    "Clear, current-swept Indo-Pacific reefs with branching corals for shelter.",
    27,
    420,
  ],
  [
    "Celestial Oarfish",
    "Regalecus glesne",
    "Legendary",
    "The dim open waters of the deep ocean. Follow the drop-off into the trench to encounter it.",
    512,
    54800,
  ],
  [
    "Pacific Sardine",
    "Sardinops sagax",
    "Schooling",
    "Coastal waters of the Pacific. Watch for quick flashes of silver as the school turns to evade predators.",
    22,
    115,
  ],
  [
    "Reef Crab",
    "Brachyura",
    "Reef resident",
    "Sandy channels between coral heads. Watch for sideways movement and aim just ahead of the shell.",
    14,
    310,
  ],
];
export const SARDINE = 8,
  CRAB = 9;

// Append only. Existing journal saves use these indices.
import { newFish, STONEFISH } from "./hazards.js";
import { abyss } from "./abyss.js";
import { additions } from "./fishGuide.js";
export const FIRST_NEW = species.length;
export const zones = species.map((_, i) =>
  i === 7 ? "Trench" : i === 8 ? "Open water" : "Reef",
);
export const depths = {
  Reef: 6.2,
  "Open water": 3.4,
  Slope: 15,
  Trench: 31,
  Abyss: 75,
};
for (const [name, latin, habitat, length, grams, zone, , rarity] of additions) {
  species.push([name, latin, rarity, habitat, length, grams]);
  zones.push(zone);
}
export function additionalSpawns() {
  return additions
    .map((entry, id) => {
      const angle = id * 2.39996;
      const radius = 6.5 + ((id * 7) % 11);
      const depth = depths[entry[5]];
      const size = 0.4 + Math.sqrt(entry[3]) * 0.126;
      return [
        Math.sin(angle) * radius,
        -depth + Math.sin(id * 1.6) * 1.16,
        -Math.cos(angle) * radius,
        size,
      ];
    })
    .concat([
      [-2.52, -7.88, -4.35, 1.02],
      [-0.76, -6.98, -3.25, 0.44],
      ...abyss.map(({ depth, size }, i) => [
        i % 2 ? -1.2 : 1.2,
        -depth,
        -16,
        size,
      ]),
      ...newFish.map((f) => f.spawn),
      ...stars.map((f) => f.spawn),
      ...bivalves.map((f) => f.spawn),
    ]);
}

// Keep the original fish texture and save IDs intact.
export const LOBSTER = species.length;
export const SHRIMP = LOBSTER + 1;
species.push(
  [
    "Caribbean Spiny Lobster",
    "Panulirus argus",
    "Rare",
    "Sandy reef ledges and rocky shelters in the Caribbean. Look for the long striped antennae sweeping above the sand.",
    42,
    1350,
  ],
  [
    "Scarlet Skunk Cleaner Shrimp",
    "Lysmata amboinensis",
    "Precious",
    "Indo-Pacific reef cleaning stations. Watch for white antennae waving as the shrimp hovers, then darts backward.",
    6,
    3,
  ],
);
zones.push("Reef", "Reef");
export function shellfish(i) {
  return i === LOBSTER || i === SHRIMP;
}

export const FIRST_ABYSS = species.length;
for (const { entry } of abyss) {
  species.push(entry);
  zones.push("Abyss");
}
for (const f of newFish) {
  species.push(f.entry);
  zones.push(f.zone);
}
for (const { entry } of [...stars, ...bivalves]) {
  species.push(entry);
  zones.push("Reef");
}
export function habitatDepth(id) {
  if (id >= STONEFISH && zones[id] !== "Reef")
    return -newFish[id - STONEFISH].spawn[1];
  return abyss[id - FIRST_ABYSS]?.depth ?? depths[zones[id]];
}
