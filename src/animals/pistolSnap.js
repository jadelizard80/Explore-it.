import { MathUtils } from "three";
import { MANTIS, balance, isPistolShrimp } from "../config/balance.js";
import { FROGFISH, species } from "../data/catalog.js";
import { isBottomInvertebrate } from "../data/bivalves.js";
import { hazards, stingEffect } from "../gameplay/hazards.js";
import { HALFWAY, isPartner } from "./burrowPairs.js";
import { isJelly } from "./jellies.js";
import { exposed, smallFish } from "./mantis.js";
import { isSnail } from "./snails.js";

const { range, prey: longest, betweenSnaps, snap, visitors } = balance.pistol;
export const snapTime = 0.45;

// Shells and urchins shrug off the jet. Gobies are its partners.
export const tiny = ({ i }) =>
  species[i][4] <= longest &&
  !isPartner(i) &&
  !isJelly(i) &&
  !hazards[i] &&
  (!isBottomInvertebrate(i) || isSnail(i)) &&
  ![MANTIS, FROGFISH].includes(i);

// Returns the animal it kills. Only a calm shrimp at its doorway or outside
// hunts, and it waits a while between two snaps.
export function snapAtPrey(pair, school, dt) {
  const f = pair.shrimp;
  f.snap = Math.max(0, (f.snap || 0) - dt);
  pair.snapWait -= dt;
  invite(pair, school, dt);
  if (
    pair.snapWait > 0 ||
    f.meal ||
    f.held ||
    f.sheltered ||
    pair.alarm ||
    pair.out < HALFWAY - 0.05
  )
    return null;
  let nearest = range,
    prey = null;
  for (const other of school) {
    if (!exposed(other) || !tiny(other)) continue;
    const d = other.position.distanceTo(f.position);
    if (d < nearest) {
      nearest = d;
      prey = other;
    }
  }
  if (!prey) return null;
  pair.snapWait = MathUtils.randFloat(...betweenSnaps);
  f.snap = snapTime;
  f.snapAt = prey.position.clone();
  prey.meal = { mouth: prey.position.clone(), elapsed: 0, shot: true };
  return prey;
}

// Now and then a tiny fish swims over to look at the burrow.
function invite(pair, school, dt) {
  let v = pair.visitor;
  if (v) {
    v.time -= dt;
    const { fish: f } = v;
    if (v.time > 0 && pair.snapWait <= 0 && exposed(f) && !f.panic && !f.wary) {
      f.home.set(pair.center.x - 0.5, pair.center.y + 0.55, pair.center.z + 0.2);
      f.goal.copy(f.home);
      f.decision = 1;
      return;
    }
    // It loses interest and swims off again.
    if (!f.meal) f.home.copy(v.home);
    f.decision = 0;
    pair.visitor = null;
    pair.snapWait = Math.max(pair.snapWait, 5);
    return;
  }
  if (pair.snapWait > 0 || pair.alarm) return;
  let nearest = visitors;
  for (const f of school) {
    if (!exposed(f) || !tiny(f) || !smallFish(f) || f.leader !== undefined) continue;
    if (f.panic || f.wary) continue;
    const d = f.position.distanceTo(pair.center);
    if (d < nearest) {
      nearest = d;
      v = f;
    }
  }
  if (v) pair.visitor = { fish: v, home: v.home.clone(), time: 30 };
}

// A netted shrimp sometimes snaps at the diver.
export function snapBack(id, random = Math.random) {
  if (!isPistolShrimp(id) || random() >= snap.chance) return null;
  return { damage: snap.damage, sting: stingEffect(id, snap) };
}
