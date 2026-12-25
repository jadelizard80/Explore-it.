import * as T from "three";
import { DOG_WHELK } from "../config/balance.js";

export function makeSnail(id) {
  const whelk = id === DOG_WHELK;
  const root = new T.Group();
  const sphere = new T.SphereGeometry(1, 20, 12);
  const skin = new T.MeshStandardMaterial({
    color: whelk ? 0xffcd85 : 0x819e8e,
  });
  const eye = new T.MeshStandardMaterial({ color: 0x101722 });
  function oval(material, x, y, z, rx, ry, rz) {
    const mesh = new T.Mesh(sphere, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(rx, ry, rz);
    root.add(mesh);
    return mesh;
  }
  oval(skin, 0, 0, 0, 0.49, 0.1, 0.17);
  oval(skin, 0.31, 0.09, 0, 0.17, 0.12, 0.14);
  for (const side of [-1, 1]) {
    const feeler = oval(skin, 0.411, 0.245, side * 0.103, 0.016, 0.16, 0.016);
    feeler.rotation.z = -0.43;
    feeler.rotation.x = side * 0.21;
    oval(eye, 0.416, 0.185, side * 0.1, 0.023, 0.023, 0.023);
  }

  // Sweep a narrowing tube from the shell mouth to the tip of the spire.
  const vertices = [],
    colors = [],
    indices = [];
  const steps = 240,
    sides = 40;
  const base = new T.Color(whelk ? 0xffedd2 : 0x604133);
  const stripe = new T.Color(whelk ? 0xb16734 : 0xdba45a);
  for (let i = 0; i <= steps; i++) {
    const u = i / steps,
      a = u * Math.PI * 8,
      r = Math.exp(-3.6 * u);
    for (let j = 0; j <= sides; j++) {
      const b = (j * 2 * Math.PI) / sides;
      const width =
        0.195 * r * (1 + 0.035 * Math.cos(b * 14) + 0.018 * Math.sin(a * 24));
      const radius = 0.17 * r + width * Math.cos(b);
      vertices.push(
        radius * Math.cos(a),
        radius * Math.sin(a),
        (1 - r) * (whelk ? 0.77 : 0.47) + width * Math.sin(b),
      );
      const band = Math.cos(b * 6 + 0.2 * Math.sin(a * 5));
      const color = base
        .clone()
        .lerp(stripe, band > 0.72 ? 0.86 : 0.08)
        .multiplyScalar(0.94 + 0.06 * Math.cos(a * 24));
      colors.push(color.r, color.g, color.b);
      if (i && j) {
        const k = i * (sides + 1) + j,
          prev = k - sides - 1;
        indices.push(prev - 1, k - 1, k, prev - 1, k, prev);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.48,
  });
  const shell = new T.Mesh(geo, mat);
  shell.position.set(-0.035, 0.206, 0);
  shell.rotation.set(-Math.PI / 2, whelk ? -0.82 : -0.39, 0);
  root.add(shell);
  root.userData = { mat, phase: { value: 0 }, speed: { value: 0 } };
  return root;
}
