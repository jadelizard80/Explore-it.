import * as T from "three";
import { scene } from "./ocean.js";

// The misty breath of a dolphin or whale, with a ring spreading on the waves.
const SECONDS = 2.2;
const { smoothstep } = T.MathUtils;
function mist() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  g.addColorStop(0, "#ffffffd0");
  g.addColorStop(0.4, "#ffffff70");
  g.addColorStop(1, "#ffffff00");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}
const map = mist();
const ringShape = new T.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
const spouts = Array.from({ length: 6 }, () => {
  const group = new T.Group();
  group.visible = false;
  const material = new T.SpriteMaterial({
    map,
    transparent: true,
    depthWrite: false,
  });
  const puffs = Array.from({ length: 16 }, () => {
    const sprite = new T.Sprite(material);
    group.add(sprite);
    return sprite;
  });
  const foam = new T.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const ring = new T.Mesh(ringShape, foam);
  group.add(ring);
  scene.add(group);
  return { group, material, puffs, ring, age: Infinity, height: 1 };
});
let next = 0;
// "height" is in metres.
export function blow(point, height) {
  const s = spouts[next++ % spouts.length];
  s.group.position.set(point.x, 0.03, point.z);
  s.age = 0;
  s.height = height;
}
export function clearSpouts() {
  for (const s of spouts) s.age = Infinity;
}
export function moveSpouts(dt, hidden) {
  for (const s of spouts) {
    s.age += dt;
    s.group.visible = !hidden && s.age < SECONDS;
    if (!s.group.visible) continue;
    const u = s.age / SECONDS;
    // It shoots up, hangs for a moment and drifts apart.
    const rise = 1 - Math.exp(-s.age * 5);
    s.material.opacity = 0.85 * (1 - smoothstep(u, 0.3, 1));
    s.puffs.forEach((p, k) => {
      const v = (k + 0.5) / s.puffs.length,
        a = k * 2.4;
      const wide = s.height * (0.04 + 0.2 * v * v) * (1 + 1.2 * u);
      p.position.set(
        wide * Math.cos(a) + 0.25 * s.height * u * v,
        s.height * v * rise * (1 - 0.15 * u),
        wide * Math.sin(a),
      );
      p.scale.setScalar(s.height * (0.12 + 0.26 * v) * (0.5 + rise + u));
    });
    s.ring.scale.setScalar(s.height * (0.2 + 0.9 * Math.sqrt(u)));
    s.ring.material.opacity = 0.5 * (1 - u) ** 1.5;
  }
}
