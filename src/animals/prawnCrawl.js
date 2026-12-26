import * as T from "three";
import { balance } from "../config/balance.js";
import { localLedge, prawnLedge, SAND_Y } from "../world/caves.js";
import { ledgeFade, ledgeGeometry } from "../world/shelters.js";

// Common prawns live inside a rock ledge and walk on its walls and roof. Now and
// then one walks out over the sand to feed, and runs back in when it notices the
// diver. All six swim to the rock nearby when a moray moves in.
const { clamp, lerp, smoothstep, randFloat: random } = T.MathUtils;
const { PI, sin, cos } = Math;
const V = T.Vector3;
const FEET = 0.166; // How far the feet reach below the body, for size 1.
// How createShelters() places the rock on the sand.
const LIFT = 0.009,
  TALL = 0.92;

// The inside of the rock is a tunnel along Z. Its surface is measured once from
// the middle outwards: at every angle around the tunnel and every step along it.
// Angle 0 is the wall at +X, 90° the roof, 180° the other wall and 270° the sand.
const EYE = 0.18, // Height of the middle.
  FIRST = -0.5,
  LAST = 0.45,
  AROUND = 72,
  ALONG = 20;
let radii;
function measure() {
  const mesh = new T.Mesh(
    ledgeGeometry(),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
  );
  const ray = new T.Raycaster();
  radii = Array.from({ length: ALONG }, (_, k) =>
    Array.from({ length: AROUND }, (_, n) => {
      const a = (n * 2 * PI) / AROUND;
      ray.set(
        new V(0, EYE, lerp(FIRST, LAST, k / (ALONG - 1))),
        new V(cos(a), sin(a), 0),
      );
      const wall = ray.intersectObject(mesh)[0]?.distance ?? 0.7;
      return Math.min(wall, 0.7, sin(a) < 0 ? EYE / -sin(a) : 9);
    }),
  );
  mesh.geometry.dispose();
  // Feet bridge narrow dents in the stone instead of following them.
  for (let pass = 0; pass < 2; pass++)
    radii = radii.map((ring, k) =>
      ring.map((r, n) => {
        let sum = 0;
        for (const dk of [-1, 0, 1])
          for (const dn of [-1, 0, 1])
            sum +=
              radii[clamp(k + dk, 0, ALONG - 1)][(n + dn + AROUND) % AROUND];
        return Math.min(r, sum / 9);
      }),
    );
}
// A point on the inside of the rock, in the rock's own coordinates.
export function innerWall(a, z, out) {
  if (!radii) measure();
  const n = ((((a / (2 * PI)) % 1) + 1) % 1) * AROUND,
    k = clamp((z - FIRST) / (LAST - FIRST), 0, 1) * (ALONG - 1);
  const n0 = Math.floor(n) % AROUND,
    n1 = (n0 + 1) % AROUND,
    k0 = Math.min(ALONG - 2, Math.floor(k));
  const u = n - Math.floor(n);
  const r = lerp(
    lerp(radii[k0][n0], radii[k0][n1], u),
    lerp(radii[k0 + 1][n0], radii[k0 + 1][n1], u),
    k - k0,
  );
  return out.set(r * cos(a), EYE + r * sin(a), z);
}
const east = new V(),
  west = new V(),
  north = new V(),
  south = new V();
// The direction away from the wall, over about the length of a prawn's body.
function wallNormal(a, z, out) {
  innerWall(a + 0.16, z, east);
  innerWall(a - 0.16, z, west);
  innerWall(a, Math.min(LAST, z + 0.06), north);
  innerWall(a, Math.max(FIRST, z - 0.06), south);
  out.copy(east.sub(west)).cross(north.sub(south)).normalize();
  // Towards the middle of the tunnel.
  return out.x * -cos(a) + out.y * -sin(a) < 0 ? out.negate() : out;
}
function toWorld(v, rock, fade) {
  const s = rock.scale * fade,
    c = cos(rock.angle),
    d = sin(rock.angle);
  return v.set(
    rock.x + s * (v.x * c + v.z * d),
    SAND_Y + LIFT + TALL * fade * v.y,
    rock.z + s * (v.z * c - v.x * d),
  );
}
// Directions on a stretched rock need the opposite stretch.
function normalToWorld(v, rock) {
  const c = cos(rock.angle),
    d = sin(rock.angle),
    x = v.x / rock.scale,
    z = v.z / rock.scale;
  return v.set(x * c + z * d, v.y / TALL, z * c - x * d).normalize();
}

