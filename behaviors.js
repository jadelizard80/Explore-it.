import { additions, styles } from "./fishGuide.js";
import { LINE_METRES } from "./line.js";
import { Vector3 as V, MathUtils } from "three";
const { clamp, damp } = MathUtils;
// Cruising speed, turn speed, home range, burst strength, bite duration.
const traits = [
  [0.17, 3.1, 0.7, 0.74, 1.05],
  [0.49, 1.8, 2.4, 1.12, 0.95],
  [0.34, 2.4, 1.45, 0.94, 1.1],
  [0.09, 2.2, 0.48, 0.7, 1.05],
  [0.57, 2.15, 2.8, 1.28, 0.88],
  [0.34, 2.6, 1.35, 1.04, 0.93],
  [0.61, 3.3, 2.1, 0.98, 1.02],
  [0.59, 0.95, 3.7, 1.5, 0.76],
  [0.84, 2.05, 3.45, 0.65, 0.74],
  [0.21, 2, 0.62, 0.64, 1.25],
];
const random = MathUtils.randFloat;
for (const [, , , length, , , style, rarity] of additions) {
  const [speed, turn, range, power, bite] = styles[style];
  const difficulty =
    rarity === "Legendary" ? 1.2 : rarity === "Precious" ? 1.08 : 1;
  traits.push([
    speed,
    turn,
    range,
    Math.min(1.5, power * difficulty + length * 0.0007),
    bite / difficulty,
  ]);
}
export function createSwimmer([x, y, z, size], i) {
  const [cruise, turn, range, power, window] = traits[i];
  const home = new V(x, y, z);
  return {
    i,
    size,
    cruise,
    turn,
    range,
    power,
    window,
    home,
    position: home.clone(),
    goal: home.clone(),
    heading: i % 2 ? Math.PI : 0,
    incline: 0,
    speed: cruise,
    panic: 0,
    arrival: 1,
    decision: 0,
  };
}
export function flee(f, player) {
  f.panic = random(1.6, 2.7);
  const away = f.position.clone().sub(player).normalize();
  away.y *= 0.3;
  f.goal.copy(f.position).addScaledVector(away, 3.2 * f.power);
  f.goal.x += random(-1.3, 1.3);
  f.decision = 0;
}
function roam(f) {
  const angle = random(0, 2 * Math.PI),
    r = random(0.4, 1) * f.range;
  f.goal.set(
    f.home.x + r * Math.cos(angle),
    f.home.y + random(-0.33, 0.33),
    f.home.z + r * Math.sin(angle),
  );
  f.decision = random(2.3, 5);
}
export function moveFish(f, dt, player, yaw, speed, park, lure) {
  const p = f.position;
  // Replenish distant waters outside the diver's view as they travel.
  const along =
    (p.x - player.x) * Math.sin(yaw) - (p.z - player.z) * Math.cos(yaw);
  const passed = speed > 0.5 && along < -3.5 - (f.i % 7) * 1.25;
  if (
    !lure &&
    (passed || Math.hypot(p.x - player.x, p.z - player.z) > LINE_METRES + 3)
  ) {
    const ahead = random(8.5, 13.5),
      side = random(-4.5, 4.5);
    f.home.x = player.x + ahead * Math.sin(yaw) + side * Math.cos(yaw);
    f.home.z = player.z - ahead * Math.cos(yaw) + side * Math.sin(yaw);
    p.copy(f.home);
    f.arrival = 0;
    f.decision = f.panic = 0;
  }
  f.arrival = Math.min(1, f.arrival + dt * 1.9);
  f.panic = Math.max(0, f.panic - dt);
  f.decision -= dt;
  const dist = p.distanceTo(player);
  if (!park && !lure && !f.panic && dist < 1.08 + 0.22 * f.size + 0.49 * speed)
    flee(f, player);
  if (!f.panic && !lure && (f.decision <= 0 || p.distanceTo(f.goal) < 0.17))
    roam(f);
  const delta = (lure || f.goal).clone().sub(p);
  const horizontal = Math.hypot(delta.x, delta.z);
  const error = Math.atan2(delta.z, -delta.x) - f.heading;
  const angle = Math.atan2(Math.sin(error), Math.cos(error));
  const turn = f.turn * (f.panic ? 1.9 : lure ? 1.55 : 1);
  f.heading += clamp(angle, -turn * dt, turn * dt);
  f.incline = damp(
    f.incline,
    clamp(Math.atan2(delta.y, horizontal), -0.68, 0.68),
    4,
    dt,
  );
  const distance = delta.length();
  const gait = f.panic
    ? 2.55 * f.power
    : lure
      ? Math.min(1.65 * f.power, Math.max(0, distance - 0.42 * f.size) * 3)
      : f.cruise * clamp((distance / f.range) * 1.65, 0.12, 1.3);
  f.speed = damp(
    f.speed,
    gait * clamp(Math.cos(angle), 0.08, 1),
    f.panic ? 7 : lure ? 8 : 3,
    dt,
  );
  p.addScaledVector(
    new V(
      -Math.cos(f.heading) * Math.cos(f.incline),
      Math.sin(f.incline),
      Math.sin(f.heading) * Math.cos(f.incline),
    ),
    dt * f.speed,
  );
  return lure && distance < 0.48 * f.size + 0.18 && Math.abs(angle) < 0.55;
}
export function updateFight(f, line, dt, held, drag) {
  line.next -= dt;
  if (line.next <= 0) {
    line.run = random(0.48, 1.08);
    line.next = line.run + random(0.95, 2.1);
    line.side *= -1;
  }
  line.run -= dt;
  const surge = line.run > 0;
  const pull = (surge ? 1 : 0.16) * f.power * line.energy;
  line.energy = clamp(line.energy - dt * (held ? 0.068 : 0.012), 0.18, 1);
  line.tension = clamp(
    line.tension +
      dt * ((held ? 0.21 + 0.46 * drag : -0.71) + pull * (0.47 + 0.22 * drag)),
    0,
    1,
  );
  line.slack = line.tension < 0.075 && !held ? line.slack + dt : 0;
  line.progress = clamp(
    line.progress +
      dt * ((held ? (0.101 + 0.102 * drag) / f.power : 0) - pull * 0.081),
    0,
    1,
  );
  line.drift = damp(
    line.drift,
    line.side * (0.2 + pull * 0.82),
    surge ? 3 : 1.6,
    dt,
  );
  return line.tension >= 1
    ? "snap"
    : line.slack > 1.5
      ? "escape"
      : line.progress >= 1
        ? "land"
        : surge
          ? "run"
          : "rest";
}
