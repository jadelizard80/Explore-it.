import { jellies, jellyDepth, isJelly } from "../animals/jellies.js";
import { suckers } from "../animals/suckers.js";
import { snails } from "../animals/snails.js";
import { barnacles, bivalves } from "./bivalves.js";
import { birds } from "../animals/birds.js";
import { pondSpecies } from "../animals/pondLife.js";
import { blobfish } from "../animals/blobfish.js";
import { flyingFish } from "./flyingFish.js";
import { deepLife, whaleShark } from "./deepLife.js";
import { MUD_DEPTH } from "../world/deepTrench.js";
import { blueCrab, horseshoeCrab } from "../animals/shoreCrabs.js";
import {
  balance,
  FIRST_DEEP,
  WHALE_SHARK,
  DOLPHIN,
  GOLDEN_KOI,
  HORSESHOE_CRAB,
  HUMPBACK,
  SAILFISH,
} from "../config/balance.js";
import { stars } from "../animals/stars.js";
export const FROGFISH = 3;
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
    "Freshwater ponds and slow waters. Here it lives only in the ponds on some islands.",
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
    "Look for this fish crawling along coral crests on the reef. It uses its paired fins like feet.",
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
import { newFish, STONEFISH } from "../gameplay/hazards.js";
import { abyss } from "./abyss.js";
import { additions } from "./fishGuide.js";
export const FIRST_NEW = species.length;
export const zones = species.map((_, i) =>
  i === 7
    ? "Trench"
    : i === 8
      ? "Open water"
      : i === GOLDEN_KOI
        ? "Island"
        : "Reef",
);
export const depths = {
  Reef: 6.2,
  "Open water": 3.4,
  Slope: 15,
  Trench: 31,
  Abyss: 75,
  "Deep trench": 200,
  Island: 0,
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
      [-2.52, -7.88, -4.35, 0.64],
      [-0.76, -6.98, -3.25, 0.15],
      ...abyss.map(({ depth, size }, i) => [
        i % 2 ? -1.2 : 1.2,
        -depth,
        -16,
        size,
      ]),
      ...newFish.map((f) => f.spawn),
      ...stars.map((f) => f.spawn),
      ...bivalves.map((f) => f.spawn),
      ...barnacles.map((f) => f.spawn),
      [0.5, -7.88, -5.3, 0.57],
      ...birds.map(({ size }) => [0, 0, 0, size]),
      ...pondSpecies.map(({ size }) => [0, 0, 0, size]),
      [-1.2, -blobfish.depth, -16, blobfish.size],
      [3, -flyingFish.depth, -11, flyingFish.size],
      [2.1, -7.88, -3.8, blueCrab.size],
      [0, 0, 0, horseshoeCrab.size],
      [0, -7.95, 0, 0.19],
      [5, -balance.sailfish.depth, -12, 2.7],
      ...snails.map((s) => s.spawn),
      [-4, -7.88, -2, 0.17],
      [6, -balance.dolphins.depth, -14, balance.dolphins.size],
      [-8, -balance.whales.depth, -20, balance.whales.size],
      [1.5, -7.85, -3.2, 0.33],
      [1.3, -7.98, -4.04, 0.39],
      [1.18, -7.96, -4.36, 0.59],
      [-2.8, -7.93, -0.66, 0.58],
      [24, -7.98, 7.2, 0.45],
      [23.7, -7.96, 6.84, 0.62],
      ...jellies.map(j => j.spawn),
      ...suckers.map((s) => s.spawn),
      [8, -balance.whaleSharks.depth, -20, balance.whaleSharks.size],
      ...deepLife.map((f) => [0, -f.depth, -45, f.size]),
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
  return isLobster(i) || i === SHRIMP || i === PRAWN;
}
// Settings of the animals that walk between rock ledges, or undefined.
export function walkerStyle(i) {
  return isCrab(i)
    ? balance.crabs
    : isLobster(i)
      ? balance.lobsters
      : undefined;
}
export function isLobster(i) {
  return i === LOBSTER || i === AMERICAN_LOBSTER;
}

export const FIRST_ABYSS = species.length;
for (const { entry, depth } of abyss) {
  species.push(entry);
  zones.push(depth > MUD_DEPTH ? "Deep trench" : "Abyss");
}
for (const f of newFish) {
  species.push(f.entry);
  zones.push(f.zone);
}
for (const { entry } of [...stars, ...bivalves, ...barnacles]) {
  species.push(entry);
  zones.push("Reef");
}
export const AMERICAN_LOBSTER = species.length;
species.push([
  "American Lobster",
  "Homarus americanus",
  "Rare",
  "Cold, rocky seabeds in the northwest Atlantic. A guest at the reef. Look for two heavy claws, one for crushing and one for cutting.",
  38,
  1100,
]);
zones.push("Reef");
export const FIRST_BIRD = species.length;
for (const { entry } of birds) {
  species.push(entry);
  zones.push("Island");
}
export const FROG = species.length,
  TADPOLE = FROG + 1,
  BLOBFISH = FROG + 2,
  FLYINGFISH = FROG + 3,
  BLUE_CRAB = FROG + 4;