const place = new V(),
  aim = new V(),
  step = new V();
const DEG = PI / 180;
// A place on a wall, or sometimes on the roof, far from the other prawns.
function pickSpot(f, rock) {
  let best = null,
    most = -1;
  for (let n = 0; n < 5; n++) {
    const a =
      DEG *
      (Math.random() < 0.2
        ? random(50, 130)
        : Math.random() < 0.5
          ? random(-12, 35)
          : random(145, 192));
    const z = random(-0.42, 0.36);
    toWorld(innerWall(a, z, aim), rock, 1);
    let room = 1;
    for (const other of f.mates ?? [])
      if (other !== f) room = Math.min(room, aim.distanceTo(other.position));
    if (room > most) {
      most = room;
      best = { a, z };
    }
  }
  return best;
}
const nextTrip = () => random(...balance.prawns.trip);
function settle(f, rock) {
  f.crawl = {
    out: false,
    ...pickSpot(f, rock),
    goal: null,
    wait: random(0, 3),
    trip: nextTrip(),
  };
}
// Walk over the sand outside, where x and z are places beside the rock.
function moveOutside(f, c, rock, pace, dt, scared, tracked) {
  if (scared) c.home = true;
  const goal = c.home ? c.door : c.spot;
  const dx = goal.x - c.x,
    dz = goal.z - c.z,
    d = Math.hypot(dx, dz) * rock.scale,
    go = Math.min(d, pace * dt);
  if (d > 1e-4) {
    c.x += (dx * go) / d;
    c.z += (dz * go) / d;
  }
  if (d > go) return;
  if (c.home) {
    // Back inside, from the sand up the nearer wall.
    c.out = c.home = false;
    c.a = Math.atan2(-EYE, c.x);
    if (c.x < 0) c.a += 2 * PI;
    c.goal = pickSpot(f, rock);
    c.wait = 0;
    c.trip = nextTrip();
    return;
  }
  // Pick up food here, then take a few steps to the next bite.
  c.wait -= dt;
  if (tracked) c.meal = 1;
  if (c.wait > 0) return;
  c.wait = random(0.8, 2.2);
  if (--c.meal < 0) c.home = true;
  else
    c.spot = {
      x: clamp(c.x + random(-0.12, 0.12), -0.3, 0.3),
      z: Math.sign(c.z) * random(0.95, 1.2),
    };
}
function moveInside(f, c, rock, pace, dt, scared, tracked) {
  const mates = f.mates ?? [];
  c.trip -= dt;
  if (scared) {
    if (c.goal?.door) c.goal = null;
    c.trip = Math.max(c.trip, 2);
  } else if (
    !c.goal?.door &&
    (tracked ||
      (c.trip <= 0 &&
        mates.filter((o) => o !== f && (o.crawl?.out || o.crawl?.goal?.door))
          .length < balance.prawns.outside))
  ) {
    // Out through the nearer end, down one of the walls.
    const x = random(-0.2, 0.2),
      z = c.z < 0 ? FIRST : LAST;
    const a = Math.atan2(-EYE, x);
    c.goal = {
      a: cos(c.a) < 0 ? (x < 0 ? a : -PI / 2) + 2 * PI : x < 0 ? -PI / 2 : a,
      z,
      door: true,
    };
    c.wait = 0;
  }
  if (!c.goal) {
    if ((c.wait -= dt) > 0 && !scared) return;
    c.goal = pickSpot(f, rock);
  }
  const { goal } = c;
  let da = goal.a - c.a,
    dz = goal.z - c.z;
  // Measure the way on the stone, because the wall is nearer in some places.
  const size = Math.max(Math.abs(da), Math.abs(dz), 1e-6),
    bit = Math.min(1, 0.02 / size);
  toWorld(innerWall(c.a, c.z, place), rock, 1);
  toWorld(innerWall(c.a + da * bit, c.z + dz * bit, step), rock, 1);
  const length = step.distanceTo(place) / bit;
  const go = length < 1e-5 ? 1 : Math.min(1, (pace * dt) / length);
  // Two prawns do not walk through each other.
  if (!scared && go < 1) {
    step.sub(place);
    const blocked = mates.some(
      (o) =>
        o !== f &&
        aim.copy(o.position).sub(f.position).length() < balance.prawns.apart &&
        aim.dot(step) > 0,
    );
    if (blocked) {
      if ((c.blocked = (c.blocked ?? 0) + dt) < 0.5) return;
      c.blocked = 0;
      if (goal.door) c.trip = random(1, 4);
      c.goal = pickSpot(f, rock);
      return;
    }
  }
  c.a += da * go;
  c.z += dz * go;
  if (go < 1) return;
  c.goal = null;
  c.wait = random(...balance.prawns.pause);
  if (!goal.door) return;
  c.out = true;
  c.home = false;
  c.x = EYE / Math.tan(-c.a);
  c.door = { x: c.x, z: c.z };
  c.spot = {
    x: clamp(c.x + random(-0.1, 0.1), -0.3, 0.3),
    z: Math.sign(c.z) * random(0.95, 1.2),
  };
  c.meal = Math.round(random(...balance.prawns.bites));
}

