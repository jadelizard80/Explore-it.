import { MathUtils, Vector3 } from "three";
import { DOLPHIN, HUMPBACK, WHALE_SHARK } from "../data/catalog.js";
import { balance } from "../config/balance.js";
import { localBoulder, SAND_Y } from "../world/caves.js";
import { nearestIsland, REACH } from "../world/islands.js";

// Dolphins, whales and whale sharks swim in from the haze, pass the diver and leave again.
// The pod follows one moving point, and each animal keeps a place around it.
const { clamp, damp, randFloat } = MathUtils;
const { sin, cos, atan2, hypot, PI } = Math;
const ARRIVE = 36, // Hidden by the haze.
  LEAVE = 52;

// As big as a whale. The whale shark is a fish, but it moves like one of them.
export const isWhale = (i) => i === HUMPBACK || i === WHALE_SHARK;
export const inPod = (i) => i === DOLPHIN || isWhale(i);

export function createPods(school) {
  return [
    [DOLPHIN, balance.dolphins],
    [HUMPBACK, balance.whales],
    [WHALE_SHARK, balance.whaleSharks],
  ].map(([id, style]) => ({
    id,
    style,
    members: school.filter((f) => f.i === id),
    point: new Vector3(),
    heading: 0,
    time: 0,
    fright: 0,
    circling: 0,
    here: false,
    next: randFloat(...style.first),
  }));
}
// Places in the group: a leader, then pairs further and further back.
function place(pod, n, out) {
  const row = Math.ceil(n / 2),
    side = n % 2 ? -1 : 1,
    { gap } = pod.style;
  const back = row * gap * 0.9 + 0.3 * sin(pod.time * 0.7 + n * 2),
    across = n ? side * row * gap : 0;
  const c = cos(pod.heading),
    s = sin(pod.heading);
  return out.set(
    pod.point.x + back * c + across * s,
    pod.point.y,
    pod.point.z - back * s + across * c,
  );
}
// Mostly level, with a climb to the surface for air once in every "breath".
// The members take turns.
const airTurn = (pod, n) =>
  Math.max(0, sin((2 * PI * pod.time) / pod.style.breath - n * 0.9)) ** 5;
function level(pod, n) {
  const { depth, rise } = pod.style;
  return -depth + (depth - rise) * airTurn(pod, n);
}
// Blow once per climb, as soon as the blowhole is out of the water.
function breathe(pod, f, n, onBlow) {
  if (!pod.style.spout) return; // Fish breathe water.
  const turn = airTurn(pod, n);
  if (turn < 0.1) f.blown = false;
  if (f.blown || turn < 0.8 || f.position.y < -pod.style.rise - 0.25) return;
  f.blown = true;
  const ahead = 0.34 * f.size * cos(f.incline);
  onBlow?.(
    f.position.x - ahead * cos(f.heading),
    f.position.z + ahead * sin(f.heading),
    pod.style.spout,
  );
}
function depart(pod, travel) {
  pod.here = false;
  pod.next = travel + randFloat(...pod.style.every);
  pod.fright = 0;
  for (const f of pod.members) f.absent = true;
}
function arrive(pod, player, yaw) {
  const { point, style } = pod;
  const side = Math.random() < 0.5 ? -1 : 1;
  const a = yaw + randFloat(-0.35, 0.35);
  point.set(player.x + ARRIVE * sin(a), 0, player.z - ARRIVE * cos(a));
  // Aim beside the diver instead of straight at them.
  const x = player.x + side * style.keepAway * 1.2 * cos(a) - point.x,
    z = player.z + side * style.keepAway * 1.2 * sin(a) - point.z;
  pod.heading = atan2(z, -x);
  pod.here = true;
  pod.fright = 0;
  pod.circling = randFloat(...style.circle);
  pod.side = 0;
  // Take the first breath in view, about 12 m before reaching the diver.
  pod.time = style.breath / 4 - (ARRIVE - 12) / style.speed;
  avoid(pod, pod.heading, style.reach);
  pod.members.forEach((f, n) => {
    f.absent = false;
    f.panic = 0;
    f.arrival = 1;
    f.incline = 0;
    f.heading = pod.heading;
    place(pod, n, f.position).y = level(pod, n);
  });
}
const angle = (a) => atan2(sin(a), cos(a));

// Turn away from giant rocks and islands well before reaching them.
function avoid(pod, wanted, reach) {
  const { point } = pod;
  const obstacles = [];
  const ahead = reach + 4;
  const front = localBoulder(
    point.x - ahead * cos(pod.heading),
    point.z + ahead * sin(pod.heading),
  );
  for (const rock of new Set([localBoulder(point.x, point.z), front]))
    if (rock) obstacles.push([rock, rock.radius]);
  const island = nearestIsland(point.x, point.z);
  obstacles.push([island, REACH]);
  for (const [{ x, z }, radius] of obstacles) {
    const dx = x - point.x,
      dz = z - point.z,
      d = hypot(dx, dz),
      edge = radius + reach;
    if (d > edge + ahead) continue;
    const bearing = atan2(dz, -dx),
      off = angle(wanted - bearing);
    const clear = d <= edge ? PI / 2 : Math.asin(Math.min(1, edge / d));
    if (Math.abs(off) < clear) wanted = bearing + (off < 0 ? -clear : clear);
    // Never closer than the edge, even when something else is in the way.
    if (d < edge && d) {
      point.x = x - (dx / d) * edge;
      point.z = z - (dz / d) * edge;
    }
  }
  return wanted;
}

