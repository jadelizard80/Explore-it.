import { LINE_METRES } from "./line.js";
import {
  CRAB,
  SHRIMP,
  shellfish,
  FIRST_NEW,
  depths,
  species,
  zones,
} from "./catalog.js";
import { Vector3 as V, MathUtils } from "three";
import { createSwimmer, flee, moveFish } from "./behaviors.js";
const { randFloat: random, clamp, damp } = MathUtils;
export const sardine = 8;
const groupSize = 18;
// Keep one stable index per journal species. Additional fish have their own
// positions, temperaments and sizes but share the same journal entry.
export function population(positions, park = false) {
  const list = positions.map(createSwimmer);
  const firstSchool = list[sardine];
  firstSchool.goal.copy(firstSchool.position).add(new V(-3.1, 0.16, 0.34));
  firstSchool.decision = 4;
  if (park) list[7].home.y = list[7].position.y = -4.3;
  for (let row = 1; row <= 5; row++) {
    for (let i = 0; i < sardine; i++) {
      if (i === 7 && row > 2) continue;
      const [, y, , size] = positions[i];
      const side = (i + row) % 2 ? 1 : -1;
      const f = createSwimmer(
        [
          side * random(2.3, 7.4),
          park && i === 7 ? -4.4 : y + random(-1.5, 1.6),
          -random(6.8, LINE_METRES - 1),
          size * random(0.69, 1.07),
        ],
        i,
      );
      f.cruise *= random(0.73, 1.28);
      f.heading = random(-Math.PI, Math.PI);
      f.unlock = park ? 0 : [0, 0, 6, 14, 25, 40][row];
      list.push(f);
    }
  }
  for (let group = 0; group < 3; group++) {
    let lead = sardine;
    if (group) {
      lead = list.length;
      const f = createSwimmer([group === 1 ? 4 : -4, -5.8, -11, 0.39], sardine);
      f.unlock = park ? 0 : group * 13;
      list.push(f);
    }
    for (let j = 1; j < groupSize; j++) {
      const leader = list[lead];
      const f = createSwimmer(
        [...leader.position.toArray(), random(0.38, 0.49)],
        sardine,
      );
      f.leader = lead;
      f.unlock = leader.unlock;
      f.slot = new V(
        (j % 6) * 0.53 + random(-0.16, 0.16),
        Math.floor(j / 6) * 0.3 - 0.32 + random(-0.15, 0.15),
        random(-0.85, 0.85),
      );
      f.position.add(f.slot);
      list.push(f);
    }
  }
  for (let j = 1; j < 6; j++) {
    list.push(
      createSwimmer(
        [
          [0, -2.8, 4, -4, 2, -2][j],
          -7.88,
          -4.35 - 1.67 * j,
          0.9 + 0.15 * (j % 3),
        ],
        CRAB,
      ),
    );
  }
  for (let i = FIRST_NEW; i < positions.length; i++) {
    const f = list[i];
    if (shellfish(i)) {
      for (let j = 1; j < 6; j++) {
        const side = (j + i) % 2 ? 1 : -1;
        list.push(
          createSwimmer(
            [
              side * (1.3 + (j % 3)),
              f.home.y,
              -5 - j * 2.1,
              f.size * random(0.8, 1.12),
            ],
            i,
          ),
        );
      }
      continue;
    }
    if (park) f.home.y = f.position.y = -6.2 + Math.sin(i * 1.6) * 1.45;
    f.heading = Math.random() * Math.PI * 2;
    if (species[i][2] !== "Legendary") {
      const other = createSwimmer(
        [
          -f.position.x,
          -depths[zones[i]] + 0.85 * Math.cos(i),
          -f.position.z,
          f.size * 0.81,
        ],
        i,
      );
      other.unlock = park ? 0 : 8 + ((i * 11) % 62);
      if (park) other.home.y = other.position.y = -6.2 + 0.85 * Math.cos(i);
      other.heading = f.heading + Math.PI;
      list.push(other);
    }
  }
  return list;
}
export function placeAhead(f, player, yaw) {
  const ahead = random(9, LINE_METRES - 1),
    side = random(-6, 6);
  f.home.x = player.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side;
  f.home.z = player.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side;
  f.position.copy(f.home);
  f.arrival = 0;
  f.decision = 0;
}
export function swimInSchool(f, leader, time, dt, player, speed, park) {
  const slot = f.slot.clone();
  slot.y += 0.1 * Math.sin(time * 1.7 + slot.x * 4);
  slot.z += 0.21 * Math.cos(time + slot.y * 8);
  slot.applyAxisAngle(new V(0, 1, 0), leader.heading);
  const goal = leader.position.clone().add(slot);
  if (f.position.distanceTo(goal) > 7 || leader.arrival < 0.15) {
    f.position.copy(goal);
    f.heading = leader.heading;
    f.arrival = leader.arrival;
    f.panic = 0;
  }
  f.arrival = Math.min(1, f.arrival + dt * 1.9);
  if (!park && !f.panic && f.position.distanceTo(player) < 1.4 + speed * 0.42)
    flee(f, player);
  if (f.panic) {
    moveFish(f, dt, player, 0, 0, true, null);
    return;
  }
  const delta = goal.sub(f.position);
  const desired = delta
    .multiplyScalar(2.6)
    .addScaledVector(
      new V(-Math.cos(leader.heading), 0, Math.sin(leader.heading)),
      leader.speed,
    );
  const error = Math.atan2(desired.z, -desired.x) - f.heading;
  f.heading += clamp(
    Math.atan2(Math.sin(error), Math.cos(error)),
    -dt * 5,
    dt * 5,
  );
  f.speed = damp(f.speed, Math.min(2.7, desired.length()), 7, dt);
  f.incline = damp(
    f.incline,
    Math.atan2(desired.y, Math.hypot(desired.x, desired.z)),
    5,
    dt,
  );
  f.position.addScaledVector(
    new V(
      -Math.cos(f.heading) * Math.cos(f.incline),
      Math.sin(f.incline),
      Math.sin(f.heading) * Math.cos(f.incline),
    ),
    f.speed * dt,
  );
}
export function patrols() {
  return [
    [2, -5.8, -13],
    [-9, -7, -18],
    [3, -30, -16],
  ].map(([x, y, z], index) => ({
    index,
    position: new V(x, y, z),
    home: new V(x, y, z),
    heading: index === 1 ? Math.PI : 0,
    speed: 1.1,
    alert: 0,
    cooldown: 0,
    phase: 0,
    fade: 1,
  }));
}
export function patrol(s, player, yaw, dt) {
  const p = s.position;
  const along =
    (p.x - player.x) * Math.sin(yaw) - (p.z - player.z) * Math.cos(yaw);
  if (p.distanceTo(player) > 31 || along < -12) {
    const ahead = random(17, 25),
      side = random(-8, 8);
    s.home.x = player.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side;
    s.home.z = player.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side;
    p.copy(s.home);
    s.alert = 0;
    s.fade = 0;
  }
  s.fade = Math.min(1, s.fade + dt);
  s.phase += dt * 0.34;
  s.cooldown = Math.max(0, s.cooldown - dt);
  const distance = p.distanceTo(player);
  if (s.alert || (!s.cooldown && distance < 8.5)) s.alert += dt;
  if (s.alert && (distance > 11 || s.alert > 8)) {
    s.cooldown = 9;
    s.alert = 0;
  }
  const dest = s.alert
    ? player
    : s.home
        .clone()
        .add(
          new V(
            -4 * Math.sin(s.phase),
            0.54 * Math.sin(s.phase * 2),
            1.65 * Math.cos(s.phase),
          ),
        );
  const d = dest.clone().sub(p);
  const error = Math.atan2(d.z, -d.x) - s.heading;
  const turn = dt * (s.alert ? 2.35 : 1.15);
  s.heading += clamp(Math.atan2(Math.sin(error), Math.cos(error)), -turn, turn);
  s.speed = damp(s.speed, s.alert > 1 ? 2.9 : 1.16, 2.5, dt);
  s.pitch = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.48, 0.48);
  p.addScaledVector(
    new V(
      -Math.cos(s.heading) * Math.cos(s.pitch),
      Math.sin(s.pitch),
      Math.sin(s.heading) * Math.cos(s.pitch),
    ),
    dt * s.speed,
  );
  // A warning always precedes a forced retreat, even on a head-on sprint.
  return s.alert > 0.7 && p.distanceTo(player) < 1.85;
}

