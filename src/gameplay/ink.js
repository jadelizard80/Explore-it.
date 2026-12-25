import * as T from "three";
import { balance } from "../config/balance.js";
import { scene } from "../world/ocean.js";

const { seconds } = balance.ink;
const { smoothstep } = T.MathUtils;

function puffTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  g.addColorStop(0, "#ffffffe6");
  g.addColorStop(0.45, "#ffffff99");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
const material = new T.SpriteMaterial({
  map: puffTexture(),
  color: 0x0b0812,
  transparent: true,
  depthWrite: false,
});
const cloud = new T.Group();
cloud.name = "Octopus ink";
cloud.visible = false;
scene.add(cloud);
// Puffs spread evenly over a sphere, with uneven speeds and sizes.
const puffs = Array.from({ length: 24 }, (_, k) => {
  const sprite = new T.Sprite(material);
  cloud.add(sprite);
  const y = 1 - (2 * k + 1) / 24,
    a = k * 2.4,
    r = Math.sqrt(1 - y * y);
  return {
    sprite,
    course: new T.Vector3(r * Math.cos(a), 0.6 * y + 0.25, r * Math.sin(a)),
    reach: 0.45 + 0.6 * Math.abs(Math.sin(k * 5.3)),
    size: 0.6 + 0.5 * Math.abs(Math.sin(k * 3.7)),
  };
});

let age = Infinity;
export function sprayInk(position) {
  cloud.position.copy(position);
  age = 0;
}
export function clearInk() {
  age = Infinity;
  cloud.visible = false;
}
// The ink bursts out, hangs in the water and is gone after "seconds".
export function moveInk(dt, hidden) {
  age += dt;
  cloud.visible = !hidden && age < seconds;
  if (!cloud.visible) return;
  const u = age / seconds;
  const spread = 1 - Math.exp(-age * 3.5) + 0.35 * u;
  material.opacity = 0.9 * (1 - smoothstep(u, 0.45, 1));
  for (const { sprite, course, reach, size } of puffs) {
    sprite.position.copy(course).multiplyScalar(reach * spread);
    sprite.scale.setScalar(size * (0.35 + spread));
  }
}
