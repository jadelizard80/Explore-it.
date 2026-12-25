import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { V, camera, scene } from "../world/ocean.js";

const gun = new T.Group();
export { gun as launcher };
camera.add(gun);
const finish = (color, metalness = 0.5, roughness = 0.34) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const graphite = finish(0x273643),
  rubber = finish(0x111922, 0.1, 0.8),
  steel = finish(0xbacdda, 0.74, 0.22),
  orange = finish(0xff7518, 0.24),
  enamel = finish(0xebf2ef, 0.25);
const light = new T.MeshBasicMaterial({ color: 0x6dfff1 });
function part(geo, mat, x, y, z, parent = gun) {
  const p = new T.Mesh(geo, mat);
  p.position.set(x, y, z);
  parent.add(p);
  return p;
}
function tube(r, length, z, mat, x = 0, y = 0, open = false) {
  const p = part(
    new T.CylinderGeometry(r, r, length, 48, 1, open),
    mat,
    x,
    y,
    z,
  );
  p.rotation.x = Math.PI / 2;
  return p;
}
function box(w, h, d, x, y, z, mat) {
  return part(new RoundedBoxGeometry(w, h, d, 2, 0.009), mat, x, y, z);
}
// Pressure cylinder and segmented muzzle
tube(0.076, 0.72, -0.26, graphite);
for (const [r, l, z, m] of [
  [0.097, 0.105, -0.606, orange],
  [0.101, 0.026, -0.654, rubber],
  [0.098, 0.012, -0.57, steel],
  [0.088, 0.02, -0.54, rubber],
  [0.086, 0.012, -0.522, light],
  [0.084, 0.19, -0.413, steel],
  [0.091, 0.08, -0.29, graphite],
  [0.095, 0.019, -0.248, orange],
  [0.094, 0.012, -0.229, steel],
  [0.09, 0.25, -0.08, rubber],
])
  tube(r, l, z, m);
for (let i = 0; i < 16; i++) {
  const a = (i * Math.PI) / 8;
  box(
    0.016,
    0.012,
    0.156,
    0.084 * Math.sin(a),
    0.084 * Math.cos(a),
    -0.41,
    graphite,
  ).rotation.z = -a;
  box(
    0.011,
    0.008,
    0.052,
    0.097 * Math.sin(a),
    0.097 * Math.cos(a),
    -0.61,
    rubber,
  ).rotation.z = -a;
}
box(0.185, 0.181, 0.345, 0, 0, -0.045, graphite);
box(0.17, 0.04, 0.27, 0, 0.087, -0.07, orange);
for (const side of [-1, 1]) {
  const x = 0.105 * side;
  tube(0.041, 0.28, -0.14, enamel, x, -0.018);
  tube(0.043, 0.048, -0.282, graphite, x, -0.018);
  tube(0.026, 0.055, -0.324, steel, x, -0.018);
  for (const z of [-0.23, -0.073]) tube(0.045, 0.022, z, rubber, x, -0.018);
  box(0.028, 0.04, 0.21, x, 0.045, -0.1, orange);
  for (let i = 0; i < 6; i++)
    box(0.03, 0.012, 0.014, x, 0.063, -0.172 + i * 0.027, rubber);
}
// Raised optical sight and illuminated status bars
box(0.076, 0.046, 0.12, 0, 0.104, -0.295, rubber);
tube(0.045, 0.068, -0.297, graphite, 0, 0.154, true);
for (const [z, m] of [
  [-0.331, steel],
  [-0.263, rubber],
  [-0.259, light],
]) {
  part(
    new T.TorusGeometry(0.041, m === light ? 0.002 : 0.006, 10, 48),
    m,
    0,
    0.154,
    z,
  );
}
box(0.096, 0.023, 0.18, 0, 0.111, -0.086, rubber);
for (let i = 0; i < 5; i++)
  box(0.062, 0.006, 0.012, 0, 0.124, -0.144 + i * 0.028, light);

function muzzle() {
  return gun.localToWorld(new V(0, 0, -0.67));
}

const basket = new T.Group();
scene.add(basket);
const mesh = [];
function knot(i, j) {
  const angle = (i * Math.PI) / 16,
    latitude = (j * Math.PI) / 22;
  return new V(
    Math.cos(latitude) * Math.cos(angle),
    Math.cos(latitude) * Math.sin(angle),
    Math.sin(latitude),
  );
}
for (let j = -11; j < 11; j++)
  for (let i = 0; i < 32; i += 2) {
    const a = i + (j & 1);
    mesh.push(knot(a, j), knot(a - 1, j + 1), knot(a, j), knot(a + 1, j + 1));
  }
basket.add(
  new T.LineSegments(
    new T.BufferGeometry().setFromPoints(mesh),
    new T.LineBasicMaterial({
      color: 0xb0fff9,
      transparent: true,
      opacity: 0.49,
      depthWrite: false,
    }),
  ),
);
part(new T.TorusGeometry(1, 0.027, 8, 64), orange, 0, 0, 0, basket);
for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4;
  part(
    new T.SphereGeometry(0.058, 12, 8),
    light,
    Math.cos(a),
    Math.sin(a),
    0,
    basket,
  );
}
const tether = new T.Line(
  new T.BufferGeometry().setFromPoints([new V(), new V()]),
  new T.LineBasicMaterial({
    color: 0xbdfffa,
    transparent: true,
    opacity: 0.65,
  }),
);
tether.frustumCulled = false;
scene.add(tether);
basket.name = "Catch net";

export function gear(t, visible, stage, age, net, ray, radius, size, launcher) {
  gun.visible = visible && launcher;
  const kick =
    stage === "firing" ? Math.sin(Math.min(1, age / 0.23) * Math.PI) : 0;
  const wide = Math.min(camera.aspect / 1.56, 1);
  gun.scale.setScalar(Math.min(1, 0.62 + wide * 0.38));
  gun.position.set(
    0.415 * wide + 0.006 * Math.sin(t),
    -0.339 + 0.006 * Math.cos(t * 1.2),
    -0.49 + 0.085 * kick,
  );
  gun.rotation.set(0.176 + 0.073 * kick, 0.316 * wide, -0.075, "YXZ");
  light.color.setHex(stage === "idle" ? 0x6dfff1 : 0xffb343);
  basket.visible = visible && stage !== "idle";
  tether.visible = basket.visible && launcher;
  if (!basket.visible) return;
  basket.position.copy(net);
  // Only the tether follows the offset gun. Center the rim on the shot.
  if (stage === "capture")
    basket.quaternion.setFromUnitVectors(new V(0, 0, -1), ray);
  else basket.quaternion.copy(camera.quaternion);
  const r =
    stage === "capture"
      ? Math.max(0.24, size * 0.56)
      : radius *
        (stage === "reload"
          ? Math.max(0, 1 - age / 0.46)
          : Math.min(1, age * 7));
  basket.scale.set(r, r, stage === "capture" ? r * 0.84 : r * 0.46);
  if (tether.visible) tether.geometry.setFromPoints([muzzle(), basket.position]);
}