export function crawl(f, dt, player, yaw, time, id) {
  if (Math.hypot(f.home.x - player.x, f.home.z - player.z) > LINE_METRES + 3) {
    placeAhead(f, player, yaw);
  }
  f.arrival = Math.min(1, f.arrival + dt * 1.9);
  f.panic = Math.max(0, f.panic - dt);
  const angle = time * 0.69 + id * 1.93;
  const x = f.home.x + 0.6 * Math.sin(angle);
  f.position.x = damp(f.position.x, x, 4, dt);
  f.position.z = damp(f.position.z, f.home.z, 4, dt);
  f.position.y = f.home.y;
  f.speed = 0.4 * Math.abs(Math.cos(angle));
}
export function scheduleShark(travel = 0) {
  return { next: travel + (travel ? 120 : 65) + random(0, 45), active: null };
}
export function rareShark(schedule, travel, player, yaw, dt) {
  let s = schedule.active;
  if (!s && travel >= schedule.next) {
    s = patrols()[0];
    s.home.set(
      player.x + Math.sin(yaw) * 17,
      player.y + 0.4,
      player.z - Math.cos(yaw) * 17,
    );
    s.position.copy(s.home);
    s.heading = -yaw;
    s.fade = 0;
    s.remaining = 18;
    s.start = travel;
    schedule.active = s;
  }
  if (!s) return null;
  s.remaining -= dt;
  if (
    !s.alert &&
    (travel - s.start > 34 ||
      player.distanceTo(s.position) > 25 ||
      s.cooldown > 0)
  )
    s.remaining = Math.min(s.remaining, 1.5);
  if (s.remaining <= 0 && !s.alert) {
    Object.assign(schedule, scheduleShark(travel));
    return null;
  }
  return s;
}

