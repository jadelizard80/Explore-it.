import * as T from "three";
import {
  HUMPBACK,
  SHARKSUCKER,
  WHALESUCKER,
  balance,
} from "../config/balance.js";
import { discOf } from "../models/suckerModel.js";

// Suckerfish hold on to a big host with the disc on their head. Sharksuckers
// ride on the sharks and whalesuckers on the humpback whale. They move with
// the skin below them, and now and then slide to another place on it.
const { clamp, degToRad, lerp, randFloat, randInt, smoothstep } = T.MathUtils;
const { sin, cos, max, sign, abs } = Math;
const V = T.Vector3;
const numbers = balance.suckers;
const GONE = 25; // Free suckerfish leave the reef at this distance, in metres.

export const isSucker = (id) => id === SHARKSUCKER || id === WHALESUCKER;

export const suckers = [
  {
    id: SHARKSUCKER,
    spawn: [2.4, -4.2, -9, 0.7],
    movement: [0.5, 2.4, 2.2, 1.1],
    entry: [
      "Live Sharksucker",
      "Echeneis naucrates",
      "Rare",
      "Warm seas around the world. Look for a slim, striped fish holding on to a shark with the sucker on its head. Use the 20 m net while the shark keeps its distance.",
      60,
      900,
    ],
  },
  {
    id: WHALESUCKER,
    spawn: [-2.4, -4, -9, 0.66],
    movement: [0.42, 2.2, 1.9, 1],
    entry: [
      "Whalesucker",
      "Remora australis",
      "Rare",
      "Open, warm oceans. Look for a blue-gray fish with a very long sucker on the sides and belly of a humpback whale. Aim the 20 m net at the fish, not at the whale.",
      40,
      500,
    ],
  },
];

// Places on the host: from and to along its body, and the angle around it in
// degrees. 0 is the belly, 90 the side facing +Z and 180 the back.
const places = {
  shark: [
    [0.0, 0.12, -72],
    [0.03, 0.15, 66],
    [-0.12, -0.02, -112],
  ],
  sixgill: [
    [0.0, 0.12, -62],
    [0.03, 0.15, 58],
    [-0.1, 0.0, -115],
  ],
  whale: [
    [0.0, 0.09, -74],
    [0.02, 0.11, 66],
    [0.06, 0.15, -28],
    [-0.04, 0.05, 128],
  ],
};
// How the host's own skin moves: the same waves as in its vertex shader.
export const sways = {
  shark: (x, phase, out) => {
    const u = x + 0.5;
    return out.set(
      0,
      0.008 * u * sin(u * 6 - phase),
      sin(phase - u * 5.4) * (0.005 + 0.127 * u * u),
    );
  },
  sixgill: (x, phase, out) => {
    const flex = smoothstep(x, -0.33, 0.55);
    return out.set(0, 0, (0.005 + 0.092 * flex * flex) * sin(phase - x * 6));
  },
  whale: (x, phase, out) => {
    const bend = smoothstep(x, -0.1, 0.5);
    return out.set(0, 0.06 * bend * bend * sin(phase - x * 4), 0);
  },
};
const kindOf = (host) =>
  host.i === HUMPBACK ? "whale" : host.sixgill ? "sixgill" : "shark";

// Each species keeps enough animals for the fullest host. The first one of
// each is the journal's own.
export function addSuckers(list, create, park = false) {
  for (const { id, spawn } of suckers) {
    const [, most] = id === SHARKSUCKER ? numbers.shark : numbers.whale;
    for (let slot = 0; slot < most; slot++) {
      const f = slot ? create(spawn, id) : list[id];
      f.rider = slot;
      if (slot) {
        f.size *= lerp(0.72, 0.94, (slot * 0.618) % 1);
        list.push(f);
      }
      // In the sanctuary a saved one swims on its own.
      f.free = park && !slot;
      f.absent = !f.free;
      if (f.free) f.position.y = f.home.y = f.goal.y = -5.8;
    }
  }
}

export function createSuckers(school, models) {
  return {
    models,
    groups: suckers.map(({ id }) => ({
      id,
      host: null,
      members: school.filter((f) => f.i === id),
    })),
  };
}

// Points on the skin along one place, in the host's own units. Rays leave
// from the middle of the body, so they meet the skin before any fin.
const tracks = new WeakMap();
const STEPS = 6;
export function tracksOf(model, kind) {
  if (tracks.has(model)) return tracks.get(model);
  model.updateMatrixWorld(true);
  const inverse = model.matrixWorld.clone().invert();
  const probes = [];
  const skin = new T.MeshBasicMaterial({ side: T.DoubleSide });
  model.traverse((part) => {
    if (!part.isMesh) return;
    const probe = new T.Mesh(part.geometry, skin);
    probe.matrixWorld.multiplyMatrices(inverse, part.matrixWorld);
    probes.push(probe);
  });
  const ray = new T.Raycaster();
  const result = places[kind].map(([from, to, degrees]) => {
    const a = degToRad(degrees),
      out = new V(0, -cos(a), sin(a));
    const at = (x, turn = 0) => {
      const way = new V(0, -cos(a + turn), sin(a + turn));
      ray.set(new V(x, -0.008, 0), way);
      const [hit] = ray.intersectObjects(probes, false);
      return hit?.point.clone() ?? way.multiplyScalar(0.05).setX(x);
    };
    return Array.from({ length: STEPS + 1 }, (_, n) => {
      const x = lerp(from, to, n / STEPS);
      // The slope between neighbouring points is smoother than one triangle.
      const normal = at(x + 0.03).sub(at(x - 0.03))
        .cross(at(x, 0.22).sub(at(x, -0.22))).normalize();
      if (normal.dot(out) < 0) normal.negate();
      return { point: at(x), normal };
    });
  });
  skin.dispose();
  tracks.set(model, result);
  return result;
}

