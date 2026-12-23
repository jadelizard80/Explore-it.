import * as T from "three";
import { V, camera, scene } from "./ocean.js";
const rod = new T.Group(),
  spool = new T.Group(),
  handle = new T.Group(),
  lure = new T.Group();
camera.add(rod);
scene.add(lure);
function surface(color, metalness = 0.75, roughness = 0.24) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
const gold = surface(0xffbf56),
  black = surface(0x192331),
  silver = surface(0xe3f3ff),
  grip = surface(0x11151a, 0.07, 0.84),
  carbon = surface(0x323941, 0.62, 0.31);
const fabric = document.createElement("canvas");
fabric.width = fabric.height = 64;
const ctx = fabric.getContext("2d");
for (let x = 0; x < 8; x++)
  for (let y = 0; y < 8; y++) {
    ctx.fillStyle = (x + y) % 4 < 2 ? "#aaa" : "#fff";
    ctx.fillRect(x * 8, y * 8, 8, 8);
  }
carbon.map = new T.CanvasTexture(fabric);
carbon.map.wrapS = carbon.map.wrapT = T.RepeatWrapping;
carbon.map.repeat.set(5, 120);
function mesh(group, geo, mat, x, y, z) {
  let m = new T.Mesh(geo, mat);
  m.position.set(x, y, z);
  group.add(m);
  return m;
}
function shaft(g, mat, r, y, l, b = r, x = 0, z = 0) {
  return mesh(g, new T.CylinderGeometry(r, b, l, 40), mat, x, y, z);
}
function tube(g, mat, r, points) {
  return mesh(
    g,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((p) => new V(...p))),
      24,
      r,
      10,
      false,
    ),
    mat,
    0,
    0,
    0,
  );
}
shaft(rod, carbon, 0.003, 1.02, 1.65, 0.018);
shaft(rod, grip, 0.025, 0.02, 0.4, 0.029);
shaft(rod, black, 0.023, 0.285, 0.19);
shaft(rod, grip, 0.021, 0.412, 0.092, 0.025);
for (let i = 0; i < 21; i++)
  shaft(rod, black, 0.0237, 0.226 + i * 0.004, 0.0017);
for (const y of [0.185, 0.204, 0.32, 0.366, 0.456, 0.47, 0.524, 0.53])
  shaft(rod, gold, y < 0.46 ? 0.0254 : 0.0165, y, 0.005);
const eyes = [];
for (const y of [0.61, 1.01, 1.34, 1.59, 1.76, 1.845]) {
  const r = 0.005 + 0.013 * (1.85 - y),
    size = 0.0033 + (1.85 - y) * 0.009;
  shaft(rod, black, size, y, 0.045);
  shaft(rod, gold, size + 0.0004, y - 0.019, 0.003);
  let z = size + r * 1.8;
  const ring = mesh(
    rod,
    new T.TorusGeometry(r, 0.0019, 10, 36),
    silver,
    0,
    y,
    z,
  );
  ring.rotation.x = Math.PI / 2;
  tube(rod, silver, 0.0016, [
    [0, y - 0.05, size],
    [0, y - 0.018, size + 0.002],
    [0, y, z - r],
    [0, y + 0.024, size],
  ]);
  eyes.push(new V(0, y, z));
}
tube(rod, black, 0.011, [
  [0, 0.29, 0],
  [0, 0.28, 0.052],
  [0, 0.23, 0.09],
]);
mesh(rod, new T.SphereGeometry(0.044, 36, 20), black, 0, 0.235, 0.09).scale.set(
  0.7,
  1.32,
  1,
);
rod.add(spool, handle);
spool.position.set(0, 0.32, 0.094);
handle.position.set(-0.03, 0.23, 0.09);
shaft(spool, black, 0.044, -0.026, 0.039, 0.031);
shaft(spool, gold, 0.042, -0.005, 0.013);
shaft(spool, silver, 0.036, 0.016, 0.034);
for (let i = 0; i < 18; i++)
  shaft(spool, gold, 0.0363, 0.001 + i * 0.0018, 0.00065);