// "calm" is true when nothing scares them, such as while the player is an animal.
export function crawlPrawn(f, dt, player, time, tracked, moray, calm) {
  const ledge = localLedge(player.x, player.z);
  const relocating = f.home.x !== ledge.x || f.home.z !== ledge.z;
  if (relocating) {
    f.home.set(ledge.x, SAND_Y + 0.1, ledge.z);
    f.crossing = 0;
    f.fleeing = false;
    f.crawl = null;
  }
  const second = prawnLedge(ledge);
  if (second && moray && !moray.meal) {
    const p = moray.position;
    const near = (rock) =>
      Math.hypot(p.x - rock.x, p.y - SAND_Y, p.z - rock.z) < 1.9;
    if (near(ledge)) f.fleeing = true;
    else if (near(second)) f.fleeing = false;
  }
  // Stay at the new shelter during the eel's hunting trips.
  f.crossing = clamp(f.crossing + (f.fleeing ? dt : -dt) * 0.52, 0, 1);
  const u = f.crossing,
    p = f.position;
  const { x: px, y: py, z: pz } = p;
  const rock = u > 0.5 ? second : ledge;
  f.up ??= new V(0, 1, 0);
  f.ahead ??= new V(-1, 0, 0);
  if (u > 0 && u < 1) {
    swimAcross(f, u, ledge, second, dt, time);
    f.crawl = null;
    f.onFoot = false;
    f.up.lerp(aim.set(0, 1, 0), 1 - Math.exp(-10 * dt)).normalize();
  } else {
    const fade = Math.max(
      0.2,
      ledgeFade(player.distanceTo(aim.set(rock.x, SAND_Y, rock.z))),
    );
    if (!f.crawl) {
      settle(f, rock);
      if (!relocating) {
        // Land on the sand under the rock and climb from there.
        const side = f.prawnSlot % 2 ? -1 : 1;
        f.crawl = {
          ...f.crawl,
          out: true,
          home: true,
          x: 0.1 * side,
          z: 0.4 * side,
          door: { x: 0.1 * side, z: 0.35 * side },
        };
      }
    }
    const c = f.crawl;
    const scared =
      !calm &&
      !tracked &&
      !relocating &&
      player.distanceTo(p) < balance.prawns.notice;
    const { walk, run } = balance.prawns;
    // Those already on the wall only stop feeding trips. They do not hurry.
    const pace = c.out
      ? scared
        ? run
        : tracked
          ? 3 * walk
          : walk
      : tracked
        ? 4 * walk
        : walk;
    if (c.out) moveOutside(f, c, rock, pace, dt, scared, tracked);
    else moveInside(f, c, rock, pace, dt, scared, tracked);
    if (c.out) {
      place.set(c.x, 0, c.z);
      aim.set(0, 1, 0);
    } else {
      innerWall(c.a, c.z, place);
      normalToWorld(wallNormal(c.a, c.z, aim), rock);
    }
    f.up.lerp(aim, relocating ? 1 : 1 - Math.exp(-7 * dt)).normalize();
    toWorld(place, rock, fade).addScaledVector(f.up, FEET * f.size);
    // After a swim or a fight with the net it returns quickly, not in one jump.
    const gap = p.distanceTo(place),
      reach = 1.3 * dt;
    if (relocating || gap <= reach) p.copy(place);
    else p.lerp(place, reach / gap);
    f.onFoot = gap <= reach + 0.03;
  }
  step.set(p.x - px, p.y - py, p.z - pz);
  f.speed = dt && !relocating ? step.length() / dt : 0;
  f.flex = f.onFoot && f.speed < 0.3 ? 0 : Math.min(1, f.speed * 0.8);
  // Face the way it walks, flat against the stone.
  if (relocating) f.ahead.set(random(-1, 1), random(-1, 1), random(-1, 1));
  else if (f.speed > 0.02)
    f.ahead.lerp(step.normalize(), 1 - Math.exp(-6 * dt));
  f.ahead.addScaledVector(f.up, -f.ahead.dot(f.up));
  if (f.ahead.lengthSq() < 1e-4) f.ahead.set(0.3, 0.2, 1).cross(f.up);
  f.ahead.normalize();
  f.heading = Math.atan2(f.ahead.z, -f.ahead.x);
  f.incline = 0;
  f.sheltered = Math.hypot(p.x - rock.x, p.z - rock.z) < 0.72 * rock.scale;
  const travel = smoothstep(u, 0.17, 0.83);
  const x = lerp(ledge.x, second?.x ?? ledge.x, travel),
    z = lerp(ledge.z, second?.z ?? ledge.z, travel);
  f.arrival = ledgeFade(Math.hypot(player.x - x, player.z - z));
}

