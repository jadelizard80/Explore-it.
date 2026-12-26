import { MathUtils, Vector3 } from "three";
import { CRYSTAL, MOON, balance } from "../config/balance.js";
import { hash } from "../world/plantTiles.js";
import { REACH, nearestIsland } from "../world/islands.js";
import { jellies } from "./jellies.js";

// A jellyfish bloom: a drifting patch of moon and crystal jellies. As in the
// sea, the current gathers them into a long streak. Each one pulses upwards,
// then stops and sinks with its tentacles spread to catch plankton. They come
// up at night. Young fish shelter under the bells and batfish come to feed.
const { clamp, damp, lerp, randFloat, smoothstep } = MathUtils;
const { sin, cos, hypot, PI } = Math;
const numbers = balance.bloom;
export const BATFISH = 44;
const ARRIVE = 30, // Hidden by the haze.
  LEAVE = 48;
const STRETCH = 1.7; // Length of the streak compared with its width.
export const PLANKTON = 420,
  FRY = 36;

export const canBloom = (id) => id === MOON || id === CRYSTAL;

export function addBloom(list, create) {
  for (let n = 0; n < numbers.moons + numbers.crystals; n++) {
    const i = n < numbers.moons ? MOON : CRYSTAL;
    const [x, y, z, size] = jellies.find((j) => j.id === i).spawn;
    const f = create([x, y, z, size * lerp(0.55, 1.15, hash(n, 4, 61))], i);
    f.bloom = n;
    f.absent = true;
    list.push(f);
  }
}

export function createBloom(school) {
  return {
    members: school.filter((f) => f.bloom !== undefined),
    batfish: school.filter((f) => f.i === BATFISH),
    here: false,
    center: new Vector3(),
    angle: 0, // Direction of the current.
    layer: 0, // 0 by day, 1 at night.
    meal: 0,
    plankton: Array.from({ length: PLANKTON }, () => new Vector3()),
    eaten: 0,
    fry: Array.from({ length: FRY }, (_, n) => ({
      position: new Vector3(),
      heading: 0,
      phase: n * 2.4,
      host: null,
    })),
  };
}

// Highest and lowest point of the swimming cycle.
const band = (b) => [lerp(-2.4, -1, b.layer), lerp(-6.4, -4.2, b.layer)];

function scatterPoint(b, out, a, r, y) {
  const along = r * STRETCH * cos(a),
    across = r * sin(a);
  return out.set(
    b.center.x + along * cos(b.angle) - across * sin(b.angle),
    y,
    b.center.z + along * sin(b.angle) + across * cos(b.angle),
  );
}

// Bring the patch to a place. The members fill it densely in the middle.
export function gather(b, x, z, night = false) {
  b.here = true;
  b.center.set(x, 0, z);
  b.angle = randFloat(0, 2 * PI);
  b.layer = +night;
  b.meal = randFloat(...numbers.meals);
  const [top, bottom] = band(b);
  for (const [n, f] of b.members.entries()) {
    // Mix both species through the whole patch.
    const spot = { a: n * 2.39996, r: numbers.radius * hash(n, 7, 62) ** 0.7 };
    scatterPoint(b, f.position, spot.a, spot.r, randFloat(bottom, top));
    Object.assign(f, {
      absent: false,
      meal: null,
      hp: undefined,
      touching: false,
      spot,
      rising: hash(n, 8, 62) < 0.5,
      beat: 6 * hash(n, 9, 62),
      lift: 0,
      squeeze: 0,
      glow: 0,
      lean: 0,
      push: new Vector3(),
      heading: 6.3 * hash(n, 10, 62),
      eatenPlankton: 0,
    });
    f.home.copy(f.position);
  }
  for (const p of b.plankton) scatterPlankton(b, p);
  const hosts = b.members.filter((f) => f.i === MOON);
  for (const [n, fry] of b.fry.entries()) {
    fry.host = hosts[(Math.floor(n / 4) * 3) % hosts.length];
    fry.position.copy(fry.host.position);
  }
  // Batfish follow blooms to eat them.
  for (const [n, f] of b.batfish.entries()) {
    if (f.held || f.meal || n > 2) continue;
    scatterPoint(b, f.position, n * 2 + 1, numbers.radius * 0.8, -4);
    f.home.copy(f.position);
    f.goal.copy(f.home);
    f.arrival = f.decision = f.panic = f.wary = 0;
    f.unlock = 0;
    f.passPoint = f.returnTrip = null;
  }
}
function scatterPlankton(b, p) {
  const [top, bottom] = band(b);
  scatterPoint(b, p, randFloat(0, 2 * PI),
    1.15 * numbers.radius * Math.sqrt(Math.random()),
    randFloat(bottom - 0.4, top + 0.6));
}
export function disperse(b) {
  b.here = false;
  for (const f of b.members) f.absent = true;
}

