import { URCHIN } from "../config/balance.js";
import { isSnail } from "../animals/snails.js";
import {
  SAND_Y,
  MOUTH,
  caveDistance,
  localBoulder,
  localLedge,
  hasCoral,
} from "../world/caves.js";
import { patchAt, spacing, coralColumns } from "../world/coral.js";
import { onIsland } from "../world/islands.js";
import { FIRST_STAR, stars, isStar, creep } from "../animals/stars.js";

export const HARD_CLAM = FIRST_STAR + stars.length,
  MANILA = HARD_CLAM + 1,
  MUSSEL = HARD_CLAM + 2,
  SCALLOP = HARD_CLAM + 3,
  BARNACLE = HARD_CLAM + 4;
const bottom = SAND_Y + 0.04;
export { bottom as clamFloor };
export const bivalves = [
  {
    entry: [
      "Hard Clam",
      "Mercenaria mercenaria",
      "Common",
      "Look for pale, thick shells on sandy flats. This clam is also called a northern quahog.",
      10,
      160,
    ],
    spawn: [-1.88, bottom, -1.64, 0.43],
    movement: [0.00025, 0.1, 0.13, 1],
  },
  {
    entry: [
      "Manila Clam",
      "Ruditapes philippinarum",
      "Common",
      "Look for a patterned shell on sand and gravel. Fine ridges cross the growth rings like a net.",
      5,
      26,
    ],
    spawn: [2.96, bottom, -0.55, 0.37],
    movement: [1 / 6000, 0.1, 0.12, 1],
  },
  {
    entry: [
      "Blue Mussel",
      "Mytilus edulis",
      "Common",
      "Blue mussels grow in groups along rocky coasts. Strong threads hold each mussel in place.",
      7,
      29,
    ],
    spawn: [-3.62, bottom, -0.93, 0.39],
    movement: [0, 0, 0, 0],
  },
  {
    entry: [
      "Queen Scallop",
      "Aequipecten opercularis",
      "Rare",
      "On sandy or gravelly seabeds. A quick clap of its fan-shaped shell pushes water out and lifts it off the bottom.",
      7,
      51,
    ],
    spawn: [1.47, bottom, -4.96, 0.52],
    movement: [0.8, 1, 1.08, 1],
  },
];
// Crustaceans that settle on rock, so they share the journal's shell section.
export const barnacles = [
  {
    entry: [
      "Acorn Barnacle",
      "Semibalanus balanoides",
      "Common",
      "Barnacles cement themselves to rocks and stay there for life. Look for small white cones beside the mussels.",
      1.5,
      1,
    ],
    spawn: [-1.2, bottom, -4.5, 0.19],
    movement: [0, 0, 0, 0],
  },
];
export function isBivalve(id) {
  return id >= HARD_CLAM && id <= SCALLOP;
}
export function isBottomInvertebrate(id) {
  return id === URCHIN || isSnail(id) || isStar(id) || isBivalve(id) || id === BARNACLE;
}

export function clearSand(x, z) {
  if (caveDistance(x, z) < MOUTH + 0.4 || onIsland(x, z, 0.4)) return false;
  const ledge = localLedge(x, z),
    rock = localBoulder(x, z);
  if (
    Math.hypot(x - ledge.x, z - ledge.z) < 1.45 * ledge.scale ||
    (rock && Math.hypot(x - rock.x, z - rock.z) < rock.radius + 0.6)
  )
    return false;
  const patch = patchAt(Math.floor(x / spacing), Math.floor(z / spacing));
  return (
    !hasCoral(patch) ||
    coralColumns(patch, SAND_Y).every(
      (c) => Math.hypot(x - c.x, z - c.z) > c.radius + 0.08,
    )
  );
}

export function moveBivalve(f, dt, player) {
  if (f.i === MUSSEL) return;
  if (f.i !== SCALLOP) return creep(f, dt);
  const p = f.position;
  if (!f.hop) {
    const d = p.distanceTo(player);
    if (d > 2.9) f.startled = false;
    if (d > 2.15 || f.startled) return;
    f.startled = true;
    const away = Math.atan2(p.z - player.z, p.x - player.x);
    // Try a shorter or angled escape if open sand ends ahead.
    for (const length of [f.range, 0.54]) {
      for (const turn of [0, 0.65, -0.65, 1.25, -1.25]) {
        const dx = length * Math.cos(away + turn),
          dz = length * Math.sin(away + turn);
        if (
          ![0.33, 0.67, 1].every((u) => clearSand(p.x + dx * u, p.z + dz * u))
        )
          continue;
        f.hop = {
          from: p.clone(),
          dx,
          dz,
          time: 0,
          duration: (length / f.cruise) * 1.35,
        };
        break;
      }
      if (f.hop) break;
    }
    if (!f.hop) return;
  }
  const h = f.hop;
  h.time += dt;
  const u = Math.min(1, h.time / h.duration);
  const travel = u * u * (3 - 2 * u);
  p.set(
    h.from.x + travel * h.dx,
    h.from.y + 0.22 * Math.sin(Math.PI * u),
    h.from.z + travel * h.dz,
  );
  f.clap = 0.24 * Math.sin(3 * Math.PI * u) ** 2;
  if (u >= 1) {
    f.clap = 0;
    f.hop = null;
    f.home.copy(p);
  }
}
