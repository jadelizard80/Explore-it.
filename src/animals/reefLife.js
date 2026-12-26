import { kelpBlocks, stayOutOfKelp } from "./predators.js";
import { skirtRock } from "../world/boulders.js";
import { hunt } from "../gameplay/hunting.js";
import { LINE_METRES, RADAR_SCALE } from "../gameplay/line.js";
import { fish, scene, V } from "../world/ocean.js";
import { heal } from "../economy/wallet.js";
import { patrol, rareShark, scheduleShark } from "../gameplay/encounters.js";
import { sixgillModel } from "../models/sixgill.js";
import { SIXGILL } from "./sharkDepth.js";
import { SHARK, nameOf } from "../data/sharks.js";
const shallow = fish(9),
  deepShark = sixgillModel();
scene.add(deepShark);
export const sharkModels = { shark: shallow, sixgill: deepShark };
let shark = shallow;
// A new shark fades in.
for (const mat of [shark.userData.mat, shark.userData.fins]) {
  mat.transparent = true;
  mat.forceSinglePass = true;
}
let schedule = scheduleShark();
export function resetReef() {
  schedule = scheduleShark();
  shark.visible = false;
}
let shown = null;
export const activeShark = () => (shark.visible && !shown ? schedule.active : null);
// Bring a shark that swims past the diver, for a visit from the journal.
export function summonShark(player, yaw) {
  schedule = { next: 0, active: null };
  const s = rareShark(schedule, 0, player, yaw);
  s.position.set(player.x + 7.5 * Math.sin(yaw) + 1.5 * Math.cos(yaw), s.position.y, player.z - 7.5 * Math.cos(yaw) + 1.5 * Math.sin(yaw));
  s.home.copy(s.position);
  s.fade = 1;
  shark = s.sixgill ? deepShark : shallow;
  shark.visible = true;
  return s;
}
// The model of a shark for its journal page, or null to put it away.
export function showShark(id) {
  if (!id && !shown) return null;
  if (shown) shown.visible = false;
  shown = id ? (id === SIXGILL ? deepShark : shallow) : null;
  if (!shown) return null;
  shown.visible = true;
  shown.userData.mat.opacity = shallow.userData.fins.opacity = 1;
  return shown;
}
export function killShark(travel) {
  schedule = scheduleShark(travel);
  shark.visible = false;
}
export function reefLife(t, dt, player, yaw, hidden, park, travel, school) {
  const s =
    hidden || park ? null : rareShark(schedule, travel, player, yaw);
  shark.visible = false;
  shark = s?.sixgill ? deepShark : shallow;
  shark.visible = !!s;
  if (!s) return { closest: Infinity, hit: false };
  heal(s, dt);
  const hit = patrol(s, player, dt);
  if (!s.alert && !s.cooldown && !(s.flee > 0)) hunt(s, school, dt, true);
  skirtRock(s);
  // One that would start inside the kelp has not been seen yet.
  if (s.fade < 0.1 && kelpBlocks(s, player)) {
    killShark(travel);
    return { closest: Infinity, hit: false };
  }
  stayOutOfKelp(s, player);
  // Its fin breaks the surface, but the shark stays in the water.
  s.position.y = Math.min(s.position.y, -0.13 * s.size);
  shark.position.copy(s.position);
  shark.scale.setScalar(s.size);
  shark.rotation.set(0, s.heading, -s.pitch, "YXZ");
  shark.userData.phase.value += dt * (1.6 + 1.6 * s.speed);
  shark.userData.mat.opacity = s.fade;
  shallow.userData.fins.opacity = shallow.userData.mat.opacity;
  return {
    name: nameOf(s.sixgill ? SIXGILL : SHARK),
    closest: s.alert ? player.distanceTo(s.position) : Infinity,
    hit,
    retreat: !!s.retreat,
  };
}
export function dangerDots(ctx, player, yaw) {
  if (!shark.visible) return;
  const p = shark.position
    .clone()
    .sub(player)
    .applyAxisAngle(new V(0, 1, 0), yaw);
  if (p.length() > LINE_METRES) return;
  ctx.fillStyle = "#ff705f";
  ctx.shadowColor = "#ff5a3a";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(p.x * RADAR_SCALE, p.z * RADAR_SCALE, 9, 0, 2 * Math.PI);
  ctx.fill();
  ctx.shadowBlur = 0;
}
export function scatter(f, flee) {
  if (
    !f.panic &&
    shark.visible &&
    shark.position.distanceToSquared(f.position) < 6.25
  )
    flee(f, shark.position, false);
}