const away = new Vector3();
function swim(b, f, player, dt) {
  const moon = f.i === MOON;
  const [top, bottom] = band(b);
  if (f.rising && f.position.y > top - 0.5 * hash(f.bloom, 3, 63)) f.rising = false;
  else if (!f.rising && f.position.y < bottom + 0.8 * hash(f.bloom, 5, 63))
    f.rising = true;
  // The bell closes quickly and opens slowly. Only closing pushes it along.
  const rate = moon ? 0.55 : 0.8;
  if (f.rising || f.beat % 1 > 0.05) f.beat += rate * dt;
  const u = f.beat % 1;
  f.squeeze = u < 0.28 ? smoothstep(u, 0, 0.28) : 1 - smoothstep(u, 0.28, 1);
  const thrust = f.rising && u < 0.28 ? 1.5 : 0;
  f.lift += dt * (thrust - 1.5 * (f.lift + (f.rising ? 0 : 0.1)));
  f.position.y = clamp(f.position.y + f.lift * dt, bottom - 0.6, -0.4);
  // It leans into its path, then tips back while it sinks.
  f.lean = damp(f.lean, f.rising ? 0.16 : 0.42, 0.7, dt);
  f.heading += 0.05 * sin(b.time * 0.3 + f.bloom) * dt;
  // Jellies cannot dodge a diver. The water pushes them aside, and crystal
  // jellies answer a touch with green light.
  away.subVectors(f.position, player);
  const d = away.length();
  const touch = 0.75 + 0.5 * f.size;
  if (d < touch && d > 0) {
    f.push.addScaledVector(away, ((touch - d) * 5 * dt) / d);
    f.glow = 1;
  }
  f.glow = Math.max(0, f.glow - 0.45 * dt);
  f.push.multiplyScalar(Math.exp(-1.1 * dt));
  // Converging water slowly carries it back to its place in the streak.
  scatterPoint(b, away, f.spot.a + 0.12 * sin(b.time * 0.07 + f.bloom),
    f.spot.r, f.position.y);
  const back = 1 - Math.exp(-0.25 * dt);
  f.position.x += (away.x - f.position.x) * back + f.push.x * dt;
  f.position.y += f.push.y * dt;
  f.position.z += (away.z - f.position.z) * back + f.push.z * dt;
  f.home.copy(f.position);
}

// Copepods hop about. One that touches a jelly's tentacles is eaten, so the
// water around the bells clears.
function feed(b, dt) {
  const turn = (b.turn = ((b.turn ?? 0) + 1) % 4);
  for (let n = 0; n < b.plankton.length; n++) {
    const p = b.plankton[n];
    const hop = Math.max(0, sin(b.time * 1.3 + n * 1.7)) ** 12;
    p.x += (0.05 * sin(b.time * 0.4 + n) + 0.5 * hop * sin(n * 5)) * dt;
    p.y += (0.4 * hop - 0.022) * dt;
    p.z += (0.05 * cos(b.time * 0.5 + n) + 0.5 * hop * cos(n * 5)) * dt;
    if (n % 4 !== turn) continue;
    for (const f of b.members) {
      if (f.absent || f.meal) continue;
      const below = f.position.y - p.y,
        reach = 0.55 * f.size;
      if (
        below < -0.2 * f.size ||
        below > f.size ||
        hypot(p.x - f.position.x, p.z - f.position.z) > reach
      )
        continue;
      f.eatenPlankton++;
      b.eaten++;
      scatterPlankton(b, p);
      break;
    }
  }
}