// Spiny lobsters walk along the bottom. Cleaner shrimp hover and tail-flip.
export function forage(f, dt, player, yaw, time, id, park) {
  if (Math.hypot(f.home.x - player.x, f.home.z - player.z) > LINE_METRES + 3)
    placeAhead(f, player, yaw);
  f.arrival = Math.min(1, f.arrival + dt * 2);
  const shrimp = f.i === SHRIMP;
  const p = f.position,
    x = p.x,
    z = p.z;
  const a = time * (shrimp ? 1.1 : 0.43) + id * 2.3;
  if (!shrimp) {
    // Steer toward the next patch and slow between steps, without sliding sideways.
    const dx = f.home.x + 0.94 * Math.sin(a) - p.x;
    const dz = f.home.z + 0.56 * Math.cos(a) - p.z;
    const turn = Math.atan2(dz, -dx) - f.heading;
    f.heading += clamp(
      Math.atan2(Math.sin(turn), Math.cos(turn)),
      -dt * 1.9,
      dt * 1.9,
    );
    const step =
      dt *
      Math.min(0.32, Math.hypot(dx, dz)) *
      (0.55 + 0.45 * Math.cos(a * 3)) *
      Math.max(0, Math.cos(turn));
    p.x -= step * Math.cos(f.heading);
    p.z += step * Math.sin(f.heading);
  } else {
    f.panic = Math.max(0, f.panic - dt);
    if (!park && !f.panic && player.distanceTo(p) < 1.55) f.panic = 1.5;
    const burst = Math.max(0, Math.cos(a * 1.26)) ** 28;
    f.flex = Math.max(burst, Math.max(0, (f.panic - 1.22) / 0.28));
    const escape = Math.min(1, f.panic * 1.75);
    p.x = damp(
      p.x,
      f.home.x + 0.18 * Math.sin(a) + 0.28 * burst + 0.56 * escape,
      7,
      dt,
    );
    p.z = damp(p.z, f.home.z + 0.14 * Math.cos(a) - 0.4 * escape, 6, dt);
    p.y = f.home.y + 0.068 * Math.sin(a * 2) + 0.084 * burst;
    f.heading = damp(f.heading, 0.27 * Math.sin(a) + escape * 0.43, 3, dt);
    f.incline = 0.06 * Math.cos(a * 2) - burst * 0.2;
  }
  f.speed = Math.hypot(p.x - x, p.z - z) / Math.max(dt, 0.001);
}
