import { turnFromKelp } from "./predators.js";
import { MathUtils, Vector3 } from "three";
import { SAILFISH, SARDINE } from "../data/catalog.js";
import { balance } from "../config/balance.js";
import { flee } from "./behaviors.js";
import { skirtRock } from "../world/boulders.js";

const { clamp, damp, randFloat } = MathUtils;
const { depth, betweenStrikes } = balance.sailfish;
const { sin, cos, atan2, hypot } = Math;

// Follow a live school, keeping its leader intact so the remaining sardines
// can regroup. A different sailfish gets the next pass through the shoal.
export function createSailfishHunt(school) {
  const groups = new Map();
  for (const f of school) {
    if (f.i !== SARDINE || f.leader === undefined) continue;
    if (!groups.has(f.leader))
      groups.set(f.leader, { leader: school[f.leader], fish: [] });
    groups.get(f.leader).fish.push(f);
  }
  return {
    members: school.filter((f) => f.i === SAILFISH),
    shoals: [...groups.values()],
    wait: 4,
    turn: 0,
    time: 0,
    focus: null,
    striker: null,
    prey: null,
  };
}
const free = (f) => !f.meal && !f.held && !f.unlock;
const edible = (f) =>
  free(f) &&
  f.available &&
  !f.sheltered &&
  f.arrival >= 0.9 &&
  f.position.y > -6 &&
  f.position.y < -0.8;

function pickShoal(h, player) {
  let best = Infinity;
  let chosen = null;
  for (const group of h.shoals) {
    const lead = group.leader;
    if (
      lead.meal ||
      lead.unlock ||
      lead.arrival < 0.35 ||
      !group.fish.some(edible)
    )
      continue;
    const distance = lead.position.distanceTo(player);
    if (distance < 35 && distance < best) {
      best = distance;
      chosen = group;
    }
  }
  return chosen;
}

const forward = new Vector3();
function steer(f, dt, strike) {
  const p = f.position;
  const dx = f.goal.x - p.x,
    dy = f.goal.y - p.y,
    dz = f.goal.z - p.z;
  const error = atan2(dz, -dx) - f.heading;
  const turn = (strike ? 5.6 : f.turn) * dt;
  f.heading += clamp(atan2(sin(error), cos(error)), -turn, turn);
  const slope = atan2(dy, hypot(dx, dz));
  f.incline = damp(f.incline, clamp(slope, -1.05, 1.05), strike ? 12 : 6, dt);
  const distance = hypot(dx, dy, dz);
  const speed = strike ? 7.8 : clamp(distance * 1.55, 1.25, 5.6);
  f.speed = damp(f.speed, speed * clamp(cos(error), 0.15, 1), 7, dt);
  forward.set(
    -cos(f.heading) * cos(f.incline),
    sin(f.incline),
    sin(f.heading) * cos(f.incline),
  );
  p.addScaledVector(forward, f.speed * dt);
  p.y = clamp(p.y, -6.2, -0.85);
  skirtRock(f);
}

function finishPass(h, ate) {
  h.wait = ate ? randFloat(...betweenStrikes) : 1.5;
  h.prey = h.striker = null;
  h.focus = null;
}

// Cruise in a staggered arc around the moving school. Only the striker
// leaves the three-metre layer to intercept a sardine at its actual depth.
export function moveSailfish(h, player, yaw, dt, hunt) {
  h.time += dt;
  const group = h.members.filter(free);
  if (!group.length) return;
  if (
    !hunt ||
    h.focus?.leader.meal ||
    h.focus?.leader.position.distanceTo(player) > 35
  )
    h.focus = null;
  if (
    h.prey &&
    (!h.focus || !free(h.striker) || !edible(h.prey) || h.time > h.deadline)
  )
    finishPass(h, false);
  if (hunt && !h.focus) h.focus = pickShoal(h, player);
  const center = h.focus?.leader.position ?? player;
  if (hunt && h.focus && !h.prey && (h.wait -= dt) <= 0) {
    const striker = group[h.turn++ % group.length];
    let best = Infinity;
    for (const prey of h.focus.fish) {
      if (!edible(prey)) continue;
      const d = striker.position.distanceToSquared(prey.position);
      if (d < best) {
        best = d;
        h.prey = prey;
      }
    }
    if (h.prey) {
      h.striker = striker;
      h.deadline = h.time + 5;
    } else finishPass(h, false);
  }
  for (const [i, f] of group.entries()) {
    const strike = f === h.striker;
    const row = Math.ceil(i / 2);
    const side = i === 0 ? 0 : i % 2 ? -1 : 1;
    const a = h.time * 0.53 - row * 0.63;
    const radius = (h.focus ? 4.6 : 8) + side * (1.08 + row * 0.19);
    const y = hunt ? -depth : -5.8;
    f.goal.set(
      center.x + radius * cos(a),
      y + 0.36 * sin(a * 2 + i),
      center.z + radius * sin(a),
    );
    if (f.position.distanceTo(player) > 50 && !strike) {
      f.position.set(
        player.x + 18 * sin(yaw) + 3 * cos(a),
        -depth,
        player.z - 18 * cos(yaw) + 3 * sin(a),
      );
      f.arrival = 0;
    }
    f.arrival = Math.min(1, f.arrival + dt * 1.9);
    if (strike) f.goal.copy(h.prey.position);
    steer(f, dt, strike);
    if (hunt && turnFromKelp(f, player)) {
      if (strike) finishPass(h, false);
      continue;
    }
    if (!strike) continue;
    // The mouth sits behind the bill. Register a meal only on contact.
    const mouth = f.position.clone().addScaledVector(forward, 0.28 * f.size);
    if (mouth.distanceTo(h.prey.position) < 0.4) {
      h.prey.meal = { mouth, elapsed: 0, by: "Sailfish" };
      for (const other of h.focus.fish) {
        if (edible(other) && other.position.distanceTo(mouth) < 1.7)
          flee(other, f.position, false);
      }
      finishPass(h, true);
    }
  }
}
