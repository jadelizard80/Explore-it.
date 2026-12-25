import { MANOWAR, balance } from "../config/balance.js";
import { hazards } from "../gameplay/hazards.js";
import { edible } from "../gameplay/hunting.js";
import { isJelly } from "./jellies.js";
import { hurt } from "../economy/wallet.js";

const { reach, drain, holds, drift, notice } = balance.jellies.grab;
export const WAR_NAME = "Portuguese Man o’ War";
const { trailing } = hazards[MANOWAR];

const free = (f) =>
  f.available && !f.snare && !f.meal && !f.held && !f.chase && !f.absent &&
  !f.unlock && !isJelly(f.i) && f.position.y < 0;

// Fish that brush the tentacles stick to them, lose health until they die and
// are pulled up to the float. Returns the fish caught in this step.
export function snareFish(war, school, dt, active) {
  const caught = [];
  const awake = active && !war.absent && !war.meal && !war.held;
  const length = trailing * war.size;
  let held = 0;
  for (const f of school) {
    if (!f.snare) continue;
    if (!awake || f.meal || f.held || f.absent) {
      f.snare = null;
      continue;
    }
    const s = f.snare;
    s.time += dt;
    // The tentacles contract while the fish struggles, less and less.
    s.y = Math.min(-0.5, s.y + 0.16 * dt);
    const fight = 0.05 * Math.max(0.2, 1 - s.time / 6);
    f.position.set(
      war.position.x + s.x + fight * Math.sin(17 * s.time),
      war.position.y + s.y + fight * Math.sin(11 * s.time),
      war.position.z + s.z,
    );
    f.heading = s.heading + 5 * fight * Math.sin(13 * s.time);
    f.incline = 6 * fight * Math.sin(9 * s.time);
    f.speed = 0;
    if (hurt(f, drain * dt)) {
      f.meal = { mouth: war.position.clone(), elapsed: 0, by: WAR_NAME };
      f.snare = null;
      f.hp = undefined;
    } else held++;
  }
  if (!awake) return caught;
  for (const f of school) {
    if (held >= holds) break;
    if (!free(f) || !edible(f)) continue;
    const x = f.position.x - war.position.x,
      y = f.position.y - war.position.y,
      z = f.position.z - war.position.z;
    if (Math.hypot(x, z) > reach || y > -0.1 || y < -length) continue;
    // Hang it among the tentacles rather than beside them.
    const inward = Math.min(1, 0.15 / (Math.hypot(x, z) || 1));
    f.snare = { x: x * inward, y, z: z * inward, heading: f.heading, time: 0 };
    f.prey = null;
    f.panic = 0;
    held++;
    caught.push(f);
  }
  if (held < holds) sail(war, school, length, dt);
  return caught;
}
// It cannot swim, but the wind takes it towards fish near the surface.
function sail(war, school, length, dt) {
  let nearest = notice,
    fish = null;
  for (const f of school) {
    if (!free(f) || !edible(f)) continue;
    if (f.position.y - war.position.y < -length) continue;
    const d = Math.hypot(
      f.position.x - war.position.x,
      f.position.z - war.position.z,
    );
    if (d < nearest) {
      nearest = d;
      fish = f;
    }
  }
  if (!fish || !nearest) return;
  const step = Math.min(nearest, drift * dt) / nearest;
  war.home.x += (fish.position.x - war.position.x) * step;
  war.home.z += (fish.position.z - war.position.z) * step;
}
