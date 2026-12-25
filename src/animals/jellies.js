import { MOON, CRYSTAL, BOX, MANOWAR, balance } from "../config/balance.js";

// Bells have their real proportions, a little enlarged so they stay visible:
// "cm" is the real width and "units" the width of the model.
const LIFE = 1.6;
const lifeSize = (cm, units) => (LIFE * cm) / 100 / units;

export const jellies = [
  {
    id: MOON,
    entry: [
      "Moon Jellyfish",
      "Aurelia aurita",
      "Common",
      "Look for four pink horseshoes inside a translucent bell. This gentle drifter is harmless in Aqua.",
      25,
      420,
    ],
    spawn: [-3.6, -3.8, -6.5, lifeSize(25, 0.92)],
  },
  {
    id: CRYSTAL,
    entry: [
      "Crystal Jellyfish",
      "Aequorea victoria",
      "Common",
      "A glassy bell with luminous green spokes and a fringe of fine tentacles. It drifts through the shallows and deals no damage in Aqua.",
      10,
      68,
    ],
    spawn: [3.3, -2.6, -5.6, lifeSize(10, 0.92)],
  },
  {
    id: BOX,
    entry: [
      "Box Jellyfish",
      "Chironex fleckeri",
      "Rare",
      "Four bundles of trailing tentacles hang from its square bell. A sting costs 40 HP, then 2 HP each second for 30 seconds. Healing pauses during the sting.",
      24,
      1500,
    ],
    spawn: [0, -3.2, -6, lifeSize(24, 0.37)],
  },
  {
    id: MANOWAR,
    entry: [
      "Portuguese Man o’ War",
      "Physalia physalis",
      "Legendary",
      "This floating colony appears once every 60,000 m in the wild. Its blue tentacles deal 60 damage and trap you until death, draining 10 HP each second.",
      26,
      340,
    ],
    spawn: [0, -0.08, -6, lifeSize(26, 0.98)],
  },
];

export const isJelly = (id) => id >= MOON && id <= MANOWAR;
export const jellyDepth = (id) =>
  id === MANOWAR ? 1.1 : -jellies[id - MOON].spawn[1];

// Distance milestones survive trips through the journal. A guided encounter
// doesn't advance or consume the player's wild encounter schedule.
export function journey() {
  return {
    metres: 0,
    [BOX]: balance.jellies.boxEvery,
    [MANOWAR]: balance.jellies.warEvery,
  };
}
export function drift(f, player, yaw, t, route, park) {
  const rare = f.i === BOX || f.i === MANOWAR;
  if (f.meal || f.held) return;
  const far = Math.hypot(player.x - f.home.x, player.z - f.home.z) > 24;
  if (rare && !park && far) f.absent = true;
  if (!park && rare && f.absent) {
    if (route.metres < route[f.i] || player.y < -7) return;
    // Only the man o' war floats high enough to meet a diver at the surface.
    if (player.y > 0 && f.i !== MANOWAR) return;
    const spacing =
      f.i === BOX ? balance.jellies.boxEvery : balance.jellies.warEvery;
    route[f.i] = route.metres + spacing;
  }
  if (f.absent || far) {
    const angle = yaw + (rare ? 0.18 : f.i === MOON ? -0.51 : 0.55);
    f.home.x = player.x + Math.sin(angle) * 10;
    f.home.z = player.z - Math.cos(angle) * 10;
    f.absent = false;
    f.touching = false;
  }
  const phase = t + f.i * 2.7;
  const sail = f.i === MANOWAR;
  f.position.set(
    f.home.x + 1.15 * Math.sin(phase * 0.19),
    f.home.y + (sail ? 0.035 : 0.23) * Math.sin(phase * 0.9),
    f.home.z + 0.65 * Math.cos(phase * 0.27),
  );
  f.heading = 0.38 * Math.sin(phase * 0.38);
}
