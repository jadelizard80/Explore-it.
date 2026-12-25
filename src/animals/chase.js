import { turnFromKelp } from "./predators.js";
import { MathUtils, Vector3 } from "three";
import { balance } from "../config/balance.js";
import { FLYINGFISH, MAHI, isAshore, species } from "../data/catalog.js";
import { isJelly } from "./jellies.js";
import { REACH, groundAt, nearestIsland, skirtIsland } from "../world/islands.js";

// Dolphinfish (mahi-mahi) drive flying fish along the surface while seabirds
// soar ahead and dive for whatever comes up. One hunt at a time passes the diver.
const { clamp, damp, smoothstep } = MathUtils;
const random = MathUtils.randFloat;
const numbers = balance.chase;
const PACE = 3.4; // Speed of the hunt along its path in m/s.
const DIVE = 2.4; // Seconds for one bird to stoop and climb back.

export function createChase() {
  return { active: false, wait: random(...numbers.first), time: 0 };
}
const free = (f) => !f.meal && !f.held;

function begin(c, school, player, yaw) {
  const fliers = school.filter((f) => f.i === FLYINGFISH && free(f)),
    hunters = school.filter((f) => f.i === MAHI && free(f)),
    birds = school.filter((f) => f.seabird && free(f));
  if (fliers.length < 2 || !hunters.length) return false;
  // Circle the diver, or the island when the diver is on or beside one.
  const island = nearestIsland(player.x, player.z);
  const ashore =
    Math.hypot(player.x - island.x, player.z - island.z) < REACH + 12;
  const turn = Math.random() < 0.5 ? 1 : -1;
  const centre = ashore ? island : player;
  // Bearings grow clockwise from north, like the compass. Start out of view.
  const bearing = ashore
    ? Math.atan2(player.x - island.x, island.z - player.z)
    : yaw;
  Object.assign(c, {
    active: true,
    time: 0,
    fliers,
    hunters,
    birds,
    turn,
    x: centre.x,
    z: centre.z,
    radius: ashore ? REACH + 4.5 : 9.5,
    start: bearing - turn * (ashore ? 0.9 : 2.2),
    nextBite: random(3.5, 5),
  });
  c.length = numbers.seconds;
  for (const f of [...fliers, ...hunters, ...birds]) {
    f.chase = true;
    f.panic = f.wary = 0;
    f.crack = null;
    f.dive = null;
  }
  birds.forEach((f, k) => {
    f.nextDive = 2.5 + 2.6 * k;
    where(c, f.position, lead(c, birds, f) + 0.5, 3, 7);
  });
  return true;
}
function where(c, out, ahead, outward, y) {
  const a = c.start + c.turn * ((c.time * PACE) / c.radius + ahead);
  const r = c.radius + outward;
  return out.set(c.x + r * Math.sin(a), y, c.z - r * Math.cos(a));
}
const lead = (c, group, f) => 0.95 + 0.16 * group.indexOf(f);

export function release(f) {
  f.chase = false;
  f.dive = null;
  if (f.seabird) return;
  f.position.y = Math.min(f.position.y, -0.8);
  f.home.x = f.position.x;
  f.home.z = f.position.z;
  f.goal.copy(f.position);
  f.incline = 0;
  f.decision = 0;
}
export function endChase(c) {
  if (c.active)
    for (const f of [...c.fliers, ...c.hunters, ...c.birds]) release(f);
  Object.assign(c, { active: false, wait: random(...numbers.every) });
}

const to = new Vector3();
function steer(f, dt, speed) {
  const p = f.position;
  to.sub(p);
  const far = to.length();
  // Anything left behind by a long trip rejoins out of sight of the reef.
  const step = far > 30 ? far : Math.min(far, speed * dt);
  if (far > 1e-4) p.addScaledVector(to, step / far);
  if (!f.seabird) skirtIsland(p, 0.4);
  if (step < 1e-4) return;
  const heading = Math.atan2(to.z, -to.x) - f.heading;
  f.heading += clamp(
    Math.atan2(Math.sin(heading), Math.cos(heading)),
    -6 * dt,
    6 * dt,
  );
  f.incline = damp(
    f.incline,
    clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.9, 0.9),
    9,
    dt,
  );
  f.speed = step / dt;
}
// Depth of a flying fish: a short swim, then a long glide above the waves.
export function glide(time, k) {
  const cycle = (time + k * 0.83) % 4.4;
  if (cycle < 1.9) return -0.7 - 0.25 * Math.sin((Math.PI * cycle) / 1.9);
  const u = (cycle - 1.9) / 2.5;
  return -0.7 + (1.7 + 0.12 * (k % 4)) * Math.sin(Math.PI * u) ** 0.7;
}
function leap(time, k) {
  const cycle = (time + k * 2.3) % 5;
  const swim = -1.5 + 0.2 * Math.sin(time * 1.9 + k);
  if (cycle < 3.9) return swim;
  return swim + 2.3 * Math.sin(Math.PI * ((cycle - 3.9) / 1.1));
}