for (const { entry } of pondSpecies) {
  species.push(entry);
  zones.push("Island");
}
species.push(
  blobfish.entry,
  flyingFish.entry,
  blueCrab.entry,
  horseshoeCrab.entry,
);
zones.push("Abyss", "Open water", "Reef", "Island");
export const PRAWN = species.length;
species.push([
  "Common Prawn",
  "Palaemon serratus",
  "Common",
  "Look beneath low rock ledges for groups of striped prawns. Wait for one to venture out before casting your net.",
  8,
  5,
]);
zones.push("Reef");
export { DOLPHIN, HUMPBACK, SAILFISH, WHALE_SHARK };
species.push([
  "Sailfish",
  "Istiophorus platypterus",
  "Legendary",
  "Follow the silver flashes of sardine schools in open water. Sailfish cruise in groups near 3 m and take turns rushing into the school. Use the 30 m net.",
  245,
  41000,
]);
zones.push("Open water");
for (const { entry } of snails) {
  species.push(entry);
  zones.push("Reef");
}
export const EMERALD_CRAB = species.length;
species.push([
  "Emerald Crab",
  "Mithraculus sculptus",
  "Reef resident",
  "Look for a green shell, pale claw tips and bristly legs near reef rocks. Emerald crabs pick at algae and scraps of food.",
  4,
  14,
]);
zones.push("Reef");
species.push(
  [
    "Bottlenose Dolphin",
    "Tursiops truncatus",
    "Rare",
    "Warm and temperate seas around the world. Pods pass through near the surface, circle the diver and swim on. Use the 30 m net.",
    250,
    200000,
  ],
  [
    "Humpback Whale",
    "Megaptera novaeangliae",
    "Legendary",
    "All the major oceans. Look for its long white flippers as it glides past alone. It is far too big for any net.",
    1300,
    30000000,
  ],
);
zones.push("Open water", "Open water");
species.push([
  "Purple Sea Urchin",
  "Strongylocentrotus purpuratus",
  "Common",
  "Look for purple spines on the swaying stalks in kelp forests. Aim at the center of the urchin with the 15 m net.",
  9,
  105,
]);
zones.push("Reef");
species.push(
  ["Randall’s Pistol Shrimp", "Alpheus randalli", "Rare",
    "Watch for red and white bands at the mouth of a sandy burrow. The shrimp clears rubble and keeps an antenna against its lookout.", 4, 2],
  ["Wheeler’s Shrimp Goby", "Amblyeleotris wheeleri", "Rare",
    "This watchman guards a shared burrow on the reef. Its tail flick warns the pistol shrimp to retreat. Back away to see the goby emerge first.", 10, 12],
);
zones.push("Reef", "Reef");
species.push([
  "Peacock Mantis Shrimp",
  "Odontodactylus scyllarus",
  "Rare",
  "Look under small rock arches on the sand. The shrimp waits for a passing crab, kills it with one punch and retreats into its crevice. Very rarely it strikes another animal.",
  16, 75,
]);
zones.push("Reef");
species.push(
  ["Tiger Pistol Shrimp", "Alpheus bellulus", "Rare",
    "Follow the trail of sand to a striped shrimp with one oversized claw. It keeps an antenna against its yellow watchman goby while it digs.", 5, 3],
  ["Yellow Watchman Goby", "Cryptocentrus cinctus", "Rare",
    "Look for blue spots on a bright yellow face above the sand. A flick of its tail sends the tiger pistol shrimp back into their shared burrow.", 9, 10],
);
zones.push("Reef", "Reef");
for (const jelly of jellies) {
  species.push(jelly.entry);
  zones.push("Reef");
}
for (const { entry } of suckers) {
  species.push(entry);
  zones.push("Open water");
}
species.push(whaleShark.entry);
zones.push("Open water");
for (const { entry } of deepLife) {
  species.push(entry);
  zones.push("Deep trench");
}
// What is special about an animal of the deep trenches, or undefined.
export const deepOf = (id) => deepLife[id - FIRST_DEEP];
// These live below the mud plain or on it.
export const isDeep = (id) => zones[id] === "Deep trench";
// Species that some net can hold. Only these count towards the journal.
export const isCatchable = (id) => balance.minimumNetRange[id] !== Infinity;
export const YELLOWFIN = species.findIndex(([name]) => name === "Yellowfin Tuna");
export const MAHI = species.findIndex(([name]) => name === "Mahi-mahi");
export function isPondAnimal(id) {
  return id === GOLDEN_KOI || id === FROG || id === TADPOLE;
}
export function isCrab(id) {
  return id === CRAB || id === BLUE_CRAB || id === EMERALD_CRAB;
}
// Island-only species. Reef and blue crabs use a per-animal shore flag.
export function isAshore(id) {
  return isBird(id) || isPondAnimal(id) || id === HORSESHOE_CRAB;
}
export function isBird(id) {
  return id >= FIRST_BIRD && id < FIRST_BIRD + birds.length;
}
export function habitatDepth(id) {
  if (isJelly(id)) return jellyDepth(id);
  if (isAshore(id)) return 0;
  if (id === SAILFISH) return balance.sailfish.depth;
  if (id === DOLPHIN) return balance.dolphins.depth;
  if (id === HUMPBACK) return balance.whales.depth;
  if (id === WHALE_SHARK) return balance.whaleSharks.depth;
  if (deepOf(id)) return deepOf(id).depth;
  const sucker = suckers.find((s) => s.id === id);
  if (sucker) return -sucker.spawn[1];
  if (id === BLOBFISH) return blobfish.depth;
  if (id === FLYINGFISH) return flyingFish.depth;
  if (id >= STONEFISH && zones[id] !== "Reef")
    return -newFish[id - STONEFISH].spawn[1];
  return abyss[id - FIRST_ABYSS]?.depth ?? depths[zones[id]];
}
