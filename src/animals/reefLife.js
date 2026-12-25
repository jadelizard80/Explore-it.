import { skirtRock } from "../world/boulders.js";
import { hunt } from "../gameplay/hunting.js";
import { LINE_METRES, RADAR_SCALE } from "../gameplay/line.js";
import * as T from "three";
import { fish, scene, V } from "../world/ocean.js";
import { heal } from "../economy/wallet.js";
import { patrol, rareShark, scheduleShark } from "../gameplay/encounters.js";
import { sixgillModel } from "../models/sixgill.js";
import { SIXGILL } from "./sharkDepth.js";
const shallow = fish(9),
  deepShark = sixgillModel();
scene.add(deepShark);
let shark = shallow;
// Only the timed shark patrol fades in and out.
shark.userData.mat.transparent = true;
shark.userData.mat.forceSinglePass = true;
let schedule = scheduleShark();
const shell = new T.TextureLoader().load("/crab.webp");
shell.colorSpace = T.SRGBColorSpace;
export function crab(i) {
  const group = new T.Group();
  const mat = new T.MeshStandardMaterial({
    map: shell,
    roughness: 0.46,
    alphaTest: 0.42,
    side: T.DoubleSide,
  });
  const body = new T.PlaneGeometry(0.65, 0.273, 44, 20);
  const pos = body.attributes.position;
  for (let j = 0; j < pos.count; j++) {
    const x = pos.getX(j),
      y = pos.getY(j);
    pos.setZ(j, 0.11 * Math.exp(-40 * x * x - 32 * y * y));
  }
  body.computeVertexNormals();
  mat.onBeforeCompile = (s) => {
    s.uniforms.gait = group.userData.gait;
    s.vertexShader =
      "uniform float gait;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
  vec3 transformed=position;
  float legs=smoothstep(.13,.28,abs(position.x));
  transformed.y+=legs*.014*sin(gait+position.y*74.+sign(position.x)*1.57);
  transformed.x+=legs*.008*cos(gait+position.y*74.);`,
      );
  };
  group.userData.gait = { value: i };
  group.userData.phase = group.userData.gait;
  group.userData.speed = { value: 4 };
  group.userData.mat = mat;
  mat.transparent = true;
  const mesh = new T.Mesh(body, mat);
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.5, 30),
    new T.MeshBasicMaterial({
      color: 0x051624,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, -0.116, -0.02);
  shadow.scale.set(0.64, 0.084, 1);
  group.add(shadow, mesh);
  group.userData.shadow = shadow;
  scene.add(group);
  return group;
}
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
