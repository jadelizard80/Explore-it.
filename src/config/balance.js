// Journal IDs. This file imports nothing, so any other file can use it.
export const GOLDEN_KOI = 1;
export const HORSESHOE_CRAB = 91;
export const SAILFISH = 93;
export const BOOBY = 83,
  FRIGATEBIRD = 85;
const MANDARINFISH = 0,
  QUEEN_ANGELFISH = 2,
  OARFISH = 7,
  ACHILLES_TANG = 13,
  EMPEROR_ANGELFISH = 18,
  FLAME_ANGELFISH = 20,
  BARRACUDA = 24,
  PUFFER = 36,
  CLEANER_SHRIMP = 59,
  EEL = 67,
  RAY = 68;
// Species that every net holds, whatever their rarity or length.
const always = [
  MANDARINFISH,
  GOLDEN_KOI,
  QUEEN_ANGELFISH,
  ACHILLES_TANG,
  EMPEROR_ANGELFISH,
  FLAME_ANGELFISH,
  CLEANER_SHRIMP,
];

// Every price, reward, damage and health number lives here. Change a value
// and the shop, HUD and combat all follow. Money is in dollars, ranges are in
// metres and times are in seconds.
export const balance = {
  startingMoney: 0,

  // Goal payouts. "lose" applies when you die with an active goal, switch goals or close one.
  goals: {
    Common: { earn: 1, lose: 1 },
    Schooling: { earn: 1, lose: 1 }, // Pacific sardine
    "Reef resident": { earn: 1, lose: 1 }, // Reef crab
    Rare: { earn: 3, lose: 3 },
    Precious: { earn: 4, lose: 4 },
    Legendary: { earn: 5, lose: 6 },
    Shark: { earn: 5, lose: 6 }, // Both sharks. They can only be shot.
  },
  // Closing a goal costs as much as switching. Without this, closing first
  // would be a free way to switch.
  closingCosts: true,
  // Share of the reward paid when the goal fish is shot instead of caught.
  killShare: 0.5,

  // The first net is the free starting net. Better nets replace it. A net
  // holds the listed rarities up to maxLength cm. Leave either out for no
  // limit. "always" lists species that ignore both. No net holds a shark.
  // Net goals follow the same rules. Gun goals ignore them.
  minimumNetRange: { [BARRACUDA]: 30, [SAILFISH]: 30 },
  nets: [
    {
      range: 15,
      price: 0,
      maxLength: 30,
      rarities: ["Common", "Schooling", "Reef resident", "Rare"],
      always,
    },
    {
      range: 20,
      price: 30,
      rarities: ["Common", "Schooling", "Reef resident", "Rare"],
      always,
    },
    { range: 30, price: 50 },
  ],

  // ammoPrice buys ammoPack bullets. A gun refills for "refill" seconds after
  // every "round" bullets. bulletsPerSecond only matters within a round.
  guns: {
    pistol: {
      name: "Pistol",
      price: 20,
      damage: 10,
      ammoPrice: 2,
      ammoPack: 1,
      round: 1,
      refill: 2,
      bulletsPerSecond: 1,
      range: 30,
    },
    rifle: {
      name: "Rifle",
      price: 40,
      damage: 20,
      ammoPrice: 4,
      ammoPack: 1,
      round: 1,
      refill: 3,
      bulletsPerSecond: 1,
      range: 30,
    },
    machineGun: {
      name: "Machine gun",
      price: 100,
      damage: 10,
      ammoPrice: 5,
      ammoPack: 100,
      round: 100,
      refill: 5,
      bulletsPerSecond: 20,
      range: 30,
    },
  },
  // How far a bullet may pass from a fish's spine, before its size is added.
  bulletRadius: 0.1,

  // The day octopus sprays ink when a net comes this close, in metres.
  // The cloud is gone after this many seconds.
  ink: { distance: 2.5, seconds: 4 },

  // Dolphinfish chase flying fish along the surface near the diver, with
  // seabirds soaring ahead. Each hunt lasts "seconds". The first starts after
  // "first" seconds near the surface, and the next ones after "every" seconds.
  // Birds take fish down to birdDepth metres.
  chase: {
    flyingFish: 9,
    birds: [BOOBY, BOOBY, FRIGATEBIRD],
    seconds: 24,
    first: [6, 12],
    every: [25, 45],
    birdDepth: 4.5,
  },

  // Shellfish on the seabed. Clam clusters sit clamSpacing metres apart.
  // Mussels and barnacles grow on every small ledge and giant boulder.
  seabed: {
    clamSpacing: 20,
    clamsPerCluster: 5,
    ledge: { mussels: 4, barnacles: 6 },
    boulder: { mussels: 6, barnacles: 9 },
    // One common starfish hunts the mussels on each ledge. It rests in seconds
    // and walks in metres per second. Eaten mussels grow back.
    starfish: { mealMinutes: 10, regrowMinutes: 20, rest: 20, speed: 0.025 },
  },

  // Three sardine schools, each with a random number of fish in this range. One
  // is small, one medium and one large. Sizes change when the game is reloaded.
  sardines: { schools: 3, perSchool: [10, 100] },
  sailfish: { depth: 3, perSchool: [4, 5], betweenStrikes: [5, 9] },

  // Seagrass plains in metres: length of each side, distance from the start to
  // the edge of the nearest one, and the usual gap between their centres.
  seagrass: { size: 100, nearest: 90, spacing: 400 },

  // Islands stand about "spacing" metres apart, each with one or two trees.
  // "birds" is how many of each species live there, by rarity.
  islands: {
    spacing: 1000,
    trees: [1, 2],
    birds: { Common: 4, Rare: 2, Legendary: 1 },
    birdGoals: true, // Goals can ask for birds as well as fish.
    // Share of islands with a pond, and how many animals live in each pond.
    // Golden koi live nowhere else.
    pondChance: 0.4,
    pond: { koi: 3, frogs: 4, tadpoles: 7 },
    // Rocks along the shore, where blue and reef crabs hide. Horseshoe crabs
    // crawl in the shallow water around the beach.
    rocks: 10,
    crabs: { blue: 6, reef: 4, horseshoe: 6 },
  },

  health: {
    rarity: {
      Common: 15,
      Schooling: 15,
      "Reef resident": 15,
      Rare: 20,
      Precious: 25,
      Legendary: 40,
    },
    // These species ignore their rarity.
    species: {
      [OARFISH]: 50,
      [PUFFER]: 10,
      [EEL]: 20,
      [RAY]: 18,
      [BARRACUDA]: 30,
      [SAILFISH]: 80,
    },
    shark: 150,
    sixgill: 120,
    healAmount: 1,
    healEvery: 2,
  },
};
