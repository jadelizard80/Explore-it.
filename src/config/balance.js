// Journal IDs. This file imports nothing, so any other file can use it.
export const URCHIN = 99, PISTOL = 100, WATCHMAN = 101, MANTIS = 102;
export const TIGER_PISTOL = 103, YELLOW_WATCHMAN = 104;
export const MOON = 105, CRYSTAL = 106, BOX = 107, MANOWAR = 108;
export const SHARKSUCKER = 109, WHALESUCKER = 110;
// The whale shark, then the animals of data/deepLife.js in their own order.
export const WHALE_SHARK = 111, FIRST_DEEP = 112;
export const BARRELEYE = 112, DUMBO = 113;
export const isPistolShrimp = id => id === PISTOL || id === TIGER_PISTOL;
export const GOLDEN_KOI = 1;
export const HORSESHOE_CRAB = 91;
export const SAILFISH = 93;
// The humpback whale can be shot, but no net holds it.
export const DOLPHIN = 97,
  HUMPBACK = 98;
export const PERIWINKLE = 94, DOG_WHELK = 95;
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
  minimumNetRange: {
    [BARRACUDA]: 30,
    [SAILFISH]: 30,
    [DOLPHIN]: 30,
    [HUMPBACK]: Infinity,
    [WHALE_SHARK]: Infinity,
  },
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
      price: 120,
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
  yellowfin: {
    firstHunt: [12, 24],
    betweenMeals: [30, 55],
    range: 10,
    burst: 7.5,
  },
  sailfish: { depth: 3, perSchool: [4, 5], betweenStrikes: [5, 9] },

  // Dolphin pods and humpback whales. They visit after "first" metres of
  // swimming, stay near the diver for "circle" seconds, leave, and return after
  // another "every" metres. Every "breath" seconds each
  // animal climbs until its middle is "rise" metres deep, so its back breaks
  // the surface, and blows a spray "spout" metres high. "keepAway" is how close they come and "reach" how far they stay
  // from giant rocks. "dash" multiplies the speed of a frightened pod.
  dolphins: {
    perPod: [3, 5],
    size: 2.5,
    depth: 3,
    rise: 0.05,
    breath: 13,
    spout: 0.9,
    speed: 2.8,
    dash: 2.4,
    turn: 1.1,
    gap: 1.9,
    keepAway: 5,
    reach: 3,
    first: [8, 20],
    every: [50, 110],
    circle: [20, 40],
  },
  whales: {
    perPod: [1, 1],
    size: 12,
    depth: 4,
    rise: 0.35,
    breath: 26,
    spout: 3.2,
    speed: 1.6,
    dash: 2.2,
    turn: 0.28,
    gap: 6,
    keepAway: 9,
    reach: 3.5,
    first: [40, 80],
    every: [150, 250],
    circle: [15, 35],
  },

  // Whale sharks visit in the same way, but they breathe water. They only climb
  // near the surface to feed.
  whaleSharks: {
    perPod: [1, 1],
    size: 9,
    depth: 4.2,
    rise: 1.2,
    breath: 34,
    speed: 1.2,
    dash: 2.4,
    turn: 0.24,
    gap: 6,
    keepAway: 7.5,
    reach: 3.5,
    first: [60, 130],
    every: [140, 260],
    circle: [20, 40],
  },

  // Black dragonfish in the deep trench. data/deepLife.js has the other animals.
  deep: { dragonfish: 2 },

  // Suckerfish ride on each new shark or whale with a chance of "chance".
  // "shark" and "whale" give how many hold on. They slide to another place
  // after "rest" seconds.
  suckers: { chance: 0.9, shark: [1, 3], whale: [2, 4], rest: [7, 18] },

  // Seagrass plains in metres: length of each side, distance from the start to
  // the edge of the nearest one, and the usual gap between their centres.
  seagrass: { size: 100, nearest: 90, spacing: 400 },
  // Kelp forests, measured the same way.
  // The man o' war holds up to "holds" fish that come within "reach" metres
  // of its tentacles. Each loses "drain" HP per second. The wind carries it
  // at "drift" m/s towards fish within "notice" metres.
  jellies: {
    boxEvery: 500,
    warEvery: 60000,
    grab: { reach: 0.8, drain: 4, holds: 4, drift: 0.6, notice: 9 },
  },
  mantis: { range: 2.5, damage: 10, otherChance: 0.01 },
  // A bloom of harmless jellies drifts by once in "every" metres of swimming.
  // Batfish eat one of them after "meals" seconds.
  bloom: {
    every: 20000,
    moons: 34,
    crystals: 14,
    radius: 4.5,
    drift: 0.12,
    meals: [18, 40],
  },
  // Pistol shrimp rest halfway out after "loads" trips with sand. A snap kills
  // an animal of up to "prey" cm within "range" metres. A caught shrimp snaps
  // at the diver with a chance of "chance".
  pistol: {
    loads: [3, 7],
    rest: [8, 14],
    range: 1.6,
    prey: 8,
    betweenSnaps: [15, 35],
    visitors: 10, // Tiny fish this close come to look at the burrow.
    snap: { chance: 0.3, damage: 20, perSecond: 2, duration: 6 },
  },
  urchins: { min: 30, max: 100 },
  kelp: { size: 400, nearest: 330, spacing: 2000 },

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

  // Blue, reef and emerald crabs. Distances are in metres, times in seconds.
  crabs: {
    notice: 2.65,
    walk: [3, 8], // Distance to each new destination on the reef.
    pause: [1, 4], // Rest after a walk.
    speed: 0.4,
    rockChance: 0.6, // Share of walks that end under a rock.
    rockRange: 18, // How far away a reef crab notices a rock ledge.
    perRock: 5, // Crabs that can share a ledge, up to five.
    rest: [25, 50], // Time under a rock by choice.
    hide: [10, 18], // Time under a rock after a scare.
    // A blue crab that notices you raises its claws with this chance. It holds
    // them up for "seconds" or until you "leave", backs away within "retreat",
    // and pinches within "reach", at most once in "every" seconds.
    display: {
      chance: 0.4,
      seconds: [8, 14],
      leave: 3.4,
      retreat: 1.6,
      speed: 0.3,
      reach: 0.8,
      every: 1.8,
      // Most pinches do not hurt.
      hurtChance: 0.01,
      damage: 2,
    },
  },
  // Spiny and American lobsters, with similar settings to the crabs. They
  // go under rocks only when nothing is close.
  lobsters: {
    walk: [3, 8],
    pause: [1, 4],
    speed: 0.35,
    rockChance: 0.7,
    rockRange: 18,
    perRock: 2, // Up to two, next to any crabs.
    rest: [30, 60],
    sand: [8, 15], // Time buried in the sand.
    // A hidden lobster stays hidden while the diver is this close, and comes
    // out this many seconds or more after the diver leaves.
    stayHidden: 6,
    stillSeconds: 20 * 60,
    comeOut: 2,
    // When the diver or a predator comes within "notice" metres, a lobster
    // darts away 70% of the time and burrows 2% of the time. Otherwise it
    // runs, which is slower.
    react: {
      notice: 2.65,
      dash: 0.7,
      burrow: 0.02,
      flaps: [1, 4], // Tail flaps in one dart.
      flapMetres: 1.2, // Distance covered by each flap.
      runMetres: 4,
      runSpeed: 1.1,
    },
  },

  // Each new shark wants to kill you with a chance of "sharkChance", and then
  // it never gives up. All other sharks leave you alone. Every bullet that hits
  // a shark makes it attack with a chance of "shotAttack", which turns it into
  // one that wants to kill you. Otherwise it flees for "flee" seconds.
  // The great barracuda can lose interest. After each bite, and every "again"
  // seconds once you are more than 11 m away, it does so with a chance of
  // "loseInterest". Beyond "lost" metres it always does. It then leaves you
  // alone for "calm" seconds.
  // It also hunts other fish. While the player is an animal, it goes after a
  // fish that it could eat with a chance of "eatsYou" each time they meet, and
  // otherwise ignores it for "calm" seconds. It never goes after other animals.
  hunters: { sharkChance: 0.2, shotAttack: 0.7, flee: 6, fleeSpeed: 6.5, loseInterest: 0.3, eatsYou: 0.5, again: 4, lost: 28, calm: [40, 70] },

  // Common prawns walk on the inside of their rock at "walk" m/s, and stop for
  // "pause" seconds here and there. After "trip" seconds one goes out for a few
  // "bites" on the sand, with at most "outside" of them out at once. If the diver
  // comes within "notice" metres, it runs back in at "run" m/s. They keep their
  // middles "apart" metres from each other.
  prawns: { walk: 0.07, run: 0.8, pause: [0.6, 3.5], trip: [8, 30], bites: [2, 5], outside: 2, notice: 3, apart: 0.17 },

  // With the day and night cycle on, 24 hours pass in this many minutes.
  dayMinutes: 12,

  // At night, fish from the slope and trench swim up to between "reef" metres
  // deep. Fish from the abyss rise to "share" of their usual depth. Each one
  // sets off after "wait" seconds and swims at "speed" m/s.
  nightRise: { reef: [3.5, 7], share: 0.4, wait: [0, 12], speed: [1.3, 2.1] },

  health: {
    // The player starts to heal this many seconds after the last damage.
    healDelay: 6,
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
      [DOLPHIN]: 60,
      [HUMPBACK]: 240,
      [WHALE_SHARK]: 240, // The same as the whale.
      [URCHIN]: 10,
      [MANTIS]: 18,
      [MANOWAR]: 20,
      [PISTOL]: 10,
      [TIGER_PISTOL]: 10,
      [WATCHMAN]: 15,
      [YELLOW_WATCHMAN]: 15,
      [PERIWINKLE]: 8,
      [DOG_WHELK]: 8,
    },
    shark: 150,
    sixgill: 120,
    healAmount: 1,
    healEvery: 2,
  },

  // Right-click an animal within "range" metres to become it. You get its
  // size, its health, and speeds between "least" and "most" m/s that follow the
  // way it moves. Animals that crawl, wade or live in ponds have their own
  // speeds, and so do shrimps and gobies at a nest. F uses its ability, again
  // after "wait" seconds.
  forms: {
    range: 20,
    least: [2, 5],
    most: [7, 15],
    sharkSpeed: { swim: 4, sprint: 13 },
    slow: {
      crawl: { swim: 0.7, sprint: 1.6 },
      shore: { swim: 1.2, sprint: 3 },
      pond: { swim: 0.9, sprint: 2.4 },
      hop: { swim: 1.6, sprint: 4 },
    },
    nestSpeed: 0.55,
    wait: 4,
    reach: 3.6, // Bites, from your eyes. Your body is ahead of them.
    stingRadius: 3.4,
    morayBite: 15,
    sailfishStrike: 15,
    meal: 10, // HP from eating an animal.
    hideTime: 6, // Seconds without predators after ink, hiding or a flash.
    dart: { seconds: 1.2, boost: 1.7 }, // Multiplies the sprint speed.
    recover: 3, // Seconds without predators after losing a form.
  },
};
