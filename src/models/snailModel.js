import * as T from "three";
import { DOG_WHELK } from "../config/balance.js";

const { sin, cos, PI, exp } = Math;
const { smoothstep } = T.MathUtils;

// Each whorl overlaps the one before it. Growth lines run across the
// spiral cords, and the final turn thickens into a pale shell lip.
function shellGeometry(whelk) {
  const positions = [],
    colors = [],
    indices = [];
  const turns = whelk ? 5 : 5.5,
    rows = 420,
    sides = 120;
  const base = new T.Color(whelk ? 0xe3c79b : 0x453d32);
  const dark = new T.Color(whelk ? 0x995732 : 0x161d20);
  const chalk = new T.Color(whelk ? 0xfff1d5 : 0xc2aa80);
  const color = new T.Color();
  for (let i = 0; i <= rows; i++) {
    const t = i / rows,
      a = t * turns * 2 * PI,
      r = exp(-2.52 * t) * (1 - smoothstep(t, 0.96, 1));
    const lip = exp(-a * 6);
    for (let j = 0; j <= sides; j++) {
      const b = (j * 2 * PI) / sides;
      const cord = cos((whelk ? 19 : 33) * b + 0.13 * sin(4 * a));
      const rib = sin(a * 23 + 2 * sin(b) + 0.65 * sin(7 * a));
      const bump =
        (whelk ? 0.023 : 0.008) * cord + (whelk ? 0.028 : 0.01) * rib;
      const width = (whelk ? 0.164 : 0.19) * r * (1 + bump + 0.075 * lip);
      const radius = 0.155 * r + width * cos(b);
      const canal = whelk ? exp(-14 * (1 + sin(b)) - a * 1.7) : 0;
      const h = (1 - r) * (whelk ? 0.645 : 0.51) + width * sin(b) * 1.34;
      positions.push(
        radius * cos(a) + 0.09 * canal,
        h - 0.095 * canal,
        radius * sin(a),
      );
      const band = whelk
        ? smoothstep(cos(7 * b + 0.09 * sin(3 * a)), 0.56, 0.82)
        : 0.5 + 0.42 * cos(13 * b);
      const grain =
        sin(49 * a + 3 * sin(b) + sin(15 * a)) * sin(39 * b + 4 * sin(a));
      color
        .copy(base)
        .lerp(dark, band * 0.88)
        .lerp(chalk, 0.55 * smoothstep(t, 0.21, 0.82) + 0.38 * lip)
        .multiplyScalar(
          (0.91 + 0.075 * cord + 0.08 * rib + 0.07 * grain) *
            (0.68 + 0.32 * smoothstep(cos(b), -0.5, 0.5)),
        );
      colors.push(color.r, color.g, color.b);
      if (i && j) {
        const k = i * (sides + 1) + j,
          prev = k - sides - 1;
        indices.push(prev - 1, prev, k, k, k - 1, prev - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function makeSnail(id) {
  const whelk = id === DOG_WHELK;
  const root = new T.Group();
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.57,
  });
  const shell = new T.Mesh(shellGeometry(whelk), mat);
  shell.rotation.set(0, 1.33, whelk ? 0.8 : 0.58, "ZXY");
  shell.position.set(-0.022, 0.202, 0);
  root.add(shell);
  const base = new T.Color(whelk ? 0xb99b72 : 0x697463);
  const fleck = new T.Color(whelk ? 0x66493d : 0x253030);
  const skin = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.41,
  });
  function tissue(geo, feeler = false) {
    const p = geo.attributes.position,
      colors = [],
      c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      const spots = sin(x * 147 + cos(z * 84)) * cos(y * 124 + z * 81);
      c.copy(base).lerp(
        fleck,
        feeler && !whelk
          ? 0.48 + 0.4 * sin(y * 119)
          : 0.72 * smoothstep(spots, 0.27, 0.8),
      );
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mesh = new T.Mesh(geo, skin);
    root.add(mesh);
    return mesh;
  }
  const footGeo = new T.SphereGeometry(1, 72, 36);
  const p = footGeo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    p.setXYZ(
      i,
      0.5 * x - 0.03,
      Math.max(-0.091, 0.105 * y - 0.012) + 0.006 * sin(x * 23) * z * z,
      z * (0.156 + 0.045 * x + 0.007 * cos(31 * x)),
    );
  }
  footGeo.computeVertexNormals();
  const foot = tissue(footGeo);
  tissue(
    new T.SphereGeometry(1, 40, 28)
      .scale(0.303, 0.136, 0.15)
      .translate(0.083, 0.084, 0),
  );
  tissue(
    new T.SphereGeometry(1, 36, 24)
      .scale(0.16, 0.083, 0.114)
      .translate(0.37, 0.066, 0),
  );
  const eyes = new T.MeshStandardMaterial({ color: 0x101419, roughness: 0.15 });
  const feelers = [];
  for (const side of [-1, 1]) {
    const joint = new T.Group();
    joint.position.set(0.389, 0.108, side * 0.072);
    const geo = new T.CylinderGeometry(0.004, 0.019, 0.212, 12, 24).translate(
      0,
      0.106,
      0,
    );
    const v = geo.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const y = v.getY(i);
      v.setX(i, v.getX(i) + 1.1 * y * y);
    }
    geo.computeVertexNormals();
    joint.add(tissue(geo, true));
    const eye = new T.Mesh(new T.SphereGeometry(0.013, 12, 10), eyes);
    eye.position.set(0.006, 0.058, side * 0.013);
    joint.add(eye);
    joint.rotation.set(side * 0.52, 0, -0.62);
    root.add(joint);
    feelers.push(joint);
  }
  if (whelk) {
    const siphon = tissue(
      new T.CylinderGeometry(0.018, 0.035, 0.19, 16, 8, true).translate(
        0,
        0.095,
        0,
      ),
    );
    siphon.position.set(0.258, 0.125, -0.067);
    siphon.rotation.z = -1.03;
  }
  function crawl(time) {
    foot.scale.x = 1 + 0.017 * sin(time * 2.3);
    feelers.forEach((joint, k) => {
      joint.rotation.x = (k ? 1 : -1) * (0.52 + 0.17 * sin(time * 1.1 + k * 2));
      joint.rotation.z = -0.62 + 0.19 * cos(time * 0.94 + k * 3);
    });
  }
  root.userData = { mat, phase: { value: 0 }, speed: { value: 0 }, crawl };
  return root;
}
