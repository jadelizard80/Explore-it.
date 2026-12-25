import { kelpBlocks } from "./predators.js";
import { skirtRock } from "../world/boulders.js";
import { hunt } from "../gameplay/hunting.js";
import { LINE_METRES, RADAR_SCALE } from "../gameplay/line.js";
import { fish, scene, V } from "../world/ocean.js";
import { heal } from "../economy/wallet.js";
import { patrol, rareShark, scheduleShark } from "../gameplay/encounters.js";
import { sixgillModel } from "../models/sixgill.js";
import { SIXGILL } from "./sharkDepth.js";
const shallow = fish(9),
  deepShark = sixgillModel();
scene.add(deepShark);
export const sharkModels = { shark: shallow, sixgill: deepShark };
let shark = shallow;
// Only the timed shark patrol fades in and out.
shark.userData.mat.transparent = true;
shark.userData.mat.forceSinglePass = true;
let schedule = scheduleShark();
export function resetReef() {
  schedule = scheduleShark();
  shark.visible = false;
}
export const activeShark = () => (shark.visible ? schedule.active : null);
export function killShark(travel) {
  schedule = scheduleShark(travel);
  shark.visible = false;
}
export function reefLife(t, dt, player, yaw, hidden, park, travel, school) {
  const s =
    hidden || park ? null : rareShark(schedule, travel, player, yaw, dt);
  shark.visible = false;
  shark = s?.sixgill ? deepShark : shallow;
  shark.visible = !!s;
  if (!s) return { closest: Infinity, hit: false };
  heal(s, dt);
  const hit = patrol(s, player, yaw, dt);
  if (!s.alert && !s.cooldown && s.remaining > 1.5) hunt(s, school, dt, true);
  skirtRock(s);
  if (kelpBlocks(s, player)) {
    killShark(travel);
    return { closest: Infinity, hit: false };
  }
  // Its fin breaks the surface, but the shark stays in the water.
  s.position.y = Math.min(s.position.y, -0.13 * s.size);
  shark.position.copy(s.position);
  shark.scale.setScalar(s.size);
  shark.rotation.set(0, s.heading, -s.pitch, "YXZ");
  shark.userData.phase.value += dt * (1.6 + 1.6 * s.speed);
  shark.userData.mat.opacity = Math.min(
    s.fade,
    s.alert ? 1 : Math.max(0, s.remaining / 1.5),
  );
  return {
    name: s.sixgill ? SIXGILL : "Shark",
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