// Young fish circle below a bell and crowd between its arms near danger.
function shelter(b, player, dt, calm) {
  const shown = b.members.filter((f) => f.i === MOON && !f.absent && !f.meal && !f.held);
  for (const [n, fry] of b.fry.entries()) {
    if (!shown.includes(fry.host)) fry.host = shown[(n * 7) % shown.length];
    if (!fry.host) continue;
    const { position: h, size } = fry.host;
    const scared = calm ? 0 : 1 - smoothstep(player.distanceTo(h), 1.6, 3.4);
    fry.phase += dt * lerp(0.9, 2.6, scared);
    const r = size * lerp(1.15, 0.32, scared) * (0.8 + 0.3 * hash(n, 2, 64));
    const x = h.x + r * cos(fry.phase),
      y = h.y - size * lerp(0.75, 0.3, scared) + 0.05 * sin(2 * fry.phase + n),
      z = h.z + r * sin(fry.phase);
    const follow = 1 - Math.exp(-5 * dt);
    const p = fry.position;
    p.set(p.x + (x - p.x) * follow, p.y + (y - p.y) * follow, p.z + (z - p.z) * follow);
    fry.heading = Math.atan2(cos(fry.phase), sin(fry.phase));
  }
}

const exposed = (f) =>
  !f.meal && !f.held && !f.unlock && !f.panic && !f.wary && f.arrival >= 0.9;
// A batfish swims up to a jelly and eats it. Returns the jelly.
function graze(b, dt) {
  b.meal -= dt;
  for (const f of b.batfish)
    if (exposed(f) && f !== b.grazer?.fish && f.position.distanceTo(b.center) < 25) {
      // Between meals it stays around the patch.
      f.home.set(b.center.x, clamp(f.home.y, -6, -2.5), b.center.z);
    }
  if (b.grazer) {
    const { fish, jelly } = b.grazer;
    b.grazer.time -= dt;
    if (!exposed(fish) || jelly.absent || jelly.meal || jelly.held || b.grazer.time < 0) {
      b.grazer = null;
      return null;
    }
    fish.goal.copy(jelly.position);
    fish.home.copy(jelly.position);
    fish.decision = 1;
    const reach = 0.5 * fish.size + 0.4 * jelly.size;
    if (fish.position.distanceTo(jelly.position) > reach) return null;
    b.grazer = null;
    b.meal = randFloat(...numbers.meals);
    jelly.meal = { mouth: fish.position, elapsed: 0, by: "Orbicular Batfish" };
    return jelly;
  }
  if (b.meal > 0) return null;
  let nearest = 14;
  for (const fish of b.batfish) {
    if (!exposed(fish)) continue;
    for (const jelly of b.members) {
      if (jelly.absent || jelly.meal || jelly.held) continue;
      const d = fish.position.distanceTo(jelly.position);
      if (d >= nearest) continue;
      nearest = d;
      b.grazer = { fish, jelly, time: 25 };
    }
  }
  return null;
}

// "metres" counts the diver's whole journey, like the rare jelly encounters.
export function moveBloom(b, player, yaw, route, dt, night, active, calm = false) {
  if (!active) {
    if (b.here) disperse(b);
    return null;
  }
  b.time = (b.time ?? 0) + dt;
  if (!b.here) {
    route.bloom ??= numbers.every;
    if (route.metres < route.bloom || player.y > 0 || player.y < -7) return null;
    const x = player.x + sin(yaw) * ARRIVE,
      z = player.z - cos(yaw) * ARRIVE;
    // Blooms stay in open water. Try again a little further on.
    const island = nearestIsland(x, z);
    if (hypot(x - island.x, z - island.z) < REACH + 2 * numbers.radius) return null;
    route.bloom = route.metres + numbers.every;
    gather(b, x, z, night);
  }
  if (hypot(player.x - b.center.x, player.z - b.center.z) > LEAVE) {
    disperse(b);
    return null;
  }
  b.layer = damp(b.layer, +night, 0.08, dt);
  b.center.x += numbers.drift * cos(b.angle) * dt;
  b.center.z += numbers.drift * sin(b.angle) * dt;
  for (const f of b.members)
    if (!f.absent && !f.meal && !f.held) swim(b, f, player, dt);
  feed(b, dt);
  shelter(b, player, dt, calm);
  return graze(b, dt);
}
