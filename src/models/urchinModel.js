import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

let geometry;
const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });

function build() {
  const shell = new T.SphereGeometry(0.245, 24, 16).toNonIndexed();
  shell.setAttribute(
    "color",
    new T.Float32BufferAttribute(
      Array(shell.attributes.position.count)
        .fill(new T.Color(0x441661).toArray())
        .flat(),
      3,
    ),
  );
  const parts = [shell],
    up = new T.Vector3(0, 1, 0);
  // Spiral rows of tapered spines with lighter tips.
  for (let i = 0; i < 270; i++) {
    const y = 1 - (2 * i + 1) / 270,
      r = Math.sqrt(1 - y * y);
    const a = i * 2.399963,
      dir = new T.Vector3(r * Math.cos(a), y, r * Math.sin(a));
    const length = 0.21 + 0.065 * Math.sin(i * 37);
    const spine = new T.ConeGeometry(0.022, length, 5, 1, true).toNonIndexed();
    const colors = [],
      tip = new T.Color(i % 5 ? 0xbb6aff : 0xe7b3ff);
    const base = new T.Color(i % 3 ? 0x631697 : 0x982bba);
    for (let n = 0; n < spine.attributes.position.count; n++)
      colors.push(
        ...(spine.attributes.position.getY(n) > 0 ? tip : base).toArray(),
      );
    spine.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    spine.translate(0, 0.23 + length / 2, 0);
    spine.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, dir));
    parts.push(spine);
  }
  return mergeGeometries(parts).scale(1, 0.85, 1);
}
export function makeUrchin() {
  geometry ??= build();
  const mesh = new T.Mesh(geometry, mat);
  Object.assign(mesh.userData, {
    mat,
    phase: { value: 0 },
    speed: { value: 0 },
  });
  return mesh;
}
