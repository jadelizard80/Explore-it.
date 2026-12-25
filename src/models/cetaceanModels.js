import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Dolphins and whales. The snout points along -X and the whole animal is one
// unit long. Their flukes lie flat and beat up and down, unlike a fish tail.
const { sin, cos, abs, PI } = Math;
const { smoothstep, lerp } = T.MathUtils;
const tint = (hex) => new T.Color(hex);

export function builder() {
  const parts = [];
  function surface(m, n, point) {
    const positions = [],
      colors = [],
      indices = [];
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const [x, y, z, color] = point(i / m, j / n);
        positions.push(x, y, z);
        colors.push(color.r, color.g, color.b);
        if (i && j) {
          const k = i * (n + 1) + j;
          indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    parts.push(g);
  }
  function oval(x, y, z, w, h, d, hex) {
    const g = new T.SphereGeometry(1, 16, 12).scale(w, h, d).translate(x, y, z);
    g.deleteAttribute("uv");
    const { r, g: green, b } = tint(hex);
    const colors = Array.from({ length: g.attributes.position.count }, () => [
      r,
      green,
      b,
    ]);
    g.setAttribute("color", new T.Float32BufferAttribute(colors.flat(), 3));
    parts.push(g);
  }
  // A rounded blade between two edges, thickest near its root.
  function fin(front, back, normal, thickness, paint) {
    surface(28, 16, (u, v) => {
      const a = 2 * PI * v,
        across = (1 - cos(a)) / 2;
      const p = front(u).map((c, k) => lerp(c, back(u)[k], across));
      const bulge = thickness * (1 - u) ** 0.5 * sin(a);
      return [...p.map((c, k) => c + normal[k] * bulge), paint(u, across, a)];
    });
  }
  // Smooth hull through rows of [x, top, bottom, half width].
  function hull(rows, paint) {
    const curve = [1, 2, 3].map(
      (k) =>
        new T.CatmullRomCurve3(rows.map((r) => new T.Vector3(r[0], r[k], 0))),
    );
    const at = (u) => {
      const [top, bottom, wide] = curve.map((c) => c.getPoint(u));
      return [top.x, top.y, bottom.y, Math.max(0, wide.y)];
    };
    surface(120, 48, (u, v) => {
      const [x, top, bottom, wide] = at(u);
      const a = 2 * PI * v,
        up = cos(a);
      const y = (top + bottom) / 2 + ((top - bottom) / 2) * up;
      const z = wide * sin(a);
      return [x, y, z, paint(x, y, z, up)];
    });
  }
  function finish() {
    const geometry = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    return geometry;
  }
  return { surface, oval, fin, hull, finish };
}

function buildDolphin() {
  const { oval, fin, hull, finish } = builder();
  const cape = tint(0x3c4b5a),
    flank = tint(0x8296a5),
    belly = tint(0xe3e6e4);
  hull(
    [
      [-0.5, -0.03, -0.034, 0],
      [-0.494, -0.02, -0.046, 0.012],
      [-0.46, -0.016, -0.05, 0.018],
      [-0.42, -0.008, -0.055, 0.024],
      [-0.398, 0.024, -0.062, 0.038],
      [-0.36, 0.049, -0.073, 0.054],
      [-0.29, 0.066, -0.087, 0.068],
      [-0.18, 0.08, -0.099, 0.08],
      [-0.04, 0.086, -0.1, 0.083],
      [0.1, 0.075, -0.084, 0.068],
      [0.22, 0.053, -0.055, 0.045],
      [0.33, 0.032, -0.027, 0.021],
      [0.42, 0.017, -0.009, 0.009],
      [0.46, 0.007, -0.001, 0.004],
    ],
    (x, y, z, up) => {
      // The dark cape dips below the back fin.
      const dip = 0.32 * Math.exp(-(((x - 0.02) / 0.13) ** 2));
      return belly
        .clone()
        .lerp(flank, smoothstep(up, -0.62, -0.18))
        .lerp(cape, smoothstep(up, 0.42 - dip, 0.8 - dip));
    },
  );
  for (const side of [-1, 1]) {
    // The mouth line curves up into a smile.
    for (let k = 0; k <= 14; k++) {
      const u = k / 14;
      oval(
        lerp(-0.488, -0.375, u),
        -0.035 + 0.012 * u ** 3,
        side * lerp(0.0125, 0.0475, u ** 1.25),
        0.007,
        0.0016,
        0.003,
        0x26313b,
      );
    }
    oval(-0.348, 0.003, side * 0.0535, 0.0085, 0.0085, 0.0045, 0x1b242c);
    oval(-0.35, 0.006, side * 0.0575, 0.002, 0.002, 0.001, 0xffffff);
    fin(
      (u) => [
        -0.235 + 0.15 * u ** 1.25,
        -0.062 - 0.085 * u,
        side * (0.05 + 0.105 * u),
      ],
      (u) => [
        -0.165 + 0.085 * u,
        -0.066 - 0.081 * u,
        side * (0.05 + 0.105 * u),
      ],
      [0, 0.78, side * 0.62],
      0.008,
      () => cape,
    );
    fin(
      (u) => [0.405 + 0.085 * u ** 1.3, 0.004, side * 0.135 * u],
      (u) => [0.462 + 0.028 * u - 0.012 * sin(PI * u), 0.004, side * 0.135 * u],
      [0, 1, 0],
      0.007,
      () => cape,
    );
  }
  // Curved back fin.
  fin(
    (u) => [-0.055 + 0.155 * u ** 0.82, 0.074 + 0.1 * u, 0],
    (u) => [0.085 + 0.015 * u - 0.03 * sin(PI * u), 0.066 + 0.108 * u, 0],
    [0, 0, 1],
    0.009,
    () => cape,
  );
  return finish();
}

function buildHumpback() {
  const { oval, fin, hull, finish } = builder();
  const dark = tint(0x2b3742),
    slate = tint(0x4a5964),
    pale = tint(0xd3d8d6);
  hull(
    [
      [-0.5, -0.006, -0.012, 0],
      [-0.494, 0.004, -0.032, 0.022],
      [-0.46, 0.014, -0.058, 0.039],
      [-0.4, 0.025, -0.085, 0.055],
      [-0.32, 0.041, -0.105, 0.07],
      [-0.22, 0.06, -0.112, 0.084],
      [-0.1, 0.07, -0.105, 0.09],
      [0.03, 0.068, -0.087, 0.081],
      [0.15, 0.057, -0.062, 0.06],
      [0.26, 0.039, -0.035, 0.035],
      [0.35, 0.024, -0.016, 0.018],
      [0.42, 0.013, -0.005, 0.009],
      [0.455, 0.006, 0, 0.005],
    ],
    (x, y, z, up) => {
      const c = dark.clone().lerp(slate, 0.4 * smoothstep(-up, -0.7, 0.4));
      // Long pale grooves run from the chin to the belly.
      const throat = 1 - smoothstep(x, -0.05, 0.06);
      const under = smoothstep(-up, 0.36, 0.7) * throat;
      const groove = 0.5 + 0.5 * cos(Math.asin(clampUnit(z / 0.09)) * 34);
      return c.lerp(pale, under * lerp(0.2, 0.86, groove ** 0.6));
    },
  );
  // Knobs on the upper jaw and chin.
  for (const side of [-1, 1]) {
    for (const [x, y, z] of [
      [-0.475, 0.006, 0.018],
      [-0.45, 0.012, 0.022],
      [-0.42, 0.018, 0.024],
      [-0.388, 0.024, 0.026],
      [-0.462, -0.044, 0.032],
      [-0.43, -0.05, 0.046],
      [-0.395, -0.054, 0.054],
    ])
      oval(x, y, side * z, 0.0058, 0.0048, 0.0052, 0x53626c);
    // The mouth line drops towards the eye.
    for (let k = 0; k <= 22; k++) {
      const u = k / 22;
      oval(
        lerp(-0.488, -0.305, u),
        lerp(-0.014, -0.031, u ** 3),
        side * lerp(0.027, 0.0715, u ** 0.72),
        0.0062,
        0.0014,
        0.002,
        0x111920,
      );
    }
    oval(-0.292, -0.022, side * 0.0735, 0.0062, 0.0056, 0.0036, 0x0b1116);
    oval(-0.294, -0.02, side * 0.0768, 0.0014, 0.0014, 0.0008, 0xffffff);
    // Wing-like flippers, a third of the body long, with a knobbly front.
    const knobs = (u) => 0.0045 * abs(sin(u * PI * 7)) * (1 - 0.5 * u);
    fin(
      (u) => [
        -0.24 + 0.17 * u ** 1.25 - knobs(u),
        -0.065 - 0.085 * u,
        side * (0.062 + 0.225 * u),
      ],
      (u) => [
        -0.165 + 0.095 * u + 0.012 * sin(PI * u),
        -0.068 - 0.082 * u,
        side * (0.062 + 0.225 * u),
      ],
      [0, 0.94, side * 0.34],
      0.011,
      // White below and grey above, whichever way the blade is wound.
      (u, across, a) => (sin(a) < 0 ? pale : slate).clone(),
    );
    fin(
      (u) => [0.4 + 0.082 * u ** 1.4, 0.003, side * 0.165 * u],
      (u) => [
        0.462 + 0.022 * u + 0.022 * sin(PI * u) + 0.0025 * abs(sin(u * PI * 9)),
        0.003,
        side * 0.165 * u,
      ],
      [0, 1, 0],
      0.008,
      (u, across, a) =>
        sin(a) < 0 ? pale.clone().lerp(dark, across ** 3) : dark,
    );
  }
  // Low back fin on its hump.
  fin(
    (u) => [0.09 + 0.085 * u ** 0.85, 0.056 + 0.034 * u, 0],
    (u) => [0.19 - 0.015 * u, 0.044 + 0.046 * u, 0],
    [0, 0, 1],
    0.009,
    () => dark,
  );
  return finish();
}
const clampUnit = (v) => Math.max(-1, Math.min(1, v));

function maker(build, { sway, gloss, pace }) {
  let geometry;
  return (id) => {
    geometry ??= build();
    const mat = new T.MeshPhysicalMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      metalness: 0.02,
      roughness: 0.42,
      clearcoat: gloss,
    });
    const phase = { value: id * 1.3 },
      speed = { value: 2 };
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.beat = phase;
      shader.vertexShader =
        "uniform float beat;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
      vec3 transformed=position;
      float bend=smoothstep(-.1,.5,position.x);
      transformed.y+=${sway.toFixed(3)}*bend*bend*sin(beat-position.x*4.);
      float blade=smoothstep(.09,.3,abs(position.z))*(1.-smoothstep(.1,.3,position.x));
      transformed.y+=.03*blade*sin(beat*.5);
    `,
        );
    };
    const group = new T.Group();
    group.add(new T.Mesh(geometry, mat));
    group.userData = { mat, phase, speed, soft: true, pace };
    return group;
  };
}
export const makeDolphin = maker(buildDolphin, {
  sway: 0.075,
  gloss: 0.5,
  pace: 1.9,
});
export const makeHumpback = maker(buildHumpback, {
  sway: 0.06,
  gloss: 0.25,
  pace: 0.65,
});
