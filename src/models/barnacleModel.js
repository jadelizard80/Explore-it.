import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Outer wall, rim and the inside of an acorn barnacle: radius, height, shade.
const profile = [
  [0.5, 0, 0.62],
  [0.46, 0.1, 0.78],
  [0.39, 0.22, 0.9],
  [0.31, 0.35, 1],
  [0.24, 0.45, 1.06],
  [0.2, 0.47, 1.08],
  [0.17, 0.42, 0.5],
  [0.15, 0.3, 0.22],
];
let geometry, material;
function build() {
  const cols = 48,
    vertices = [],
    colors = [],
    index = [];
  const chalk = new T.Color(0xe6ddca);
  profile.forEach(([radius, y, shade], row) => {
    for (let i = 0; i < cols; i++) {
      const a = (i / cols) * 2 * Math.PI;
      // Six overlapping plates, each with finer growth ridges.
      const seam = Math.abs(Math.sin(3 * a)) ** 0.35;
      const ridge = 0.5 + 0.5 * Math.cos(24 * a);
      const wall = row < 6 ? 1 : 0;
      const r = radius * (1 + wall * (0.07 * seam + 0.045 * ridge - 0.07));
      vertices.push(
        r * Math.cos(a),
        y + (row > 3 && row < 6 ? 0.035 * Math.sin(3 * a) : 0),
        r * Math.sin(a),
      );
      const c = chalk
        .clone()
        .multiplyScalar(shade * (0.6 + 0.3 * seam + 0.1 * ridge));
      colors.push(c.r, c.g, c.b);
      if (!row) continue;
      const n = row * cols + i,
        m = row * cols + ((i + 1) % cols);
      index.push(n - cols, n, m, m, m - cols, n - cols);
    }
  });
  const shell = new T.BufferGeometry();
  shell.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  shell.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  shell.setIndex(index);
  shell.computeVertexNormals();
  // The closed beak in the opening.
  const beak = new T.ConeGeometry(0.15, 0.17, 4).translate(0, 0.35, 0);
  beak.deleteAttribute("uv");
  const tint = new T.Color(0xa99a86);
  beak.setAttribute(
    "color",
    new T.Float32BufferAttribute(
      Array.from({ length: beak.attributes.position.count }, () =>
        tint.toArray(),
      ).flat(),
      3,
    ),
  );
  return mergeGeometries([shell, beak]);
}
export function makeBarnacle() {
  geometry ??= build();
  material ??= new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    side: T.DoubleSide,
  });
  const group = new T.Group();
  group.add(new T.Mesh(geometry, material));
  Object.assign(group.userData, {
    mat: material,
    speed: { value: 0 },
    phase: { value: 0 },
  });
  return group;
}