function eat(prey, eater) {
  prey.meal = {
    mouth: eater.position, // Follow the eater while swallowing.
    elapsed: 0,
    by: species[eater.i][0],
  };
  if (prey.chase) release(prey);
}
// Birds prefer flying fish, but also take small fish near the surface.
export function choosePrey(c, f, school) {
  const near = (o, reach) => f.position.distanceTo(o.position) < reach;
  const flying = c.fliers.filter((o) => o.chase && free(o) && near(o, 14));
  const others = school.filter(
    (o) =>
      !o.chase &&
      free(o) &&
      o.arrival >= 1 &&
      !o.unlock &&
      o.position.y > -numbers.birdDepth &&
      o.position.y < 0 &&
      !isAshore(o.i) &&
      !isJelly(o.i) &&
      !o.snare &&
      species[o.i][4] <= 35 &&
      near(o, 13) &&
      groundAt(o.position.x, o.position.z) === -Infinity,
  );
  const pool =
    others.length && (!flying.length || Math.random() < 0.4) ? others : flying;
  return pool[Math.floor(Math.random() * pool.length)];
}

// Moves everything in the hunt. The caller draws the animals. Returns nothing;
// eaten fish get a "meal", like every other hunt on the reef.
export function moveChase(c, school, player, yaw, dt, allowed) {
  if (!allowed) {
    if (c.active) endChase(c);
    return;
  }
  if (!c.active) {
    c.wait -= dt;
    if (c.wait <= 0 && !begin(c, school, player, yaw)) c.wait = 5;
    return;
  }
  c.time += dt;
  const { time } = c;
  if (
    time > c.length ||
    Math.hypot(player.x - c.x, player.z - c.z) > c.radius + 26
  ) {
    endChase(c);
    return;
  }
  c.fliers.forEach((f, k) => {
    if (!f.chase || !free(f)) return;
    const row = 0.09 * k + 0.05 * Math.sin(k * 5);
    where(c, to, row, 1.5 * Math.sin(k * 2.4), glide(time, k));
    steer(f, dt, 8);
  });
  c.hunters.forEach((f, k) => {
    if (!f.chase || !free(f)) return;
    where(c, to, -0.3 - 0.14 * k, k % 2 ? 0.9 : -0.7, leap(time, k));
    steer(f, dt, 8);
    if (turnFromKelp(f, player)) release(f);
  });
  if (time > c.nextBite) {
    // The closest hunter takes the last fish that is back in the water.
    const hunter = c.hunters.find((f) => f.chase && free(f));
    const prey = c.fliers.find(
      (f) => f.chase && free(f) && f.position.y < 0 && f.position.y > -2,
    );
    if (hunter && prey && hunter.position.distanceTo(prey.position) < 5) {
      eat(prey, hunter);
      c.nextBite = time + random(5, 7);
    }
  }
  for (const f of c.birds) {
    if (!f.chase || !free(f)) continue;
    const k = c.birds.indexOf(f);
    if (!f.dive && time > f.nextDive) {
      const prey = time < c.length - DIVE && choosePrey(c, f, school);
      if (prey) f.dive = { prey, time: 0, from: f.position.clone() };
      else f.nextDive = time + 1;
    }
    const height = 4.6 + 1.1 * k + 0.5 * Math.sin(time + k * 2);
    where(
      c,
      to,
      lead(c, c.birds, f),
      1.8 * Math.sin(k * 2 + time * 0.5),
      height,
    );
    if (f.dive) {
      const d = f.dive;
      d.time += dt;
      const half = DIVE / 2;
      if (d.time < half) {
        const u = smoothstep(d.time, 0, half);
        if (!d.prey.meal) d.target = d.prey.position.clone();
        to.lerpVectors(d.from, d.target, u);
        steer(f, dt, 16);
        if (f.position.distanceTo(d.prey.position) < 0.5 && !d.prey.meal) {
          eat(d.prey, f);
          d.time = half;
        }
        continue;
      }
      if (!d.prey.meal && f.position.distanceTo(d.prey.position) < 1.2)
        eat(d.prey, f);
      if (d.time > DIVE) {
        f.dive = null;
        f.nextDive = time + random(4, 6);
      }
    }
    steer(f, dt, f.dive ? 7 : 6);
  }
}
