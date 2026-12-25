import * as T from "three";
import { WHALESUCKER } from "../config/balance.js";
import { builder } from "./cetaceanModels.js";

// Suckerfish face -X and are one unit long. The first back fin of a remora
// has become an oval disc with rows of plates on top of its flat head.
const { sin, cos, abs, sqrt, PI } = Math;
const { smoothstep, lerp } = T.MathUtils;
const tint = (hex) => new T.Color(hex);

// The rows are [x, top, bottom, half width]. "disc" gives the center, half
// length, half width and height of the sucker.
const shapes = {
  shark: {
    rows: [
      [-0.5, -0.004, -0.02, 0.006],
      [-0.488, 0.012, -0.027, 0.026],
      [-0.44, 0.024, -0.036, 0.042],
      [-0.36, 0.034, -0.047, 0.05],
      [-0.26, 0.044, -0.053, 0.052],
      [-0.14, 0.047, -0.055, 0.048],
      [0, 0.044, -0.05, 0.041],
      [0.14, 0.036, -0.04, 0.031],
      [0.27, 0.025, -0.027, 0.02],
      [0.37, 0.015, -0.016, 0.011],
      [0.43, 0.01, -0.011, 0.006],
    ],
    disc: { x: -0.365, long: 0.118, wide: 0.043, y: 0.041, plates: 23 },
    fins: { from: -0.02, to: 0.36, high: 0.062, root: [0.03, 0.008] },
    chest: { x: -0.22, y: 0.006, z: 0.048, long: 0.13, out: 0.075 },
    tail: { from: 0.4, spread: 0.074, fork: 0.004 },
    colors: { back: 0x66747a, side: 0x7f8d90, belly: 0x9aa5a5, fin: 0x232b30, edge: 0xe6ebe6, disc: 0x59666b },
  },
  whale: {
    rows: [
      [-0.5, 0, -0.022, 0.008],
      [-0.486, 0.02, -0.034, 0.04],
      [-0.43, 0.036, -0.052, 0.066],
      [-0.33, 0.052, -0.072, 0.08],
      [-0.2, 0.064, -0.084, 0.08],
      [-0.06, 0.066, -0.082, 0.068],
      [0.08, 0.055, -0.066, 0.05],
      [0.2, 0.039, -0.045, 0.032],
      [0.3, 0.026, -0.028, 0.018],
      [0.38, 0.019, -0.02, 0.01],
      [0.42, 0.017, -0.018, 0.006],
    ],
    disc: { x: -0.29, long: 0.19, wide: 0.073, y: 0.062, plates: 26 },
    fins: { from: 0.02, to: 0.31, high: 0.06, root: [0.04, 0.014] },
    chest: { x: -0.17, y: 0.012, z: 0.074, long: 0.12, out: 0.07 },
    tail: { from: 0.385, spread: 0.1, fork: 0.022 },
    colors: { back: 0x5c7f9c, side: 0x7397b1, belly: 0x93b2c4, fin: 0x4a6b88, edge: 0xe9f2f5, disc: 0x49657c },
  },
};
// The point that touches the host, and the slope of the disc along the head.
export function discOf(id) {
  const { x, y } = shapes[id === WHALESUCKER ? "whale" : "shark"].disc;
  return { x, y: y + 0.004 };
}

