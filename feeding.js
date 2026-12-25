import { MathUtils, Quaternion, Vector3 } from "three";
import { balance } from "./balance.js";
import { SAND_Y } from "./caves.js";

const { starfish } = balance.seabed;
const up = new Vector3(0, 1, 0);
const flat = new Quaternion();
const { smoothstep } = MathUtils;

// Progress is kept per ledge for the whole session, so a slow meal carries on
// while the diver is elsewhere or changes boats.
const ledges = new Map();
export function feedingAt(key) {
  if (!ledges.has(key))
    ledges.set(key, { stage: "rest", time: 0, target: 0, eaten: new Map() });
  return ledges.get(key);
}

// Walk over the sand to the foot of the rock, then climb to the mussel.
export function starfishRoute(home, mussel, normal) {
  const foot = mussel.clone().addScaledVector(normal, 0.28);
  foot.y = home.y;
  const top = mussel.clone().addScaledVector(normal, 0.13);
  const walk = home.distanceTo(foot);
  return { home, foot, top, normal, walk, length: walk + foot.distanceTo(top) };
}
const climbing = new Quaternion();
export function placeOnRoute(f, route, travelled) {
  if (travelled <= route.walk) {
    f.position.lerpVectors(route.home, route.foot, travelled / route.walk);
    f.pose.copy(flat);
    return;
  }
  const climb = (travelled - route.walk) / (route.length - route.walk);
  f.position.lerpVectors(route.foot, route.top, climb);
  climbing.setFromUnitVectors(up, route.normal);
  f.pose.slerpQuaternions(flat, climbing, smoothstep(climb, 0, 0.35));
}

// Advance one ledge. Mussel 0 is the journal's specimen and is never eaten.
// Returns true on the frame that a mussel is finished.
export function feed(state, dt, f, mussels, routes) {
  for (const [k, wait] of state.eaten) {
    if (wait <= dt) state.eaten.delete(k);
    else state.eaten.set(k, wait - dt);
  }
  // A net or bullet interrupts the meal, and the starfish starts over.
  if (f.meal || (state.stage !== "rest" && mussels[state.target]?.meal))
    Object.assign(state, { stage: "rest", time: 0 });
  state.time += dt;
  const route = routes[state.target];
  f.eating = undefined;
  if (state.stage === "rest") {
    f.position.copy(f.home);
    f.pose.copy(flat);
    if (state.time < starfish.rest) return false;
    for (let n = 1; n < mussels.length; n++) {
      const k = 1 + ((state.target + n - 1) % (mussels.length - 1));
      if (state.eaten.has(k) || mussels[k].meal) continue;
      Object.assign(state, { stage: "approach", time: 0, target: k });
      break;
    }
    return false;
  }
  const travelled = state.time * starfish.speed;
  if (state.stage === "eat") {
    placeOnRoute(f, route, route.length);
    f.eating = starfish.mealMinutes * 60 - state.time;
    if (f.eating > 0) return false;
    f.eating = undefined;
    state.eaten.set(state.target, starfish.regrowMinutes * 60);
    Object.assign(state, { stage: "return", time: 0 });
    return true;
  }
  const back = state.stage === "return";
  placeOnRoute(
    f,
    route,
    back
      ? Math.max(0, route.length - travelled)
      : Math.min(route.length, travelled),
  );
  if (travelled >= route.length)
    Object.assign(state, { stage: back ? "rest" : "eat", time: 0 });
  return false;
}
export const seabedStar = SAND_Y + 0.01;