function steer(pod, player, dt) {
  const { point, style } = pod;
  const dx = player.x - point.x,
    dz = player.z - point.z,
    d = hypot(dx, dz);
  const toDiver = atan2(dz, -dx);
  let wanted = pod.heading;
  if (pod.fright || d < style.keepAway) {
    wanted = toDiver + PI;
  } else if (pod.circling > 0 && d < style.keepAway * 2.6) {
    // Swim around the diver, closing in when far and easing out when near.
    // Go round the way it is already heading, so it never turns through them.
    pod.side ||= angle(pod.heading - toDiver) < 0 ? -1 : 1;
    pod.circling -= dt;
    const drift = clamp((d - style.keepAway * 1.5) * 0.25, -0.7, 0.7);
    wanted = toDiver + pod.side * (PI / 2 - drift);
  }
  wanted = avoid(pod, wanted, style.reach);
  const turn = style.turn * (pod.fright ? 1.8 : 1) * dt;
  pod.heading += clamp(angle(wanted - pod.heading), -turn, turn);
  const speed = style.speed * (pod.fright ? style.dash : 1);
  pod.speed = damp(pod.speed ?? speed, speed, 2.5, dt);
  point.x -= pod.speed * dt * cos(pod.heading);
  point.z += pod.speed * dt * sin(pod.heading);
}

const goal = new Vector3();
const step = new Vector3();
function follow(pod, f, n, dt) {
  place(pod, n, goal).y = level(pod, n);
  step.copy(goal).sub(f.position);
  const distance = step.length();
  // A straggler catches up without a jump.
  const most = (pod.speed + 2.2) * dt;
  step.multiplyScalar(Math.min(1, 6 * dt, distance ? most / distance : 1));
  // Always make some headway, so the body faces the way it swims.
  const flat = hypot(step.x, step.z);
  const limit = 1.6 * pod.style.turn * dt;
  if (flat > 0.2 * pod.speed * dt)
    f.heading += clamp(
      angle(atan2(step.z, -step.x) - f.heading),
      -limit,
      limit,
    );
  f.incline = damp(
    f.incline,
    clamp(atan2(step.y, Math.max(flat, 0.001)), -0.6, 0.6),
    3,
    dt,
  );
  f.position.add(step);
  f.position.y = clamp(f.position.y, SAND_Y + 1, -pod.style.rise);
  f.speed = dt ? step.length() / dt : 0;
}

export function movePods(pods, player, yaw, travel, dt, park = false, onBlow) {
  for (const pod of pods) {
    if (!pod.members.length) continue;
    pod.time += dt;
    // An animal held for the journal or by the net keeps the pod with it.
    const n = pod.members.findIndex((f) => f.held);
    if (n >= 0) {
      const held = pod.members[n];
      pod.heading = held.heading;
      pod.point.copy(held.position).setY(0);
      place(pod, n, goal);
      pod.point.multiplyScalar(2).sub(goal).setY(0);
      if (!pod.here) {
        pod.here = true;
        pod.circling = randFloat(...pod.style.circle);
        pod.members.forEach((f, k) => {
          f.absent = false;
          if (f !== held) place(pod, k, f.position).y = held.position.y;
          f.heading = held.heading;
        });
      }
      // Start level again, and come up for air soon after.
      pod.time = 0;
      pod.side = 0;
      pod.fright = 0;
      continue;
    }
    if (pod.here) {
      const away = hypot(pod.point.x - player.x, pod.point.z - player.z);
      if (away > LEAVE || pod.members.every((f) => f.absent || f.meal))
        depart(pod, travel);
    }
    if (!pod.here) {
      if (!park && travel < pod.next) continue;
      if (pod.members.some((f) => f.meal)) continue;
      arrive(pod, player, yaw);
    }
    // A shot or a net that slips off frightens the whole pod.
    if (pod.members.some((f) => f.panic > 0)) {
      pod.fright = 4;
      for (const f of pod.members) f.panic = 0;
    }
    pod.fright = Math.max(0, pod.fright - dt);
    steer(pod, player, dt);
    pod.members.forEach((f, k) => {
      if (f.meal || f.absent) return;
      follow(pod, f, k, dt);
      breathe(pod, f, k, onBlow);
    });
  }
}

// Whales are solid. Returns how far to push a diver who swims into one.
export function whaleContact(f, player, out) {
  const half = 0.3 * f.size;
  const ax = -cos(f.heading) * cos(f.incline),
    ay = sin(f.incline),
    az = sin(f.heading) * cos(f.incline);
  out.copy(player).sub(f.position);
  const along = clamp(out.x * ax + out.y * ay + out.z * az, -half, half);
  out.x -= along * ax;
  out.y -= along * ay;
  out.z -= along * az;
  const d = out.length(),
    room = f.girth + 0.45;
  if (d >= room) return null;
  if (d < 0.001) out.set(-az, 0, ax);
  return out.normalize().multiplyScalar(room - d);
}