function build({ rows, disc, fins, chest, tail, colors }, striped) {
  const { surface, oval, fin, hull, finish } = builder();
  const [back, side, belly, dark, edge, plate] = [
    colors.back, colors.side, colors.belly, colors.fin, colors.edge, colors.disc,
  ].map(tint);
  hull(rows, (x, y, z, up) => {
    const c = belly.clone().lerp(side, smoothstep(up, -0.8, -0.1)).lerp(back, smoothstep(up, 0.1, 0.8));
    if (!striped) return c;
    // A dark band runs from the jaw through the eye to the tail, between two
    // pale lines.
    const off = abs(up - 0.02),
      wide = 0.27 + 0.3 * smoothstep(x, 0.1, 0.4);
    c.lerp(edge, 0.75 * (1 - smoothstep(abs(off - wide - 0.12), 0.05, 0.14)));
    return c.lerp(dark, 1 - smoothstep(off, wide - 0.08, wide + 0.05));
  });
  // The disc: a soft pale rim around two rows of plates.
  surface(170, 30, (u, v) => {
    const a = lerp(-1, 1, u),
      b = lerp(-1, 1, v) * sqrt(Math.max(0, 1 - a * a));
    const r = Math.hypot(a, b);
    const inside = 1 - smoothstep(r, 0.84, 0.92);
    const middle = smoothstep(abs(b), 0.02, 0.07);
    // The plates slant towards the back on both sides of the midline.
    const comb = 0.5 + 0.5 * cos(PI * disc.plates * (a - 0.05 * abs(b)));
    const lift = r > 0.92 ? sqrt(Math.max(0, 1 - ((r - 0.92) / 0.08) ** 2)) : 1;
    const y = disc.y - 0.012 * (1 - lift) + 0.004 * (1 - inside) * lift -
      0.0035 * inside * (1 - comb * middle);
    const c = plate.clone().lerp(edge, 0.5 * inside * middle * comb ** 3)
      .lerp(back, 0.55 * (1 - inside));
    return [disc.x + a * disc.long, y, b * disc.wide, c];
  });
  // Fill the gap between the flat disc and the rounded head.
  oval(disc.x, disc.y - 0.017, 0, disc.long * 0.985, 0.014, disc.wide * 0.96, colors.back);
  const edged = (u, across) =>
    dark.clone().lerp(edge, striped
      ? 0.85 * smoothstep(u, 0.8, 0.95) * (1 - smoothstep(across, 0.2, 0.7))
      : 0.8 * smoothstep(u, 0.86, 0.97));
  // The long second back fin and the anal fin mirror each other.
  for (const up of [1, -1])
    fin(
      (u) => [
        lerp(fins.from, fins.from + 0.085, u),
        up * (fins.root[0] * 0.92 + fins.high * u ** 0.8),
        0,
      ],
      (u) => [
        fins.to + 0.02 * u - 0.05 * sin(PI * u),
        up * (fins.root[1] + 0.02 * u),
        0,
      ],
      [0, 0, 1],
      0.004,
      edged,
    );
  for (const s of [1, -1]) {
    fin(
      (u) => [chest.x + chest.long * u, chest.y + 0.006 * u, s * (chest.z - 0.008 + chest.out * u ** 0.8)],
      (u) => [
        chest.x + 0.045 + (chest.long - 0.045) * u + 0.018 * sin(PI * u),
        chest.y - 0.016 + 0.018 * u,
        s * (chest.z - 0.012 + 0.75 * chest.out * u),
      ],
      [0, 1, 0],
      0.004,
      edged,
    );
    // Pelvic fins fold against the belly.
    fin(
      (u) => [chest.x + 0.03 + 0.1 * u, -0.045 - 0.02 * u, s * (0.012 + 0.03 * u)],
      (u) => [chest.x + 0.07 + 0.07 * u, -0.047 - 0.008 * u, s * (0.01 + 0.014 * u)],
      [0, 1, 0],
      0.003,
      edged,
    );
    fin(
      (u) => [tail.from + (0.5 - tail.from) * u ** 0.9, s * (0.004 + tail.spread * u), 0],
      (u) => [
        lerp(0.468, 0.5, u) - tail.fork * (1 - u),
        s * tail.spread * 0.9 * u * 0.9,
        0,
      ],
      [0, 0, 1],
      0.004,
      (u, across) => dark.clone().lerp(edge, 0.8 * smoothstep(u, 0.85, 0.97)),
    );
    const eye = rows[2][0] + 0.03,
      z = rows[2][3] * 1.04;
    oval(eye, 0.002, s * z, 0.0115, 0.0115, 0.005, striped ? 0xc9b98a : 0xd3dcd6);
    oval(eye, 0.002, s * (z + 0.003), 0.007, 0.007, 0.0035, 0x0b1013);
    // The lower jaw sticks out below the mouth line.
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      oval(
        lerp(-0.498, eye - 0.022, u),
        lerp(-0.006, -0.018, u),
        s * lerp(0.007, z * 0.93, u ** 0.6),
        0.0055, 0.0013, 0.002, 0x20292d,
      );
    }
  }
  return finish();
}

const geometries = new Map();
export function makeSucker(id) {
  const kind = id === WHALESUCKER ? "whale" : "shark";
  if (!geometries.has(kind))
    geometries.set(kind, build(shapes[kind], kind === "shark"));
  const mat = new T.MeshPhysicalMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.45,
    clearcoat: 0.25,
    // It fades in and out together with its shark.
    transparent: true,
    forceSinglePass: true,
  });
  const phase = { value: Math.random() * 6 },
    speed = { value: 2 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.beat = phase;
    shader.vertexShader =
      "uniform float beat;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec3 transformed=position;
      float bend=smoothstep(-.16,.5,position.x);
      transformed.z+=.085*bend*bend*sin(beat-position.x*6.);
      float blade=smoothstep(.05,.13,abs(position.z))*(1.-smoothstep(-.02,.1,position.x));
      transformed.y+=.012*blade*sin(beat*.7);
    `,
      );
  };
  const group = new T.Group();
  group.add(new T.Mesh(geometries.get(kind), mat));
  group.userData = { mat, phase, speed, soft: true };
  return group;
}
