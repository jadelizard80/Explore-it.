import { MathUtils } from "three";
import { BLUE_CRAB } from "../data/catalog.js";
import { balance } from "../config/balance.js";

const { clamp, randFloat } = MathUtils;
const { atan2, cos, hypot, sin, PI } = Math;
const display = balance.crabs.display;

// Roll once per approach, even when the crab chooses to carry on as usual.
// Blue crabs often stand their ground. Otherwise the usual odds apply.
export function chooseCrabReaction(roll = Math.random(), id) {
  if (id === BLUE_CRAB) {
    if (roll < display.chance) return "display";
    roll = (roll - display.chance) / (1 - display.chance);
  }
  return roll < 0.3 ? "burrow" : roll < 0.99 ? "run" : "ignore";
}

export function noticeDiver(
  f,
  near,
  choose = () => chooseCrabReaction(Math.random(), f.i),
) {
  if (!near) {
    f.noticedDiver = false;
    return;
  }
  if (
    f.noticedDiver ||
    f.sheltered ||
    f.dig ||
    f.refuge ||
    f.hiding ||
    f.escape ||
    f.display
  )
    return;
  f.noticedDiver = true;
  return choose();
}

// The threat display: the crab turns to the diver, rears up and holds its open
// claws high and wide. It backs away slowly, and pinches a diver who comes
// within reach.
export function startDisplay(f) {
  const { x, z } = f.position;
  f.walking = f.cover = f.toRock = false;
  f.display = {
    x,
    z,
    raise: 0, // From 0 to 1.
    left: randFloat(...display.seconds),
    lunge: 0, // From 1 down to 0 during a pinch.
    wait: 0.7,
  };
}
export const pinchDamage = (roll = Math.random()) =>
  roll < display.hurtChance ? display.damage : 0;
const LUNGE = 0.36; // Seconds.
// "free" tells whether the crab can stand at a place. Returns false once the
// claws are down again.
export function holdDisplay(f, dt, player, free) {
  const d = f.display,
    p = f.position;
  const dx = player.x - d.x,
    dz = player.z - d.z,
    away = hypot(dx, dz) || 1;
  const height = Math.abs(player.y - p.y);
  d.left -= dt;
  const over = d.left <= 0 || hypot(away, height) > display.leave;
  if (!over || d.lunge) {
    const turn = atan2(dz, -dx) - f.heading;
    f.heading += clamp(atan2(sin(turn), cos(turn)), -5 * dt, 5 * dt);
  }
  d.raise = clamp(d.raise + (over ? -2 : 3.2) * dt, 0, 1);
  d.wait -= dt;
  const reach = away < display.reach && height < 1.35;
  if (!over && !d.lunge && reach && d.raise === 1 && d.wait <= 0) {
    d.lunge = 1;
    d.hit = false;
    d.wait = display.every;
  }
  const before = d.lunge;
  d.lunge = Math.max(0, d.lunge - dt / LUNGE);
  // The claws close halfway through the lunge.
  if (before > 0.5 && d.lunge <= 0.5 && reach) f.pinched = true;
  if (!over && !d.lunge && away < display.retreat) {
    const step = (display.speed * dt) / away;
    const x = d.x - dx * step,
      z = d.z - dz * step;
    if (free(x, z)) {
      d.x = x;
      d.z = z;
    }
  }
  const jump = 0.2 * sin(PI * d.lunge);
  p.x = d.x + (dx / away) * jump;
  p.z = d.z + (dz / away) * jump;
  if (!over || d.raise || d.lunge) return true;
  f.display = null;
  return false;
}