shaft(spool, gold, 0.044, 0.035, 0.006);
shaft(spool, black, 0.03, 0.042, 0.009);
shaft(spool, silver, 0.016, 0.05, 0.01);
tube(spool, silver, 0.0028, [
  [-0.04, -0.02, 0],
  [-0.053, 0.029, 0],
  [0, 0.056, -0.044],
  [0.05, 0.037, 0],
  [0.04, -0.02, 0],
]);
tube(handle, gold, 0.006, [
  [0, 0, 0],
  [-0.035, 0, 0],
  [-0.061, 0.067, 0],
]);
shaft(handle, grip, 0.013, 0.067, 0.05, 0.018, -0.083).rotation.z = Math.PI / 2;
mesh(lure, new T.SphereGeometry(0.017, 16, 12), gold, 0, 0, 0).scale.y = 2.9;
shaft(lure, surface(0xff3211), 0.015, 0.028, 0.027);
tube(lure, silver, 0.002, [
  [0, -0.038, 0],
  [0, -0.069, 0],
  [0.018, -0.075, 0],
  [0.023, -0.056, 0],
]);
const cord = new T.Line(
  new T.BufferGeometry().setFromPoints(
    Array.from({ length: 20 }, () => new V()),
  ),
  new T.LineBasicMaterial({ color: 0xd5ffff, transparent: true, opacity: 0.6 }),
);
scene.add(cord);
cord.frustumCulled = false;
export function gear(t, dt, show, point, reeling, strain, cast, bitten) {
  cord.visible = rod.visible = show;
  lure.visible = show && !!point && !bitten;
  if (!show) return;
  let aspect = Math.min(1, camera.aspect / 1.55);
  rod.scale.z = -1;
  rod.position.set(0.438 * aspect, -0.252 + Math.sin(t * 1.6) * 0.006, -0.526);
  rod.rotation.set(
    -1.464 + cast * 0.43 - strain * 0.09,
    0.09 * aspect + 0.012 * Math.sin(t),
    0.051 * aspect,
    "YXZ",
  );
  if (reeling) {
    handle.rotation.x += dt * 11;
    spool.rotation.y += dt * 17;
  }
  spool.position.y = 0.32 + 0.006 * Math.sin(handle.rotation.x);
  rod.updateWorldMatrix(true, true);
  let line = cord.geometry.attributes.position;
  function put(i, p) {
    line.setXYZ(i, p.x, p.y, p.z);
  }
  put(0, rod.localToWorld(new V(0, 0.35, 0.08)));
  eyes.forEach((p, i) => put(i + 1, rod.localToWorld(p.clone())));
  const tip = rod.localToWorld(eyes.at(-1).clone());
  let dest = point || rod.localToWorld(new V(0, 1.05, 0.025));
  for (let j = 1; j <= 13; j++) {
    let u = j / 13,
      p = tip.clone().lerp(dest, u);
    if (point) p.y -= Math.sin(u * Math.PI) * 0.09 * (1 - strain);
    put(6 + j, p);
  }
  line.needsUpdate = true;
  if (point) lure.position.copy(point);
}
for (let side of [-1, 1]) {
  const badge = shaft(
    rod,
    silver,
    0.024,
    0.235,
    0.008,
    0.026,
    side * 0.026,
    0.09,
  );
  badge.rotation.z = Math.PI / 2;
  const cap = shaft(rod, black, 0.019, 0.235, 0.009, 0.021, side * 0.028, 0.09);
  cap.rotation.z = Math.PI / 2;
  const screw = shaft(rod, gold, 0.009, 0.235, 0.01, 0.009, side * 0.029, 0.09);
  screw.rotation.z = Math.PI / 2;
}
for (let j = 0; j < 16; j++) {
  let a = (j * Math.PI) / 8;
  let vent = mesh(
    spool,
    new T.SphereGeometry(0.004, 10, 6),
    black,
    Math.cos(a) * 0.042,
    -0.006,
    Math.sin(a) * 0.042,
  );
  vent.scale.y = 1.18;
}
for (let i = 0; i < 12; i++) shaft(rod, black, 0.0257, 0.047 + i * 0.01, 0.002);
