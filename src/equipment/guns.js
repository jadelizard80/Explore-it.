import * as T from "three";
import { camera, scene, V } from "../world/ocean.js";

const finish = (color, metalness, roughness) =>
  new T.MeshStandardMaterial({ color, metalness, roughness });
const dark = finish(0x24313c, 0.5, 0.36),
  grip = finish(0x111922, 0.1, 0.8),
  steel = finish(0xbacdda, 0.74, 0.22),
  accent = finish(0xff7518, 0.24, 0.34);
const flashMat = new T.MeshBasicMaterial({ color: 0xc8fff6 });

function build(muzzleZ, parts) {
  const group = new T.Group();
  for (const [shape, mat, x, y, z, ...size] of parts) {
    const mesh = new T.Mesh(
      shape === "box"
        ? new T.BoxGeometry(...size)
        : new T.CylinderGeometry(size[0], size[0], size[1], 24).rotateX(
            Math.PI / 2,
          ),
      mat,
    );
    mesh.position.set(x, y, z);
    group.add(mesh);
  }
  const flash = new T.Mesh(new T.SphereGeometry(0.045, 12, 8), flashMat);
  flash.position.z = muzzleZ;
  flash.visible = false;
  group.add(flash);
  group.userData = { flash };
  group.visible = false;
  camera.add(group);
  return group;
}
export const models = {
  pistol: build(-0.44, [
    ["box", dark, 0, 0.01, -0.2, 0.08, 0.09, 0.36],
    ["box", accent, 0, 0.06, -0.2, 0.05, 0.016, 0.3],
    ["tube", steel, 0, 0.01, -0.4, 0.024, 0.06],
    ["box", grip, 0, -0.12, -0.06, 0.07, 0.2, 0.1],
  ]),
  rifle: build(-0.95, [
    ["box", dark, 0, 0, -0.18, 0.1, 0.12, 0.5],
    ["tube", steel, 0, 0.02, -0.66, 0.026, 0.56],
    ["box", accent, 0, -0.02, -0.5, 0.075, 0.07, 0.24],
    ["tube", grip, 0, 0.09, -0.24, 0.024, 0.2],
    ["box", grip, 0, -0.13, -0.08, 0.07, 0.18, 0.1],
  ]),
  machineGun: build(-0.82, [
    ["box", dark, 0, 0, -0.16, 0.17, 0.17, 0.46],
    ...[0, 1, 2, 3, 4, 5].map((i) => [
      "tube",
      steel,
      0.05 * Math.cos((i * Math.PI) / 3),
      0.05 * Math.sin((i * Math.PI) / 3),
      -0.6,
      0.017,
      0.44,
    ]),
    ["tube", accent, 0, 0, -0.44, 0.09, 0.05],
    ["tube", grip, 0, 0, -0.74, 0.078, 0.03],
    ["box", accent, -0.14, -0.05, -0.14, 0.12, 0.16, 0.22],
    ["box", grip, 0, -0.15, -0.04, 0.07, 0.17, 0.1],
  ]),
};
const tracer = new T.Line(
  new T.BufferGeometry().setFromPoints([new V(), new V()]),
  new T.LineBasicMaterial({ color: 0xe6fffb, transparent: true }),
);
tracer.frustumCulled = false;
tracer.visible = false;
scene.add(tracer);

let since = Infinity;
// Bullets hit at once. The trail and flash only show where they went.
export function shotEffect(id, end) {
  const { flash } = models[id].userData;
  camera.updateMatrixWorld();
  const points = tracer.geometry.attributes.position;
  const start = flash.getWorldPosition(new V());
  points.setXYZ(0, start.x, start.y, start.z);
  points.setXYZ(1, end.x, end.y, end.z);
  points.needsUpdate = true;
  since = 0;
}
export function showGun(id, visible, t, dt) {
  since += dt;
  const fresh = since < 0.09;
  tracer.visible = visible && fresh;
  tracer.material.opacity = 0.8 * (1 - since / 0.09);
  const wide = Math.min(camera.aspect / 1.56, 1);
  const kick = Math.max(0, 1 - since / 0.14);
  for (const [name, model] of Object.entries(models)) {
    model.visible = visible && name === id;
    if (!model.visible) continue;
    model.userData.flash.visible = since < 0.05;
    model.scale.setScalar(0.72 * (0.62 + wide * 0.38));
    model.position.set(
      0.33 * wide + 0.005 * Math.sin(t),
      -0.27 + 0.005 * Math.cos(t * 1.2),
      -0.5 + 0.05 * kick,
    );
    model.rotation.set(0.13 + 0.06 * kick, 0.24 * wide, 0, "YXZ");
  }
}