// The journal shows one that is already feeding outside, on the diver's side.
export function feedOutside(f, player) {
  crawlPrawn(f, 0, player, 0, true, null, true);
  const rock = localLedge(player.x, player.z);
  const near =
    (player.x - rock.x) * sin(rock.angle) +
      (player.z - rock.z) * cos(rock.angle) <
    0
      ? -1
      : 1;
  f.fleeing = false;
  f.crossing = 0;
  // In front of the first rock, a starfish lies in the way to the middle.
  const x = -0.3,
    z = 1.15 * near;
  f.crawl = {
    ...f.crawl,
    out: true,
    home: false,
    x,
    z,
    spot: { x, z },
    door: { x: 0, z: near < 0 ? FIRST : LAST },
    wait: 1,
    meal: 2,
  };
  f.up.set(0, 1, 0);
  toWorld(f.position.set(x, 0, z), rock, 1).y += FEET * f.size;
}

// Slip out of the tunnel before crossing sideways around the stones.
function swimAcross(f, u, ledge, second, dt, time) {
  const slot = f.prawnSlot,
    side = slot % 2 ? -1 : 1,
    { angle } = ledge;
  const travel = smoothstep(u, 0.17, 0.83),
    clearance = smoothstep(Math.min(u, 1 - u), 0, 0.17);
  const scale = lerp(ledge.scale, second.scale, travel);
  const across = (Math.floor(slot / 2) - 1) * 0.174,
    along = side * (0.43 + 0.68 * clearance);
  step.set(
    lerp(ledge.x, second.x, travel) +
      scale * (across * cos(angle) + along * sin(angle)),
    SAND_Y + 0.1 + 0.22 * clearance + 0.02 * sin(time * 6 + slot),
    lerp(ledge.z, second.z, travel) +
      scale * (along * cos(angle) - across * sin(angle)),
  );
  // Quick, but never faster than a tail flick can push it.
  step.sub(f.position).multiplyScalar(1 - Math.exp(-12 * dt));
  f.position.add(step.clampLength(0, 8 * dt));
}

const side = new V(),
  back = new V(),
  basis = new T.Matrix4();
// The model faces -X.
export function standOnWall(model, f) {
  back.copy(f.ahead).negate();
  side.crossVectors(back, f.up).normalize();
  model.quaternion.setFromRotationMatrix(basis.makeBasis(back, f.up, side));
}
