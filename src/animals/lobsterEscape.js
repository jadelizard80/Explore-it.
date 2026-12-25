import { MathUtils } from "three";
import { balance } from "../config/balance.js";
import { canDigAt } from "./burrowing.js";
import { holdDisplay, noticeDiver, startDisplay } from "./crabReaction.js";
import { isCrab } from "../data/catalog.js";
import { clearPath, openSand } from "./crabWalk.js";

const { notice, dash, burrow, flaps, flapMetres, runMetres, runSpeed } =
  balance.lobsters.react;
const FLAP = 0.32; // Seconds for one flap of the tail.

// Track actual displacement, including vertical moves and pushes. Turning the
// camera alone leaves the diver in the same place.
export function trackStillness(player) {
  const last = player.clone();
  let seconds = 0;
  return (elapsed) => {
    if (!last.equals(player)) {
      last.copy(player);
      seconds = 0;
    } else seconds += elapsed;
    return seconds >= balance.lobsters.stillSeconds;
  };
}

// Start the normal exit animations as soon as the diver is familiar.
export function relaxLobster(f, player, still) {
  f.diverStill =
    still && f.position.distanceTo(player) < balance.lobsters.stayHidden;
  if (!f.diverStill) return;
  if (f.refuge) f.refuge.wait = 0;
  if (f.buried) {
    const b = f.dig;
    b.elapsed = Math.max(b.elapsed, b.duration + b.wait);
  }
}

// One choice for each approach: dart away tail first, burrow, or run.
export function chooseReaction(roll = Math.random()) {
  return roll < dash ? "dash" : roll < dash + burrow ? "burrow" : "run";
}
export function chooseFlaps(roll = Math.random()) {
  const [least, most] = flaps;
  return Math.min(most, least + Math.floor(roll * (most - least + 1)));
}
// The clearest way out, as directly away from the danger as possible.
function wayOut(f, threat, metres) {
  const p = f.position;
  const away = Math.atan2(p.z - threat.z, p.x - threat.x);
  for (const far of [metres, metres * 0.65, metres * 0.35])
    for (const turn of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) {
      const angle = away + turn;
      if (
        clearPath(f, p.x + far * Math.cos(angle), p.z + far * Math.sin(angle))
      )
        return { angle, far };
    }
  return { angle: away, far: 0.4 };
}
function turnTo(f, heading, step) {
  const turn = heading - f.heading;
  const error = Math.atan2(Math.sin(turn), Math.cos(turn));
  f.heading += MathUtils.clamp(error, -step, step);
  return Math.abs(error) <= step;
}
function startEscape(f, threat, reaction) {
  const count = chooseFlaps();
  const dashing = reaction === "dash";
  f.escape = {
    ...wayOut(f, threat, dashing ? count * flapMetres : runMetres),
    dashing,
    flaps: count,
    x: f.position.x,
    z: f.position.z,
    time: 0,
    gone: 0,
  };
  f.reaction = reaction;
  f.walking = f.cover = f.toRock = false;
  f.flex = 0;
}
function moveEscape(f, dt) {
  const e = f.escape,
    p = f.position;
  // Head away from the danger to run. Face it to dart backwards.
  const side = e.dashing ? 1 : -1;
  const facing =
    isCrab(f.i) ||
    turnTo(
      f,
      Math.atan2(-side * Math.sin(e.angle), side * Math.cos(e.angle)),
      (e.dashing ? 18 : 9) * dt,
    );
  f.speed = 0;
  if (!e.time && !facing) return;
  e.time += dt;
  const before = e.gone;
  let done;
  if (e.dashing) {
    const beat = Math.min(e.flaps, e.time / FLAP);
    done = beat === e.flaps;
    const k = Math.min(e.flaps - 1, Math.floor(beat)),
      v = beat - k;
    // Each flap is a burst that the water slows down.
    e.gone = (e.far * (k + 1 - (1 - v) ** 1.7)) / e.flaps;
    // The tail curls in under the body on every flap, then opens again.
    f.flex = Math.sin(Math.PI * v ** 0.7);
    p.y = f.home.y + 0.22 * Math.sin((Math.PI * beat) / e.flaps);
  } else {
    e.gone = Math.min(e.far, e.gone + runSpeed * dt);
    done = e.gone === e.far;
  }
  p.x = e.x + e.gone * Math.cos(e.angle);
  p.z = e.z + e.gone * Math.sin(e.angle);
  f.speed = (e.gone - before) / Math.max(dt, 0.001);
  if (!done) return;
  p.y = f.home.y;
  f.flex = f.speed = 0;
  f.escape = null;
  f.pause = 1;
  // Catch its breath. Then it can react again if the danger followed.
  f.reaction = "wait";
  f.reactionTime = 0;
}
// Crabs run sideways. stepCrab handles their heading as they move.
export function reactCrab(f, dt, player, choose) {
  const near = f.position.distanceTo(player) < balance.crabs.notice;
  const choice = noticeDiver(f, near && f.arrival >= 0.9, choose);
  if (f.escape) {
    moveEscape(f, dt);
    return true;
  }
  if (choice === "display") startDisplay(f);
  if (f.display) {
    f.position.y = f.home.y;
    return holdDisplay(f, dt, player, (x, z) => openSand(x, z, f.size));
  }
  if (f.dig || f.refuge) return false;
  f.reaction = null;
  if (!choice || choice === "ignore") return false;
  if (choice === "burrow" && canDigAt(f.i, f.position.x, f.position.z)) {
    f.walking = f.cover = f.toRock = false;
    f.reaction = "burrow";
    return false;
  }
  startEscape(f, player, "run");
  moveEscape(f, dt);
  return true;
}

// "threats" holds the positions of the diver and the predators that are out
// hunting. Returns true while the lobster is getting away. burrow()
// carries out the "burrow" reaction. A hidden lobster stays put.
export function reactToDanger(f, dt, threats, choose = chooseReaction) {
  if (f.escape) {
    moveEscape(f, dt);
    return true;
  }
  if (f.dig || f.refuge) return false;
  if (f.reaction === "wait") {
    f.reactionTime += dt;
    if (f.reactionTime < 0.6) return false;
  }
  f.reaction = null;
  if (f.arrival < 0.9) return false;
  let threat,
    near = notice;
  for (const at of threats) {
    const d = f.position.distanceTo(at);
    if (d < near) {
      near = d;
      threat = at;
    }
  }
  if (!threat) return false;
  let reaction = choose();
  if (reaction === "burrow") {
    if (canDigAt(f.i, f.position.x, f.position.z)) {
      f.reaction = reaction;
      f.walking = f.cover = f.toRock = false;
      return false;
    }
    // It cannot dig beside a rock or an opening.
    reaction = "run";
  }
  startEscape(f, threat, reaction);
  moveEscape(f, dt);
  return true;
}