// It lets go: when it is caught, shot at or frightened, or its host dies.
export function letGo(f) {
  if (!f.host) return;
  f.host.riders = max(0, f.host.riders - 1);
  f.host = null;
  f.free = true;
  f.home.copy(f.position);
  f.goal.copy(f.position);
  f.usualY = f.home.y;
  f.arrival = 1;
  f.decision = 0;
  f.passPoint = f.returnTrip = null;
}
function leave(f) {
  f.host = null;
  f.free = false;
  f.absent = true;
}

const idle = (f) => f.absent && !f.free && !f.meal && !f.held;
function board(group, host) {
  // Decide once for each host.
  host.riders ??= Math.random() < numbers.chance
    ? randInt(...(group.id === SHARKSUCKER ? numbers.shark : numbers.whale))
    : 0;
  const riders = group.members.filter(idle).slice(0, host.riders);
  for (const f of riders) {
    Object.assign(f, {
      host,
      absent: false,
      free: false,
      panic: 0,
      wary: 0,
      arrival: 1,
      hp: undefined,
      along: Math.random(),
      slide: Math.random(),
      rest: randFloat(...numbers.rest),
    });
  }
  host.riders = riders.length;
}

const point = new V(),
  normal = new V(),
  tail = new V(),
  wave = new V(),
  next = new V();
const side = new V(),
  frame = new T.Matrix4(),
  turn = new T.Quaternion(),
  tilt = new T.Quaternion(),
  euler = new T.Euler();
const Z = new V(0, 0, 1);

function ride(f, model, dt) {
  const { host } = f;
  const kind = kindOf(host);
  // Slide along the skin, then rest.
  f.rest -= dt;
  if (f.rest < 0) {
    f.rest = randFloat(...numbers.rest);
    f.slide = Math.random();
  }
  const step = f.slide - f.along;
  const moved = sign(step) * Math.min(abs(step), 0.35 * dt);
  f.along += moved;
  f.sliding = abs(step) > 0.01;
  const track = tracksOf(model, kind)[f.rider % places[kind].length];
  const u = clamp(f.along, 0, 1) * STEPS,
    n = Math.min(STEPS - 1, Math.floor(u));
  point.lerpVectors(track[n].point, track[n + 1].point, u - n);
  normal.lerpVectors(track[n].normal, track[n + 1].normal, u - n).normalize();
  // Follow the swimming host's skin, and turn with its slope.
  const phase = model.userData.phase.value;
  sways[kind](point.x, phase, wave);
  sways[kind](point.x + 0.04, phase, next).sub(wave).setX(0.04).normalize();
  point.add(wave);
  // Its back faces the host, and its tail points the same way.
  tail.copy(next).addScaledVector(normal, -next.dot(normal)).normalize();
  normal.negate();
  side.crossVectors(tail, normal);
  frame.makeBasis(tail, normal, side);
  turn.setFromRotationMatrix(frame);
  // The body hangs a little away from the skin behind the disc.
  tilt.setFromAxisAngle(Z, -0.07);
  turn.multiply(tilt);
  const incline = host.pitch ?? host.incline;
  tilt.setFromEuler(euler.set(0, host.heading, -incline, "YXZ"));
  f.grip ??= new T.Quaternion();
  f.grip.multiplyQuaternions(tilt, turn);
  const disc = discOf(f.i);
  f.position.copy(point).multiplyScalar(host.size).applyQuaternion(tilt);
  // The disc sinks slightly into the skin, so no gap shows.
  next.set(disc.x, disc.y - 0.006, 0).multiplyScalar(f.size).applyQuaternion(f.grip);
  f.position.add(host.position).sub(next);
  f.heading = host.heading;
  f.incline = incline;
}

// "shark" is the shark near the diver and "whale" the whale, or null.
export function moveSuckers(s, shark, whale, player, dt) {
  for (const group of s.groups) {
    const host = group.id === SHARKSUCKER ? shark : whale;
    if (group.host !== host) {
      const old = group.host;
      const died = old && (old.hp <= 0 || !!old.meal);
      for (const f of group.members)
        if (f.host) died ? letGo(f) : leave(f);
      // The same whale returns with other riders. A hidden shark keeps its own.
      if (old?.i === HUMPBACK) old.riders = undefined;
      group.host = host;
      if (host) board(group, host);
    }
    for (const f of group.members) {
      if (f.host && f.panic > 0) letGo(f);
      if (f.host) ride(f, s.models[kindOf(f.host)], dt);
      else if (f.free && !f.held && !f.meal && f.position.distanceTo(player) > GONE)
        leave(f);
    }
  }
}
