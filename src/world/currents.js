import * as T from "three";
import { scene, V } from "./ocean.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
const grove = new T.Group(),
  clock = { value: 0 };
scene.add(grove);
function sway(pieces, color, x, y, z) {
  const mat = new T.MeshStandardMaterial({
    color,
    side: T.DoubleSide,
    roughness: 0.65,
  });
  mat.onBeforeCompile = (s) => {
    s.uniforms.clock = clock;
    s.vertexShader =
      "uniform float clock;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
  vec3 transformed=position;
  transformed.x+=position.y*.09*sin(clock+position.y*2.+position.z*3.);
  transformed.z+=position.y*.055*cos(clock*.73+position.x*4.);
  `,
      );
  };
  const mesh = new T.Mesh(mergeGeometries(pieces), mat);
  mesh.position.set(x, y, z);
  grove.add(mesh);
  for (let piece of pieces) piece.dispose();
}
function kelp(x, y, z) {
  const pieces = [];
  for (let i = 0; i < 38; i++) {
    const leaf = new T.PlaneGeometry(1, 1, 4, 28),
      p = leaf.attributes.position;
    const height = 0.24 + Math.random() * 0.94,
      angle = Math.random() * 6.28,
      r = Math.random() * 0.38;
    for (let k = 0; k < p.count; k++) {
      const v = p.getY(k) + 0.5,
        u = p.getX(k),
        width =
          (0.052 + 0.014 * Math.sin(30 * v + i)) *
          Math.sin(Math.PI * v) ** 0.55;
      const w = (r + 0.13 * v) * Math.cos(angle) + 0.04 * Math.sin(9 * v + i);
      p.setXYZ(
        k,
        w + u * width,
        height * v,
        r * Math.sin(angle) +
          0.15 * v * Math.cos(i) +
          width * (u * u + u * Math.cos(12 * v + i)),
      );
    }
    leaf.computeVertexNormals();
    pieces.push(leaf);
  }
  sway(pieces, 0x70823e, x, y, z);
}
function fan(x, y, z, color) {
  const pieces = [];
  function branch(p, angle, len, depth) {
    let a = angle + Math.random() * 0.27 - 0.135;
    let end = p
      .clone()
      .add(
        new V(
          Math.sin(a) * len,
          Math.cos(a) * len,
          len * (Math.random() - 0.5) * 0.32,
        ),
      );
    let mid = p.clone().lerp(end, 0.55);
    mid.x += len * (Math.random() - 0.5) * 0.19;
    pieces.push(
      new T.TubeGeometry(
        new T.CatmullRomCurve3([p, mid, end]),
        4,
        0.002 + depth ** 2 * 0.00028,
        5,
      ),
    );
    if (depth > 0)
      for (let side of [-1, 1])
        branch(
          end,
          0.84 * a + side * (0.17 + Math.random() * 0.54),
          len * (0.69 + Math.random() * 0.18),
          depth - 1,
        );
  }
  branch(new V(), 0, 0.225, 8);
  sway(pieces, color, x, y, z);
}
for (let args of [
  [-2, -7.7, -2.25],
  [3.36, -8.1, -3.8],
  [-3, -8.2, -4.4],
  [2.3, -8.2, 2],
  [-2, -8.1, 3],
])
  kelp(...args);
fan(-1.93, -7.53, -2.05, 0xe64d24);
fan(3.5, -7.94, -4.13, 0xf38559);
fan(-2.3, -8.28, 2.5, 0xa44061);
const drops = [],
  splash = new T.Group();
scene.add(splash);
const water = new T.MeshBasicMaterial({
  color: 0xbdffff,
  transparent: true,
  opacity: 0.8,
});
for (let i = 0; i < 95; i++) {
  const drop = new T.Mesh(
    new T.SphereGeometry(0.009 + Math.random() * 0.013, 5, 4),
    water,
  );
  const a = Math.random() * 6.28,
    r = Math.random() * 1.35;
  drops.push([
    drop,
    new V(Math.cos(a) * r, 0.6 + Math.random() * 2.48, Math.sin(a) * r),
  ]);
  splash.add(drop);
}
const wave = new T.Mesh(new T.RingGeometry(0.97, 1, 80), water);
wave.rotation.x = -1.3;
splash.add(wave);
export function currents(t, hide, impact, splashZ) {
  grove.visible = !hide;
  clock.value = t;
  splash.visible = impact >= 0 && impact < 0.7;
  if (!splash.visible) return;
  splash.position.set(0, -6.35, splashZ);
  wave.scale.setScalar(0.08 + impact * 1.9);
  water.opacity = 0.88 - impact;
  for (let [d, v] of drops) {
    d.position.copy(v).multiplyScalar(impact);
    d.position.y -= 4.9 * impact * impact;
    d.visible = d.position.y > 0;
  }
}
