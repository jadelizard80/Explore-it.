import * as T from "three";
import { builder } from "./cetaceanModels.js";
import { FIRST_DEEP, WHALE_SHARK } from "../config/balance.js";
import { common } from "../world/ocean.js";

// The whale shark and the animals of the deep trenches. Every animal faces -X
// and is about one unit long. A model has up to three parts: solid skin, clear
// skin and light organs. All three bend with the same movement, written as
// GLSL that changes "p". "beat" is the time of the swimming movement.
const { sin, cos, abs, PI, max, min, sqrt, exp } = Math;
const { lerp, smoothstep, clamp } = T.MathUtils;
const C = (hex) => new T.Color(hex);
const mix = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
const both = [-1, 1];

// ---- Shapes shared by many animals
// Back, flank and belly colours, from "up" = 1 on the back to -1 below.
const coat = (back, flank, belly) => {
  const [a, b, c] = [back, flank, belly].map(C);
  return (x, y, z, up) => mix(mix(c, b, smoothstep(up, -0.8, -0.1)), a, smoothstep(up, 0.1, 0.85));
};
function tube(b, points, r0, r1, color, m = 24, n = 8) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  const { normals, binormals } = curve.computeFrenetFrames(m);
  const tint = typeof color === "function" ? color : () => C(color);
  b.surface(m, n, (u, v) => {
    const p = curve.getPointAt(u),
      k = Math.round(u * m),
      a = 2 * PI * v,
      r = lerp(r0, r1, u) * sqrt(min(1, 40 * u + 0.02, 40 * (1 - u) + 0.02));
    p.addScaledVector(normals[k], r * cos(a)).addScaledVector(binormals[k], r * sin(a));
    return [p.x, p.y, p.z, tint(u)];
  });
}
// A thin fin between a base line and an edge line, with visible rays.
function web(b, base, edge, color, rays = 14, skin = 0.55) {
  const ray = C(color),
    film = ray.clone().multiplyScalar(skin);
  b.surface(rays * 4, 5, (u, v) => {
    const from = base(u),
      to = edge(u);
    return [
      ...from.map((c, k) => lerp(c, to[k], v)),
      mix(film, ray, (0.5 + 0.5 * cos(2 * PI * rays * u)) ** 2 + 0.25 * (1 - v)),
    ];
  });
}
// A fin along the back or the belly. "tall" gives its height along the base.
const median = (b, x0, x1, line, tall, color, { rays = 18, lean = 0.4, skin } = {}) =>
  web(
    b,
    (u) => [lerp(x0, x1, u), line(u), 0],
    (u) => [lerp(x0, x1, u) + lean * abs(tall(u)), line(u) + tall(u), 0],
    color,
    rays,
    skin,
  );
const tail = (b, x, y, root, length, spread, fork, color, rays = 12) =>
  web(
    b,
    (u) => [x, y + (2 * u - 1) * root, 0],
    (u) => {
      const a = 2 * u - 1;
      return [x + length * (1 - fork * (1 - abs(a) ** 1.4) - 0.25 * a ** 6), y + a * spread, 0];
    },
    color,
    rays,
  );
// A pair of fins on the sides. "back" sweeps them and "drop" lowers them.
function pair(b, [x, y, z], root, length, wide, color, { back = 0.6, drop = 0.4, out = 0.7, rays = 9, skin } = {}) {
  for (const s of both)
    web(
      b,
      (u) => [x + u * root, y - 0.2 * root * u, s * z],
      (u) => {
        const l = length * (0.75 + 0.25 * sin(PI * u));
        return [x + back * l + (u - 0.3) * wide, y - drop * l - 0.25 * wide * u, s * (z + out * l)];
      },
      color,
      rays,
      skin,
    );
}
function eyes(b, x, y, z, r, iris, { flat = 0.55, pupil = 0.55, dark = 0x050507, forward = 0.15 } = {}) {
  for (const s of both) {
    b.oval(x, y, s * z, r, r, r * flat, iris);
    b.oval(x - forward * r, y, s * (z + r * flat * 0.62), r * pupil, r * pupil, r * flat * 0.5, dark);
    b.oval(x - 0.4 * r, y + 0.35 * r, s * (z + r * flat * 0.98), r * 0.13, r * 0.13, r * 0.08, 0xffffff);
  }
}
// A curved tooth from its root to its tip.
const tooth = (b, from, to, r, color = 0xe9e2cf) =>
  tube(b, [from, from.map((c, k) => lerp(c, to[k], 0.5) - (k ? 0 : r * 0.8)), to], r, r * 0.08, color, 6, 6);
const mouthLine = (b, points, r = 0.004, color = 0x0a0708) => {
  for (const s of both) tube(b, points.map(([x, y, z]) => [x, y, s * z]), r, r * 0.6, color, 14, 6);
};
const row = (l, n, at, r, color) => {
  for (let k = 0; k < n; k++)
    for (const s of both) {
      const [x, y, z] = at(k / (n - 1));
      l.oval(x, y, s * z, r, r, r * 0.6, color);
    }
};

// ---- Movements
const swim = (amount = 0.12, waves = 5.4, still = 0) =>
  `float u=clamp((p.x+.5-${still.toFixed(2)})/${(1 - still).toFixed(2)},0.,1.4);
   p.z+=sin(beat-u*${waves.toFixed(1)})*(.003+${amount.toFixed(3)}*u*u);`;
const eel = (amount) =>
  `float u=p.x+.5; p.z+=sin(beat-u*13.)*(.004+${amount.toFixed(3)}*u); p.y+=.3*sin(beat*.7-u*8.)*${amount.toFixed(3)}*u;`;
// Fins at the sides wave a little too.
const flutter = "p.y+=.18*max(0.,abs(p.z)-.09)*sin(beat*1.3+p.x*8.);";

// ---- The animals. b is solid skin, c is clear skin and l is light.
const animals = {};
let next = FIRST_DEEP;
const add = (animal) => (animals[next++] = animal);

animals[WHALE_SHARK] = {
  rough: 0.55,
  gloss: 0.25,
  pace: 0.8,
  move: `float u=clamp(p.x+.35,0.,1.); p.z+=.13*u*u*sin(beat-u*4.);`,
  // Pale spots in rows between pale bars, as on the real back.
  pattern: `
    float up=smoothstep(-.03,.012,body.y);
    vec2 q=vec2(body.x*24.,atan(body.y+.045,abs(body.z))*7.5);
    if(body.x<-.33) q*=1.7;
    vec2 cell=floor(q),f=fract(q)-.5;
    f+=.22*vec2(sin(cell.y*7.+cell.x*3.),cos(cell.x*5.+cell.y));
    float spot=1.-smoothstep(.15,.24,length(f));
    float bar=(1.-smoothstep(.03,.08,abs(fract(q.x*.5+.02*sin(q.y*3.))-.5)))*.35*step(-.33,body.x);
    color=mix(color,vec3(.66,.72,.70),max(spot*.85,bar)*up*smoothstep(-.5,-.47,body.x)*(1.-smoothstep(.3,.46,body.x)));
    // Five long gill slits in front of the side fins.
    float g=(body.x+.262)/.0165;
    float slit=(1.-smoothstep(.05,.13,abs(fract(g)-.5)))*step(0.,g)*step(g,5.);
    color*=1.-.8*slit*smoothstep(-.075,-.05,body.y)*(1.-smoothstep(.0,.03,body.y))*step(.03,abs(body.z));
  `,
  build(b) {
    const skin = coat(0x37495a, 0x4a5f70, 0xd9dedb);
    b.hull(
      [
        [-0.5, -0.012, -0.03, 0.0],
        [-0.497, 0.006, -0.046, 0.075],
        [-0.48, 0.017, -0.06, 0.092],
        [-0.43, 0.033, -0.078, 0.1],
        [-0.34, 0.052, -0.096, 0.1],
        [-0.22, 0.072, -0.1, 0.094],
        [-0.08, 0.084, -0.094, 0.084],
        [0.06, 0.074, -0.08, 0.066],
        [0.2, 0.05, -0.055, 0.044],
        [0.32, 0.028, -0.026, 0.024],
        [0.4, 0.018, -0.01, 0.015],
        [0.43, 0.014, -0.002, 0.004],
      ],
      (x, y, z, up) => skin(x, y, z, up + 0.12),
    );
    // The wide mouth is at the very front.
    for (const s of both)
      tube(b, [[-0.499, -0.02, 0], [-0.497, -0.021, s * 0.045], [-0.484, -0.024, s * 0.08], [-0.462, -0.03, s * 0.097]], 0.0062, 0.003, 0x10161b, 20, 8);
    for (const s of both) {
      b.oval(-0.452, -0.012, s * 0.0985, 0.0075, 0.0075, 0.005, 0x0b0e12);
      b.oval(-0.455, -0.009, s * 0.1025, 0.0016, 0.0016, 0.001, 0xffffff);
      b.oval(-0.436, -0.008, s * 0.1, 0.004, 0.005, 0.003, 0x1c262e);
      // Three ridges run along each side.
      for (const [y, z, r] of [[0.062, 0.045, 0.004], [0.036, 0.073, 0.0045], [-0.004, 0.088, 0.004]])
        tube(b, [[-0.24, y * 0.93, s * z * 1.04], [-0.08, y * 1.12, s * z * 0.98], [0.1, y * 0.86, s * z * 0.72], [0.28, y * 0.45, s * z * 0.36]], r, r * 0.6, 0x556b7c, 30, 8);
      b.fin(
        (u) => [-0.2 + 0.17 * u ** 1.15, -0.062 - 0.075 * u, s * (0.07 + 0.2 * u)],
        (u) => [-0.115 + 0.1 * u - 0.012 * sin(PI * u), -0.066 - 0.07 * u, s * (0.07 + 0.2 * u)],
        [0, 0.94, s * 0.34],
        0.011,
        (u, across, a) => mix(C(0xc9d0cf), C(0x3b4e5f), sin(a) > 0 ? 1 : 0.1),
      );
      b.fin(
        (u) => [0.14 + 0.055 * u, -0.055 - 0.03 * u, s * (0.035 + 0.045 * u)],
        (u) => [0.185 + 0.022 * u, -0.05 - 0.034 * u, s * (0.035 + 0.045 * u)],
        [0, 0.8, s * 0.6],
        0.005,
        () => C(0x4a5f70),
      );
    }
    const dark = () => C(0x3b4e5f);
    // Two back fins, and a tall tail that stands upright.
    b.fin((u) => [0.0 + 0.1 * u ** 0.9, 0.07 + 0.088 * u, 0], (u) => [0.105 + 0.012 * u - 0.012 * sin(PI * u), 0.055 + 0.1 * u, 0], [0, 0, 1], 0.009, dark);
    b.fin((u) => [0.19 + 0.045 * u, 0.045 + 0.034 * u, 0], (u) => [0.235 + 0.01 * u, 0.037 + 0.04 * u, 0], [0, 0, 1], 0.005, dark);
    b.fin((u) => [0.375 + 0.12 * u ** 1.1, 0.012 + 0.205 * u, 0], (u) => [0.44 + 0.062 * u - 0.026 * sin(PI * u), -0.002 + 0.215 * u, 0], [0, 0, 1], 0.007, dark);
    b.fin((u) => [0.38 + 0.06 * u, -0.004 - 0.095 * u, 0], (u) => [0.44 + 0.012 * u - 0.012 * sin(PI * u), 0.006 - 0.103 * u, 0], [0, 0, 1], 0.006, dark);
  },
};

// Barreleye
add({
  rough: 0.5,
  turn: 0.35,
  move: swim(0.07, 5, 0.25) + flutter,
  pattern: `vec2 q=vec2(body.x*34.+floor(body.y*30.)*.5,body.y*30.); vec2 f=fract(q)-.5;
    float scale=smoothstep(.62,.36,length(f*vec2(1.,1.1)));
    if(body.x>-.17) color*=.62+.55*scale;`,
  build(b, c, l) {
    const skin = coat(0x3a2d27, 0x57463c, 0x2e2420);
    b.hull(
      [
        [-0.5, -0.105, -0.11, 0],
        [-0.48, -0.085, -0.125, 0.02],
        [-0.42, -0.06, -0.15, 0.05],
        [-0.32, -0.035, -0.175, 0.078],
        [-0.22, 0.03, -0.19, 0.095],
        [-0.15, 0.125, -0.19, 0.098],
        [-0.02, 0.145, -0.17, 0.088],
        [0.12, 0.11, -0.12, 0.062],
        [0.24, 0.055, -0.06, 0.032],
        [0.31, 0.035, -0.035, 0.015],
      ],
      skin,
    );
    // The clear dome, filled with fluid, and the green eyes inside it.
    c.surface(26, 34, (u, v) => {
      const a = PI * u,
        w = PI * v;
      return [-0.3 - 0.17 * cos(a), -0.07 + 0.185 * sin(a) * sin(w), 0.088 * sin(a) * cos(w), C(0x9fd0d8)];
    });
    for (const s of both) {
      tube(b, [[-0.27, -0.035, s * 0.036], [-0.272, 0.01, s * 0.037], [-0.274, 0.05, s * 0.038]], 0.033, 0.031, 0x2f6d3c, 12, 18);
      b.oval(-0.274, 0.053, s * 0.038, 0.031, 0.02, 0.031, 0x62e06d);
      b.oval(-0.274, 0.066, s * 0.038, 0.018, 0.011, 0.018, 0x0c3a17);
      // What look like eyes are its nostrils.
      b.oval(-0.452, -0.07, s * 0.034, 0.014, 0.014, 0.01, 0x15110f);
    }
    l.oval(-0.274, 0.062, 0.038, 0.026, 0.014, 0.026, 0x2f9a3e);
    l.oval(-0.274, 0.062, -0.038, 0.026, 0.014, 0.026, 0x2f9a3e);
    mouthLine(b, [[-0.497, -0.108, 0.004], [-0.47, -0.11, 0.026], [-0.44, -0.118, 0.043]]);
    const fin = 0x5b4a42;
    tail(b, 0.3, 0, 0.034, 0.17, 0.15, 0.5, fin, 14);
    median(b, 0.1, 0.24, (u) => lerp(0.115, 0.055, u), (u) => 0.12 * (1 - u) ** 0.6 + 0.02, fin, { rays: 10 });
    median(b, 0.08, 0.25, (u) => lerp(-0.13, -0.055, u), (u) => -0.11 * (1 - u) ** 0.6 - 0.02, fin, { rays: 11 });
    pair(b, [-0.13, -0.1, 0.088], 0.05, 0.22, 0.14, fin, { back: 0.7, drop: 0.05, out: 0.75, rays: 12 });
    pair(b, [0.0, -0.16, 0.05], 0.05, 0.2, 0.12, fin, { back: 0.75, drop: 0.45, out: 0.5, rays: 9 });
  },
});

// Dumbo octopus. Its bell stands up and the arms with their web hang down.
add({
  rough: 0.42,
  gloss: 0.4,
  turn: 0.35,
  tilt: 0.12,
  move: `
    // The ears beat, and the skirt opens and closes.
    float ear=max(0.,abs(p.z)-.16)*step(.08,p.y);
    p.y+=.6*ear*sin(beat); p.x+=.35*ear*cos(beat);
    float hang=max(0.,-.02-p.y);
    p.xz*=1.+.75*hang*sin(beat*.5); p.y+=.12*hang*cos(beat*.5);`,
  build(b) {
    const skin = C(0xe79a7e),
      pale = C(0xf6cdb6),
      deep = C(0xb9604f);
    // Mantle
    b.surface(40, 40, (u, v) => {
      const a = 2 * PI * v,
        h = lerp(0.37, 0.0, u);
      const r = 0.185 * sqrt(max(0, 1 - (1 - min(1, u * 1.55)) ** 2.4)) * lerp(1, 0.86, smoothstep(u, 0.55, 1));
      return [r * cos(a) * 1.06, h, r * sin(a), mix(skin, pale, 0.45 * (0.5 + 0.5 * cos(a + PI)) + 0.2 * u)];
    });
    // Eight arms join in a web that opens like an umbrella.
    b.surface(36, 96, (u, v) => {
      const a = 2 * PI * v,
        arm = (0.5 + 0.5 * cos(8 * a)) ** 1.5;
      const long = u * lerp(0.74, 1, arm);
      const r = 0.155 + 0.24 * long ** 0.75 - 0.05 * long ** 4 + 0.012 * arm * (1 - u);
      const y = 0.015 - 0.33 * long ** 1.25 + 0.02 * arm;
      return [r * cos(a), y, r * sin(a), mix(mix(skin, deep, 0.75 * u * (1 - arm)), pale, arm * 0.55)];
    });
    // Suckers along the inside of the arms.
    for (let k = 0; k < 8; k++)
      for (let j = 1; j < 8; j++) {
        const a = (k * PI) / 4,
          u = j / 8,
          r = 0.15 + 0.24 * u ** 0.75 - 0.05 * u ** 4;
        b.oval(r * cos(a), 0.02 - 0.33 * u ** 1.25, r * sin(a), 0.009, 0.009, 0.009, 0xfbe6da);
      }
    // The two fins that look like ears.
    for (const s of both)
      b.fin(
        (u) => [-0.05 - 0.03 * sin(PI * u), 0.24 + 0.07 * sin(PI * u * 0.8), s * (0.14 + 0.24 * u)],
        (u) => [0.075 + 0.05 * sin(PI * u) - 0.075 * u, 0.215 + 0.05 * u, s * (0.14 + 0.24 * u)],
        [0.2, 0.98, 0],
        0.018,
        (u, across) => mix(skin, pale, 0.25 + 0.5 * u),
      );
    for (const s of both) {
      b.oval(-0.125, 0.075, s * 0.115, 0.036, 0.04, 0.036, 0xf2b9a0);
      b.oval(-0.141, 0.077, s * 0.128, 0.027, 0.03, 0.026, 0x120d14);
      b.oval(-0.16, 0.089, s * 0.139, 0.006, 0.006, 0.005, 0xffffff);
    }
  },
});

// Fangtooth
add({
  rough: 0.6,
  move: swim(0.09, 5, 0.2) + flutter,
  pattern: `float n=grain(body.xy*34.); color*=.6+.75*n;
    // Grooves run over the bony head.
    if(body.x<-.12) color*=.72+.28*smoothstep(.0,.16,abs(sin(body.x*36.+4.*sin(body.y*18.))));`,
  build(b) {
    const skin = coat(0x4a3a33, 0x5a463c, 0x3c2f2a);
    b.hull(
      [
        [-0.47, 0.03, 0.0, 0.0],
        [-0.45, 0.075, 0.005, 0.045],
        [-0.38, 0.15, -0.01, 0.075],
        [-0.27, 0.215, -0.17, 0.1],
        [-0.14, 0.235, -0.225, 0.108],
        [0.0, 0.205, -0.19, 0.09],
        [0.14, 0.13, -0.115, 0.058],
        [0.26, 0.06, -0.055, 0.028],
        [0.33, 0.042, -0.04, 0.016],
      ],
      skin,
    );
    // The lower jaw drops open.
    b.hull(
      [
        [-0.5, -0.105, -0.118, 0.0],
        [-0.48, -0.09, -0.14, 0.04],
        [-0.4, -0.085, -0.175, 0.068],
        [-0.29, -0.06, -0.205, 0.085],
        [-0.18, -0.04, -0.21, 0.09],
        [-0.1, -0.08, -0.18, 0.05],
      ],
      skin,
    );
    b.oval(-0.33, -0.035, 0, 0.1, 0.07, 0.06, 0x2a0f12);
    for (const s of both) {
      tooth(b, [-0.465, -0.098, s * 0.03], [-0.462, 0.055, s * 0.036], 0.0135);
      tooth(b, [-0.43, -0.09, s * 0.052], [-0.428, 0.02, s * 0.056], 0.01);
      tooth(b, [-0.38, -0.085, s * 0.066], [-0.376, 0.0, s * 0.07], 0.008);
      tooth(b, [-0.44, 0.035, s * 0.034], [-0.45, -0.065, s * 0.04], 0.012);
      tooth(b, [-0.4, 0.02, s * 0.06], [-0.404, -0.06, s * 0.064], 0.009);
      tooth(b, [-0.34, -0.005, s * 0.074], [-0.342, -0.06, s * 0.078], 0.007);
    }
    eyes(b, -0.325, 0.105, 0.082, 0.024, 0x8f8a80);
    const fin = 0x6b564a;
    tail(b, 0.325, 0, 0.04, 0.17, 0.13, 0.55, fin);
    median(b, -0.06, 0.2, (u) => lerp(0.215, 0.09, u), (u) => 0.1 * sin(PI * min(1, u * 0.75 + 0.22)), fin, { rays: 15 });
    median(b, 0.12, 0.24, (u) => lerp(-0.12, -0.06, u), (u) => -0.07 * (1 - 0.6 * u), fin, { rays: 9 });
    pair(b, [-0.13, -0.04, 0.1], 0.04, 0.17, 0.11, fin, { drop: 0.1 });
    pair(b, [-0.05, -0.2, 0.05], 0.03, 0.11, 0.06, fin, { drop: 0.8, out: 0.3 });
  },
});

// Stoplight loosejaw
add({
  rough: 0.45,
  gloss: 0.35,
  move: swim(0.12, 6, 0.2),
  build(b, c, l) {
    const skin = coat(0x2b2829, 0x37312f, 0x242021);
    b.hull(
      [
        [-0.44, 0.03, 0.02, 0],
        [-0.42, 0.055, 0.008, 0.024],
        [-0.36, 0.078, -0.005, 0.04],
        [-0.27, 0.084, -0.045, 0.05],
        [-0.15, 0.08, -0.07, 0.05],
        [0.02, 0.067, -0.064, 0.042],
        [0.2, 0.045, -0.042, 0.028],
        [0.36, 0.022, -0.02, 0.012],
        [0.42, 0.017, -0.015, 0.006],
      ],
      skin,
    );
    // Its jaw has no floor, only two thin bars and a strap.
    for (const s of both) {
      tube(b, [[-0.27, -0.03, s * 0.048], [-0.33, -0.12, s * 0.052], [-0.42, -0.16, s * 0.036], [-0.5, -0.165, 0]], 0.0105, 0.007, 0x3d3533, 26, 8);
      for (let k = 0; k < 7; k++) {
        const u = k / 6,
          x = lerp(-0.485, -0.32, u),
          z = lerp(0.012, 0.052, sqrt(u)),
          y = lerp(-0.163, -0.108, u * u);
        tooth(b, [x, y, s * z], [x + 0.008, y + lerp(0.052, 0.024, u), s * z], 0.0045);
        tooth(b, [lerp(-0.435, -0.3, u), 0.012 - 0.03 * u, s * lerp(0.012, 0.046, sqrt(u))], [lerp(-0.437, -0.302, u), -0.028 - 0.028 * u, s * lerp(0.014, 0.049, sqrt(u))], 0.004);
      }
    }
    tube(b, [[-0.49, -0.163, 0], [-0.38, -0.115, 0], [-0.27, -0.045, 0]], 0.0045, 0.006, 0x6e2b2c, 20, 7);
    eyes(b, -0.352, 0.043, 0.036, 0.021, 0x6f8a86);
    for (const s of both) {
      l.oval(-0.326, 0.012, s * 0.047, 0.021, 0.0105, 0.007, 0xff2a16);
      l.oval(-0.292, 0.036, s * 0.05, 0.0085, 0.0085, 0.006, 0x3dff9c);
    }
    row(l, 15, (u) => [lerp(-0.24, 0.34, u), lerp(-0.052, -0.014, u), lerp(0.034, 0.012, u)], 0.0028, 0x5fd6ff);
    const fin = 0x4b4340;
    tail(b, 0.415, 0, 0.016, 0.085, 0.06, 0.5, fin, 9);
    median(b, 0.2, 0.385, (u) => lerp(0.044, 0.02, u), (u) => 0.055 * (1 - 0.6 * u), fin, { rays: 14 });
    median(b, 0.2, 0.385, (u) => lerp(-0.042, -0.018, u), (u) => -0.055 * (1 - 0.6 * u), fin, { rays: 14 });
    pair(b, [0.0, -0.06, 0.025], 0.02, 0.13, 0.05, fin, { back: 0.8, drop: 0.4, out: 0.3, rays: 6 });
  },
});

// Tripod fish
add({
  rough: 0.45,
  turn: 0.35,
  // The long rays stay on the mud while the fish sways in the current.
  move: `float u=p.x+.5; p.z+=.012*sin(beat*.5)*smoothstep(-.47,0.,p.y); if(p.y>-.09) p.z+=.02*u*u*sin(beat-u*5.);`,
  build(b) {
    const skin = coat(0x8d8578, 0xc1b8a8, 0xe4dccb);
    b.hull(
      [
        [-0.48, -0.004, -0.012, 0],
        [-0.465, 0.014, -0.028, 0.022],
        [-0.4, 0.035, -0.042, 0.036],
        [-0.3, 0.05, -0.05, 0.043],
        [-0.12, 0.05, -0.05, 0.04],
        [0.06, 0.038, -0.038, 0.031],
        [0.22, 0.024, -0.024, 0.018],
        [0.31, 0.022, -0.02, 0.009],
      ],
      (x, y, z, up) => mix(skin(x, y, z, up), C(0x5b5249), 0.75 * (smoothstep(cos(x * 40), 0.75, 0.95) * (x > -0.3 ? 1 : 0))),
    );
    eyes(b, -0.42, 0.018, 0.033, 0.008, 0x2b2b30);
    mouthLine(b, [[-0.479, -0.01, 0.004], [-0.44, -0.012, 0.031], [-0.39, -0.022, 0.038]], 0.003);
    // The two belly fins and the tail each end in one long stiff ray.
    const ray = (u) => mix(C(0xe9dfcd), C(0x8a7f70), u);
    for (const s of both) {
      tube(b, [[-0.16, -0.04, s * 0.03], [-0.2, -0.2, s * 0.12], [-0.23, -0.47, s * 0.24]], 0.0085, 0.0035, ray, 24, 8);
      pair(b, [-0.16, -0.035, 0.03], 0.03, 0.11, 0.05, 0xb9ae9d, { drop: 0.6, out: 0.4, rays: 5 });
      // Feathery feelers point up and forward to feel passing food.
      for (let k = 0; k < 6; k++) {
        const a = k / 5;
        tube(b, [[-0.27, 0.025, s * 0.042], [-0.3 + 0.08 * a, 0.1 + 0.03 * a, s * (0.1 + 0.03 * a)], [-0.4 + 0.3 * a, 0.2 + 0.04 * sin(PI * a), s * (0.15 + 0.05 * a)]], 0.0038, 0.0012, 0xd9cfbe, 14, 5);
      }
    }
    tube(b, [[0.3, -0.012, 0], [0.36, -0.2, 0], [0.42, -0.47, 0]], 0.0085, 0.0035, ray, 24, 8);
    tail(b, 0.3, 0, 0.02, 0.13, 0.085, 0.5, 0xb9ae9d);
    median(b, -0.06, 0.06, (u) => lerp(0.049, 0.037, u), (u) => 0.095 * (1 - 0.7 * u), 0xb9ae9d, { rays: 9 });
    median(b, 0.05, 0.14, (u) => lerp(-0.037, -0.03, u), (u) => -0.07 * (1 - 0.7 * u), 0xb9ae9d, { rays: 7 });
  },
});

// Abyssal grenadier
add({
  rough: 0.5,
  move: swim(0.13, 7, 0.15) + flutter,
  pattern: `color*=.72+.5*grain(vec2(body.x*70.,body.y*90.));`,
  build(b) {
    const skin = coat(0x5d534d, 0x82766c, 0x4b4440);
    b.hull(
      [
        [-0.5, 0.004, -0.008, 0],
        [-0.488, 0.028, -0.018, 0.028],
        [-0.45, 0.058, -0.042, 0.053],
        [-0.38, 0.09, -0.07, 0.068],
        [-0.29, 0.106, -0.088, 0.067],
        [-0.19, 0.1, -0.085, 0.056],
        [-0.05, 0.068, -0.055, 0.036],
        [0.12, 0.038, -0.03, 0.019],
        [0.3, 0.017, -0.012, 0.008],
        [0.5, 0.003, 0, 0.002],
      ],
      skin,
    );
    eyes(b, -0.405, 0.026, 0.058, 0.027, 0x9fc4d6, { pupil: 0.62 });
    mouthLine(b, [[-0.474, -0.034, 0.016], [-0.43, -0.046, 0.05], [-0.385, -0.052, 0.062]]);
    tube(b, [[-0.425, -0.05, 0], [-0.43, -0.085, 0], [-0.418, -0.108, 0]], 0.004, 0.0015, 0xa99a8c, 10, 6);
    const fin = 0x6d6159;
    median(b, -0.24, -0.16, (u) => lerp(0.1, 0.092, u), (u) => 0.13 * (1 - u) ** 0.5, fin, { rays: 7, lean: 0.35 });
    median(b, -0.1, 0.49, (u) => 0.078 * (1 - u) ** 1.35, (u) => 0.026 * sin(PI * min(1, u + 0.14)), fin, { rays: 40 });
    median(b, -0.14, 0.49, (u) => -0.074 * (1 - u) ** 1.35, (u) => -0.05 * sin(PI * min(1, u * 0.8 + 0.2)), fin, { rays: 44 });
    pair(b, [-0.27, 0.005, 0.064], 0.03, 0.13, 0.05, fin, { drop: 0.1, out: 0.4 });
    pair(b, [-0.26, -0.08, 0.03], 0.02, 0.1, 0.03, fin, { drop: 0.6, out: 0.3, rays: 6 });
  },
});

// Slender snipe eel
add({
  rough: 0.4,
  gloss: 0.4,
  turn: 0.3,
  move: eel(0.05),
  build(b) {
    const skin = coat(0x8c7a68, 0x6d5d50, 0x3f3531);
    b.hull(
      [
        [-0.385, 0.004, -0.004, 0.004],
        [-0.37, 0.012, -0.01, 0.0085],
        [-0.34, 0.017, -0.016, 0.0125],
        [-0.29, 0.015, -0.014, 0.0105],
        [-0.15, 0.0165, -0.016, 0.0105],
        [0.05, 0.014, -0.0135, 0.008],
        [0.25, 0.009, -0.0085, 0.005],
        [0.5, 0.0014, -0.0014, 0.001],
      ],
      skin,
    );
    // Jaws like the beak of a wading bird, bent apart at the tips.
    tube(b, [[-0.375, 0.004, 0], [-0.43, 0.006, 0], [-0.475, 0.013, 0], [-0.5, 0.031, 0]], 0.0058, 0.0014, 0x8c7a68, 24, 8);
    tube(b, [[-0.375, -0.004, 0], [-0.43, -0.007, 0], [-0.47, -0.013, 0], [-0.492, -0.028, 0]], 0.0052, 0.0014, 0x6d5d50, 24, 8);
    eyes(b, -0.35, 0.004, 0.0095, 0.0085, 0x2e4256, { pupil: 0.7 });
    median(b, -0.29, 0.49, (u) => lerp(0.015, 0.001, u), (u) => 0.021 * sin(PI * min(1, u * 0.85 + 0.12)), 0x9d8d7c, { rays: 70, lean: 0.3 });
    median(b, -0.27, 0.49, (u) => lerp(-0.014, -0.001, u), (u) => -0.025 * sin(PI * min(1, u * 0.85 + 0.12)), 0x9d8d7c, { rays: 70, lean: 0.3 });
    pair(b, [-0.3, -0.002, 0.009], 0.008, 0.03, 0.015, 0x9d8d7c, { rays: 5 });
  },
});

// Telescopefish
add({
  rough: 0.18,
  metal: 0.75,
  gloss: 0.6,
  move: swim(0.09, 6, 0.2) + flutter,
  build(b) {
    const skin = coat(0x8b9aa4, 0xd4dde0, 0x9daab0);
    b.hull(
      [
        [-0.455, 0.0, -0.01, 0.006],
        [-0.44, 0.03, -0.035, 0.04],
        [-0.38, 0.05, -0.06, 0.05],
        [-0.28, 0.056, -0.066, 0.05],
        [-0.14, 0.05, -0.058, 0.042],
        [0.0, 0.034, -0.038, 0.026],
        [0.1, 0.02, -0.022, 0.013],
        [0.15, 0.016, -0.016, 0.008],
      ],
      skin,
    );
    for (const s of both) {
      // Two tubes with a lens at the end look straight ahead.
      tube(b, [[-0.4, 0.028, s * 0.026], [-0.45, 0.03, s * 0.027], [-0.482, 0.031, s * 0.028]], 0.023, 0.024, 0x6f7f8a, 12, 18);
      b.oval(-0.483, 0.031, s * 0.028, 0.013, 0.021, 0.021, 0x122a3c);
      b.oval(-0.494, 0.038, s * 0.024, 0.003, 0.005, 0.005, 0xffffff);
      for (let k = 0; k < 6; k++) {
        const u = k / 5;
        tooth(b, [lerp(-0.45, -0.36, u), -0.028 - 0.012 * u, s * lerp(0.02, 0.05, u)], [lerp(-0.458, -0.366, u), -0.05 - 0.012 * u, s * lerp(0.022, 0.053, u)], 0.0032);
      }
    }
    mouthLine(b, [[-0.455, -0.02, 0.012], [-0.41, -0.03, 0.048], [-0.33, -0.044, 0.052]], 0.0042, 0x22181a);
    const fin = 0xaab7bd;
    // The lower tail ray is as long as the body.
    tube(b, [[0.145, -0.012, 0], [0.24, -0.045, 0], [0.38, -0.075, 0], [0.5, -0.085, 0]], 0.006, 0.0012, 0xc6d0d4, 30, 7);
    tail(b, 0.145, 0, 0.015, 0.12, 0.075, 0.6, fin, 9);
    median(b, -0.02, 0.09, (u) => lerp(0.036, 0.021, u), (u) => 0.09 * (1 - 0.7 * u), fin, { rays: 10 });
    median(b, 0.02, 0.09, (u) => lerp(-0.034, -0.022, u), (u) => -0.06 * (1 - 0.7 * u), fin, { rays: 7 });
    // Fan-like side fins sit high on the body.
    pair(b, [-0.3, 0.035, 0.044], 0.06, 0.17, 0.16, fin, { back: 0.6, drop: -0.35, out: 0.75, rays: 16 });
  },
});

// Black swallower, with its last meal showing through the belly.
add({
  rough: 0.35,
  gloss: 0.5,
  move: swim(0.11, 6, 0.2) + flutter,
  build(b, c) {
    const skin = coat(0x2c2624, 0x40362f, 0x30282a);
    b.hull(
      [
        [-0.5, 0.012, 0.004, 0],
        [-0.48, 0.033, -0.006, 0.022],
        [-0.42, 0.055, -0.015, 0.038],
        [-0.31, 0.075, -0.03, 0.046],
        [-0.15, 0.078, -0.03, 0.042],
        [0.05, 0.062, -0.028, 0.032],
        [0.22, 0.042, -0.024, 0.02],
        [0.37, 0.022, -0.016, 0.009],
        [0.41, 0.02, -0.015, 0.006],
      ],
      skin,
    );
    b.hull(
      [
        [-0.485, -0.014, -0.022, 0],
        [-0.46, -0.016, -0.036, 0.022],
        [-0.38, -0.022, -0.05, 0.036],
        [-0.28, -0.022, -0.056, 0.036],
        [-0.2, -0.02, -0.04, 0.02],
      ],
      skin,
    );
    // The stomach hangs down like a balloon.
    c.surface(30, 36, (u, v) => {
      const a = PI * u,
        w = 2 * PI * v,
        r = sin(a) ** 0.8;
      return [-0.05 - 0.2 * cos(a), -0.125 + 0.125 * r * cos(w) + 0.02 * cos(a), 0.092 * r * sin(w), C(0x9a7480)];
    });
    b.oval(-0.05, -0.125, 0, 0.135, 0.045, 0.036, 0x8a8f92);
    b.oval(-0.15, -0.115, 0.03, 0.012, 0.012, 0.008, 0xd8d2be);
    b.oval(-0.15, -0.115, -0.03, 0.012, 0.012, 0.008, 0xd8d2be);
    web(b, () => [0.07, -0.13, 0], (u) => [0.125, -0.17 + 0.09 * u, 0], 0x8a8f92, 7);
    for (const s of both)
      for (let k = 0; k < 9; k++) {
        const u = k / 8;
        tooth(b, [lerp(-0.485, -0.33, u), 0.002 - 0.016 * u, s * lerp(0.01, 0.042, sqrt(u))], [lerp(-0.482, -0.328, u), -0.024 - 0.012 * u, s * lerp(0.012, 0.044, sqrt(u))], 0.0032);
      }
    eyes(b, -0.42, 0.03, 0.034, 0.014, 0xb9b3a0);
    const fin = 0x5a4c44;
    tail(b, 0.405, 0, 0.018, 0.095, 0.075, 0.6, fin, 10);
    median(b, -0.2, -0.07, (u) => 0.077, (u) => 0.055 * sin(PI * min(1, u * 0.8 + 0.2)), fin, { rays: 9 });
    median(b, 0.03, 0.34, (u) => lerp(0.062, 0.026, u), (u) => 0.06 * (1 - 0.65 * u), fin, { rays: 22 });
    median(b, 0.1, 0.34, (u) => lerp(-0.028, -0.018, u), (u) => -0.055 * (1 - 0.65 * u), fin, { rays: 20 });
    pair(b, [-0.24, 0.01, 0.044], 0.03, 0.15, 0.07, fin, { drop: 0.15, out: 0.5 });
  },
});

// Two round anglers share a body with a mouth that opens upward.
function angler(b, skin, { mouth = 1 } = {}) {
  b.hull(
    [
      [-0.4, 0.075, -0.06, 0],
      [-0.39, 0.12, -0.11, 0.055],
      [-0.33, 0.185, -0.18, 0.115],
      [-0.2, 0.225, -0.215, 0.155],
      [-0.04, 0.215, -0.2, 0.152],
      [0.12, 0.155, -0.145, 0.105],
      [0.23, 0.085, -0.08, 0.05],
      [0.29, 0.058, -0.056, 0.026],
    ],
    skin,
  );
  // Dark gape and the lower jaw that closes it from below.
  b.oval(-0.365, 0.005, 0, 0.05, 0.085 * mouth, 0.088, 0x16090c);
  for (const s of both) {
    tube(b, [[-0.42, -0.082, 0], [-0.4, -0.066, s * 0.06], [-0.345, -0.02, s * 0.108], [-0.31, 0.045, s * 0.118]], 0.022, 0.012, (u) => skin(0, 0, 0, -0.2), 24, 10);
    tube(b, [[-0.408, 0.095, 0], [-0.392, 0.092, s * 0.055], [-0.35, 0.075, s * 0.1], [-0.31, 0.045, s * 0.118]], 0.014, 0.01, (u) => skin(0, 0, 0, 0.6), 24, 10);
    for (let k = 0; k < 6; k++) {
      const u = (k + 0.5) / 6;
      tooth(b, [lerp(-0.418, -0.35, u * u), lerp(-0.068, -0.02, u * u), s * 0.1 * u], [lerp(-0.41, -0.348, u * u), lerp(-0.068, -0.02, u * u) + lerp(0.06, 0.035, u) * (k % 2 ? 0.7 : 1), s * 0.098 * u], 0.0055);
      tooth(b, [lerp(-0.405, -0.35, u * u), lerp(0.088, 0.07, u), s * 0.095 * u], [lerp(-0.41, -0.352, u * u), lerp(0.088, 0.07, u) - (k % 2 ? 0.04 : 0.026), s * 0.093 * u], 0.0048);
    }
  }
}
// Triplewart seadevil
add({
  rough: 0.65,
  turn: 0.6,
  move: swim(0.09, 4, 0.35) + flutter,
  pattern: `float n=grain(body.xy*26.+body.z*9.); color*=.62+.7*n;`,
  build(b, c, l) {
    angler(b, coat(0x3b2f2d, 0x4a3b37, 0x2f2625));
    eyes(b, -0.285, 0.115, 0.115, 0.016, 0x7f8f95);
    // The fishing rod and its glowing bait.
    tube(b, [[-0.31, 0.19, 0], [-0.36, 0.3, 0], [-0.44, 0.33, 0], [-0.485, 0.285, 0]], 0.009, 0.005, 0x4a3b37, 26, 8);
    l.oval(-0.49, 0.268, 0, 0.02, 0.024, 0.02, 0x8fe8ff);
    b.oval(-0.487, 0.29, 0, 0.013, 0.012, 0.013, 0x4a3b37);
    // The three warts.
    for (const [x, z, r] of [[0.0, 0, 0.026], [0.03, 0.045, 0.019], [0.03, -0.045, 0.019]]) b.oval(x, 0.212 - 0.1 * abs(z) - x * 0.3, z, r, r * 1.2, r, 0x6b544c);
    const fin = 0x5a4943;
    tail(b, 0.28, 0, 0.055, 0.21, 0.13, 0.12, fin, 9);
    median(b, 0.16, 0.26, (u) => lerp(0.13, 0.075, u), (u) => 0.1 * (1 - 0.3 * u), fin, { rays: 5 });
    median(b, 0.16, 0.26, (u) => lerp(-0.125, -0.072, u), (u) => -0.1 * (1 - 0.3 * u), fin, { rays: 5 });
    pair(b, [0.06, -0.02, 0.12], 0.04, 0.11, 0.09, fin, { drop: 0, rays: 10 });
  },
});
// Fanfin seadevil
add({
  rough: 0.65,
  turn: 0.6,
  move: `float u=length(p.yz)+max(0.,p.x); vec3 q=p;
    p.z+=.05*max(0.,u-.22)*sin(beat*.8+q.x*9.+q.y*7.); p.y+=.05*max(0.,u-.22)*sin(beat*.6+q.z*9.+q.x*5.);`,
  pattern: `float n=grain(body.xy*24.+body.z*9.); color*=.62+.7*n;`,
  build(b, c, l) {
    // A smaller body leaves room for the rays.
    const small = { ...b };
    for (const kind of ["surface", "oval", "hull"])
      small[kind] =
        kind === "surface"
          ? (m, n, point) => b.surface(m, n, (u, v) => { const [x, y, z, k] = point(u, v); return [x * 0.72 - 0.06, y * 0.72, z * 0.72, k]; })
          : kind === "oval"
            ? (x, y, z, w, h, d, k) => b.oval(x * 0.72 - 0.06, y * 0.72, z * 0.72, w * 0.72, h * 0.72, d * 0.72, k)
            : (rows, paint) => b.hull(rows.map(([x, t, u, w]) => [x * 0.72 - 0.06, t * 0.72, u * 0.72, w * 0.72]), paint);
    angler(small, coat(0x493b38, 0x5e4a45, 0x3a2f2d));
    eyes(b, -0.265, 0.085, 0.084, 0.011, 0x8f9aa0);
    tube(b, [[-0.28, 0.14, 0], [-0.33, 0.21, 0], [-0.385, 0.215, 0]], 0.006, 0.0035, 0x5e4a45, 16, 7);
    l.oval(-0.395, 0.208, 0, 0.011, 0.012, 0.011, 0xbfe9ff);
    // Long feelers fan out from the back, the belly, the tail and the sides.
    const ray = (from, to, bow) =>
      tube(b, [from, from.map((k, n) => lerp(k, to[n], 0.5) + bow[n]), to], 0.0042, 0.0012, (u) => mix(C(0x7d655d), C(0xd9c6bb), u), 16, 5);
    for (let k = 0; k < 17; k++) {
      const u = k / 16,
        a = lerp(-0.35, 1.05, u);
      for (const s of both) {
        const x = lerp(-0.12, 0.13, u),
          y = s * lerp(0.155, 0.055, u),
          long = 0.36 - 0.06 * cos(k * 2.6);
        ray([x, y, 0], [x + long * sin(a), y + s * long * cos(a), 0.07 * sin(k * 2.1)], [0.02, 0, 0]);
      }
    }
    for (let k = 0; k < 9; k++) {
      const a = lerp(-0.62, 0.62, k / 8);
      ray([0.145, 0.035 * a, 0], [0.145 + 0.36 * cos(a), 0.36 * sin(a), 0.04 * sin(k * 3)], [0, 0, 0]);
    }
    for (const s of both)
      for (let k = 0; k < 8; k++) {
        const a = lerp(-0.9, 0.9, k / 7);
        ray([-0.02, -0.01, s * 0.1], [0.12 + 0.07 * cos(a), -0.01 + 0.19 * sin(a), s * 0.27], [0, 0, s * 0.03]);
      }
  },
});

// Veiled bristlemouth
add({
  rough: 0.4,
  move: swim(0.13, 6, 0.15),
  build(b, c, l) {
    const skin = coat(0x4c3d37, 0x6e5a50, 0x3a2f2c);
    b.hull(
      [
        [-0.5, 0.0, -0.006, 0],
        [-0.48, 0.024, -0.022, 0.018],
        [-0.42, 0.045, -0.045, 0.033],
        [-0.32, 0.057, -0.063, 0.04],
        [-0.15, 0.055, -0.062, 0.038],
        [0.05, 0.047, -0.05, 0.03],
        [0.25, 0.032, -0.032, 0.018],
        [0.38, 0.024, -0.022, 0.009],
      ],
      skin,
    );
    mouthLine(b, [[-0.498, -0.004, 0.003], [-0.43, -0.022, 0.032], [-0.33, -0.032, 0.041]], 0.0045);
    eyes(b, -0.445, 0.02, 0.025, 0.0085, 0x9aa8a8);
    row(l, 11, (u) => [lerp(-0.36, 0.1, u), lerp(-0.055, -0.043, u), lerp(0.02, 0.014, u)], 0.0055, 0x7fe0ff);
    row(l, 8, (u) => [lerp(-0.3, 0.02, u), -0.026, lerp(0.039, 0.032, u)], 0.0045, 0x7fe0ff);
    const fin = 0x846f63;
    tail(b, 0.375, 0, 0.022, 0.12, 0.1, 0.62, fin, 10);
    median(b, 0.0, 0.17, (u) => lerp(0.049, 0.038, u), (u) => 0.08 * (1 - 0.65 * u), fin, { rays: 10 });
    median(b, 0.0, 0.26, (u) => lerp(-0.052, -0.031, u), (u) => -0.075 * (1 - 0.65 * u), fin, { rays: 14 });
    pair(b, [-0.29, -0.04, 0.036], 0.02, 0.1, 0.04, fin, { rays: 6 });
  },
});

// Giant cusk-eel
add({
  rough: 0.4,
  gloss: 0.3,
  move: swim(0.13, 6.4, 0.18) + flutter,
  pattern: `color*=.86+.22*grain(body.xy*22.);`,
  build(b) {
    const skin = coat(0xb8a48f, 0xd8c6b0, 0xeadfcf);
    b.hull(
      [
        [-0.5, 0.012, -0.008, 0],
        [-0.488, 0.045, -0.035, 0.035],
        [-0.45, 0.072, -0.062, 0.058],
        [-0.37, 0.092, -0.085, 0.074],
        [-0.25, 0.1, -0.098, 0.078],
        [-0.1, 0.09, -0.085, 0.063],
        [0.1, 0.064, -0.055, 0.038],
        [0.3, 0.034, -0.028, 0.017],
        [0.47, 0.01, -0.008, 0.005],
      ],
      skin,
    );
    eyes(b, -0.435, 0.032, 0.056, 0.0095, 0x31404a);
    mouthLine(b, [[-0.497, -0.016, 0.006], [-0.455, -0.03, 0.05], [-0.41, -0.038, 0.066]], 0.0055, 0x6d4a44);
    for (const s of both) b.oval(-0.478, 0.026, s * 0.03, 0.006, 0.006, 0.004, 0x5d463f);
    const fin = 0xb09a86;
    median(b, -0.24, 0.475, (u) => 0.1 * (1 - u) ** 0.75 + 0.006, (u) => 0.036 * sin(PI * min(1, u * 0.7 + 0.12)), fin, { rays: 60, skin: 0.72 });
    median(b, -0.06, 0.475, (u) => -0.08 * (1 - u) ** 0.85 - 0.005, (u) => -0.036 * sin(PI * min(1, u * 0.7 + 0.12)), fin, { rays: 48, skin: 0.72 });
    tail(b, 0.465, 0, 0.012, 0.04, 0.024, 0, fin, 7);
    pair(b, [-0.29, -0.025, 0.074], 0.03, 0.12, 0.07, fin, { drop: 0.2, out: 0.5, rays: 11 });
    for (const s of both) tube(b, [[-0.42, -0.07, s * 0.015], [-0.4, -0.115, s * 0.022], [-0.36, -0.145, s * 0.02]], 0.0045, 0.0015, 0xe4d5c1, 14, 6);
  },
});

// Mariana snailfish
add({
  rough: 0.3,
  gloss: 0.6,
  move: swim(0.15, 6, 0.2) + flutter,
  build(b, c) {
    const pink = C(0xf0b9b4),
      pale = C(0xf9dfd9),
      red = C(0xc4605c);
    b.hull(
      [
        [-0.5, 0.0, -0.02, 0],
        [-0.488, 0.04, -0.058, 0.045],
        [-0.44, 0.082, -0.09, 0.083],
        [-0.36, 0.105, -0.112, 0.1],
        [-0.25, 0.104, -0.112, 0.09],
        [-0.12, 0.082, -0.085, 0.06],
        [0.05, 0.056, -0.052, 0.032],
        [0.25, 0.034, -0.03, 0.015],
        [0.42, 0.014, -0.012, 0.005],
      ],
      // The organs show through the thin skin.
      (x, y, z, up) => mix(mix(pink, pale, smoothstep(up, -0.3, 0.7)), red, 0.55 * exp(-(((x + 0.27) / 0.06) ** 2)) * smoothstep(-up, -0.3, 0.7)),
    );
    eyes(b, -0.445, 0.032, 0.072, 0.0085, 0x15161c);
    mouthLine(b, [[-0.499, -0.018, 0.006], [-0.47, -0.026, 0.058], [-0.44, -0.028, 0.077]], 0.0045, 0xa85f5c);
    for (const s of both) for (let k = 0; k < 4; k++) b.oval(-0.475 + 0.035 * k, -0.045 - 0.008 * k, s * (0.062 + 0.009 * k), 0.0032, 0.0032, 0.002, 0x8c4a49);
    // A soft fin runs around the whole tail.
    const film = (u) => C(0xf3cfc9);
    c.surface(60, 4, (u, v) => [lerp(-0.2, 0.5, u), lerp(0.1, 0.004, u ** 0.8) + v * 0.045 * sin(PI * min(1, u + 0.12)), 0, film(u)]);
    c.surface(60, 4, (u, v) => [lerp(-0.14, 0.5, u), -lerp(0.09, 0.004, u ** 0.8) - v * 0.045 * sin(PI * min(1, u + 0.12)), 0, film(u)]);
    pair(b, [-0.3, -0.055, 0.092], 0.05, 0.13, 0.11, 0xf3cfc9, { back: 0.5, drop: 0.2, out: 0.75, rays: 14, skin: 0.85 });
  },
});

// Deep-sea lizardfish, propped up on its fins.
add({
  rough: 0.5,
  turn: 0.5,
  move: swim(0.05, 5, 0.4),
  pattern: `vec2 q=vec2(body.x*52.+floor(body.y*70.)*.5,body.y*70.); color*=.7+.4*smoothstep(.6,.3,length(fract(q)-.5));
    color*=.82+.3*grain(body.xz*18.);`,
  build(b) {
    const skin = coat(0x6d6459, 0x948875, 0xd9cfbb);
    b.hull(
      [
        [-0.5, 0.012, 0.0, 0.004],
        [-0.488, 0.024, -0.008, 0.034],
        [-0.44, 0.042, -0.024, 0.056],
        [-0.36, 0.058, -0.04, 0.066],
        [-0.25, 0.064, -0.05, 0.062],
        [-0.08, 0.058, -0.05, 0.053],
        [0.12, 0.042, -0.044, 0.036],
        [0.3, 0.024, -0.03, 0.019],
        [0.4, 0.016, -0.022, 0.01],
      ],
      skin,
    );
    for (const s of both) {
      b.oval(-0.405, 0.05, s * 0.032, 0.024, 0.018, 0.02, 0x847969);
      b.oval(-0.41, 0.055, s * 0.041, 0.016, 0.014, 0.012, 0xb9d29a);
      b.oval(-0.413, 0.057, s * 0.049, 0.008, 0.009, 0.006, 0x07090a);
      for (let k = 0; k < 13; k++) {
        const u = k / 12,
          x = lerp(-0.492, -0.35, u),
          z = lerp(0.022, 0.065, u ** 0.6);
        tooth(b, [x, 0.006 - 0.008 * u, s * z], [x + 0.004, (k % 2 ? -0.016 : 0.022) - 0.008 * u, s * (z + 0.003)], 0.003);
      }
    }
    mouthLine(b, [[-0.5, 0.004, 0.006], [-0.455, 0.0, 0.054], [-0.34, -0.01, 0.068]], 0.004, 0x2a1b1a);
    const fin = 0x7d7263;
    tail(b, 0.395, -0.003, 0.02, 0.105, 0.09, 0.6, fin);
    median(b, -0.16, 0.06, (u) => lerp(0.062, 0.048, u), (u) => 0.085 * (1 - 0.6 * u), fin, { rays: 14 });
    median(b, 0.12, 0.23, (u) => lerp(-0.043, -0.035, u), (u) => -0.04 * (1 - 0.4 * u), fin, { rays: 9 });
    pair(b, [-0.24, 0.0, 0.058], 0.03, 0.14, 0.08, fin, { drop: 0.1, out: 0.6, rays: 11 });
    // It rests on these.
    pair(b, [-0.15, -0.04, 0.035], 0.03, 0.13, 0.08, fin, { back: 0.3, drop: 0.38, out: 0.8, rays: 8 });
  },
});

// Pink coffinfish
add({
  rough: 0.7,
  turn: 0.75,
  move: `float leg=max(0.,-.12-p.y); p.x+=.6*leg*sin(beat+sign(p.z)*1.57); float u=max(0.,p.x-.1); p.z+=.35*u*u*sin(beat*.7);
    p.yz*=1.+.02*sin(beat*.35);`,
  pattern: `float n=grain(body.xy*46.+body.z*31.); color*=.78+.42*n;
    color=mix(color,vec3(.80,.33,.20),.35*smoothstep(.62,.75,grain(body.xy*9.+body.z*7.)));`,
  build(b) {
    const skin = coat(0xe07a86, 0xf09a9f, 0xf7d0cb);
    b.hull(
      [
        [-0.42, 0.02, -0.03, 0],
        [-0.41, 0.075, -0.085, 0.09],
        [-0.36, 0.14, -0.15, 0.17],
        [-0.25, 0.195, -0.19, 0.22],
        [-0.1, 0.205, -0.195, 0.222],
        [0.05, 0.165, -0.16, 0.17],
        [0.17, 0.1, -0.1, 0.09],
        [0.28, 0.06, -0.06, 0.045],
        [0.34, 0.05, -0.05, 0.025],
      ],
      skin,
    );
    // Its mouth points up in a grumpy frown.
    for (const s of both) tube(b, [[-0.415, 0.03, 0], [-0.402, 0.022, s * 0.06], [-0.37, -0.012, s * 0.125], [-0.35, -0.05, s * 0.15]], 0.011, 0.006, 0x9c3f4c, 22, 8);
    for (const s of both) {
      b.oval(-0.315, 0.115, s * 0.142, 0.036, 0.036, 0.028, 0xf4b0b2);
      b.oval(-0.33, 0.119, s * 0.155, 0.027, 0.027, 0.02, 0x4fc3b0);
      b.oval(-0.343, 0.121, s * 0.166, 0.015, 0.015, 0.011, 0x06090b);
      // Front fins work like feet, and a second pair stands under the chin.
      pair({ surface: (m, n, f) => s > 0 && b.surface(m, n, f) }, [-0.02, -0.13, 0.17], 0.06, 0.15, 0.11, 0xe8858f, { back: 0.25, drop: 0.75, out: 0.6, rays: 8, skin: 0.8 });
      tube(b, [[-0.27, -0.16, s * 0.07], [-0.28, -0.215, s * 0.1], [-0.31, -0.25, s * 0.115]], 0.024, 0.017, 0xe8858f, 12, 10);
    }
    b.oval(-0.385, 0.128, 0, 0.018, 0.013, 0.018, 0xfbe9e4);
    tail(b, 0.335, 0, 0.048, 0.14, 0.09, 0.05, 0xe8858f, 8);
    median(b, 0.07, 0.24, (u) => lerp(0.155, 0.075, u), (u) => 0.055 * sin(PI * (0.2 + 0.7 * u)), 0xe8858f, { rays: 9, skin: 0.8 });
  },
});

// Pointy-nosed blue chimaera
add({
  rough: 0.38,
  gloss: 0.4,
  turn: 0.5,
  // The wide side fins flap like wings.
  move: `float wing=max(0.,abs(p.z)-.06)*step(p.x,.12); p.y+=.95*wing*sin(beat*.8+p.x*3.);
    float u=max(0.,p.x+.1); p.z+=.22*u*u*sin(beat*.8-u*7.);`,
  pattern: `
    // Dark seams of sense organs cross the head and follow the side.
    float a=body.x*16.; float line=abs(body.y-.02-.012*sin(a));
    float seam=1.-smoothstep(.0012,.0032,line);
    if(body.x<-.2){ seam=max(seam,1.-smoothstep(.0015,.0035,abs(body.y+.03-.35*(body.x+.36)*(body.x+.36)*4.)));
      seam=max(seam,1.-smoothstep(.0015,.0035,abs(body.x+.3-.25*body.y-.6*body.y*body.y))*step(-.05,body.y)); }
    color*=1.-.6*seam*step(.01,abs(body.z));`,
  build(b) {
    const skin = coat(0x6f8fae, 0x86a5c0, 0x9db6c9);
    b.hull(
      [
        [-0.5, 0.0, -0.008, 0],
        [-0.48, 0.016, -0.02, 0.013],
        [-0.44, 0.04, -0.045, 0.034],
        [-0.38, 0.068, -0.075, 0.053],
        [-0.3, 0.088, -0.09, 0.062],
        [-0.18, 0.092, -0.085, 0.058],
        [-0.03, 0.07, -0.062, 0.04],
        [0.13, 0.04, -0.034, 0.02],
        [0.3, 0.014, -0.012, 0.007],
        [0.5, 0.002, -0.002, 0.001],
      ],
      skin,
    );
    eyes(b, -0.365, 0.03, 0.05, 0.023, 0x9fe0c4, { pupil: 0.6 });
    mouthLine(b, [[-0.425, -0.052, 0.006], [-0.41, -0.06, 0.026], [-0.385, -0.062, 0.04]], 0.0042, 0x31445a);
    for (const s of both) {
      b.oval(-0.43, -0.044, s * 0.016, 0.006, 0.006, 0.005, 0x31445a);
      tube(b, [[-0.255, 0.012, s * 0.0605], [-0.248, -0.02, s * 0.063], [-0.255, -0.05, s * 0.056]], 0.0032, 0.002, 0x41587a, 12, 6);
      b.fin(
        (u) => [-0.23 + 0.16 * u ** 1.1, -0.042 - 0.03 * u, s * (0.052 + 0.24 * u)],
        (u) => [-0.12 + 0.1 * u + 0.025 * sin(PI * u), -0.045 - 0.03 * u, s * (0.052 + 0.24 * u)],
        [0, 1, 0],
        0.006,
        (u) => mix(C(0x86a5c0), C(0x4d6a88), u),
      );
      b.fin(
        (u) => [0.0 + 0.07 * u, -0.055 - 0.035 * u, s * (0.03 + 0.09 * u)],
        (u) => [0.05 + 0.055 * u, -0.05 - 0.035 * u, s * (0.03 + 0.09 * u)],
        [0, 1, 0],
        0.005,
        () => C(0x5e7d9c),
      );
    }
    const fin = 0x5e7d9c;
    // A spine stands in front of the first back fin.
    tooth(b, [-0.2, 0.088, 0], [-0.135, 0.225, 0], 0.007, 0xd6dee2);
    median(b, -0.19, -0.09, (u) => lerp(0.09, 0.083, u), (u) => 0.13 * (1 - u) ** 0.7, fin, { rays: 9, lean: 0.45, skin: 0.8 });
    median(b, -0.05, 0.27, (u) => lerp(0.076, 0.018, u), (u) => 0.036 * sin(PI * min(1, u * 0.9 + 0.1)), fin, { rays: 26, skin: 0.8 });
    median(b, 0.27, 0.47, (u) => lerp(0.018, 0.004, u), (u) => 0.03 * sin(PI * u), fin, { rays: 16, skin: 0.8 });
    median(b, 0.24, 0.47, (u) => lerp(-0.018, -0.004, u), (u) => -0.035 * sin(PI * u), fin, { rays: 16, skin: 0.8 });
  },
});

// Vampire squid
add({
  rough: 0.4,
  gloss: 0.5,
  turn: 0.45,
  move: `
    // The cloak at the back opens and closes. The ear fins beat.
    float hang=max(0.,p.x-.02); p.yz*=1.+1.1*hang*sin(beat*.6);
    float ear=max(0.,abs(p.z)-.12)*step(p.x,-.12); p.y+=1.*ear*sin(beat*1.4);`,
  build(b, c, l) {
    const red = C(0x7a2420),
      dark = C(0x35110f),
      inner = C(0x1b090b);
    b.hull(
      [
        [-0.42, 0.012, -0.012, 0],
        [-0.405, 0.07, -0.07, 0.07],
        [-0.34, 0.115, -0.115, 0.115],
        [-0.22, 0.135, -0.135, 0.135],
        [-0.1, 0.125, -0.125, 0.125],
        [0.02, 0.105, -0.105, 0.105],
      ],
      (x, y, z, up) => mix(red, dark, 0.35 - 0.35 * up),
    );
    // Eight arms joined by a web, with soft spikes on the inside.
    b.surface(34, 96, (u, v) => {
      const a = 2 * PI * v,
        arm = (0.5 + 0.5 * cos(8 * a)) ** 2;
      const long = u * lerp(0.8, 1, arm);
      const r = 0.1 + 0.15 * sin(1.35 * long) + 0.01 * arm;
      return [0.0 + 0.47 * long, r * cos(a), r * sin(a), mix(mix(red, dark, 0.5 * u), inner, (1 - arm) * 0.55 * u)];
    });
    for (let k = 0; k < 8; k++)
      for (let j = 2; j < 9; j++) {
        const a = (k * PI) / 4,
          u = j / 9,
          r = 0.1 + 0.15 * sin(1.35 * u);
        tooth(b, [0.47 * u, r * cos(a), r * sin(a)], [0.47 * u - 0.01, (r - 0.05) * cos(a), (r - 0.05) * sin(a)], 0.005, 0xb0524a);
      }
    for (const s of both) {
      b.oval(-0.065, 0.045, s * 0.105, 0.046, 0.046, 0.034, 0x5a1a18);
      b.oval(-0.068, 0.046, s * 0.121, 0.037, 0.037, 0.024, 0x4fb4ff);
      b.oval(-0.07, 0.046, s * 0.137, 0.018, 0.02, 0.012, 0x07101c);
      b.oval(-0.08, 0.06, s * 0.146, 0.005, 0.005, 0.003, 0xffffff);
      b.fin(
        (u) => [-0.335 - 0.03 * sin(PI * u), 0.05 + 0.02 * u, s * (0.1 + 0.18 * u)],
        (u) => [-0.23 + 0.05 * sin(PI * u) - 0.09 * u, 0.045 + 0.025 * u, s * (0.1 + 0.18 * u)],
        [0, 1, 0],
        0.012,
        () => C(0x86302a),
      );
      // Two light organs near the fins.
      l.oval(-0.36, 0.085, s * 0.062, 0.015, 0.012, 0.014, 0x6fc4ff);
    }
    for (let k = 0; k < 8; k++) {
      const a = (k * PI) / 4;
      l.oval(0.47, 0.243 * cos(a), 0.243 * sin(a), 0.0075, 0.0075, 0.0075, 0x6fc4ff);
    }
    // A long, thin feeler catches falling scraps.
    tube(b, [[0.02, -0.09, 0.03], [0.2, -0.25, 0.08], [0.42, -0.27, 0.1], [0.58, -0.36, 0.07]], 0.004, 0.0015, 0xc46a60, 30, 6);
  },
});

// Strawberry squid. It hangs at a slant with its big eye turned up.
add({
  rough: 0.4,
  gloss: 0.5,
  turn: 0.3,
  move: `float arm=max(0.,-.12-p.x); p.y+=.3*arm*arm*sin(beat*.8+p.z*20.); p.z+=.25*arm*arm*sin(beat*.6+p.y*18.);
    float ear=max(0.,abs(p.z)-.06)*step(.3,p.x); p.y+=.8*ear*sin(beat*1.6);`,
  // The skin is covered in small light organs, like the seeds of a strawberry.
  pattern: `vec2 q=vec2(body.x*30.,atan(body.y,body.z)*4.8); q.x+=.5*mod(floor(q.y),2.);
    vec2 f=fract(q)-.5; float seed=1.-smoothstep(.1,.17,length(f)), ring=(1.-smoothstep(.2,.29,length(f)))-seed;
    if(body.x>-.2){ color*=1.-.45*max(0.,ring); color=mix(color,vec3(.95,.78,.62),seed*.85); }`,
  build(b, c, l) {
    const red = C(0xb5343a),
      pink = C(0xdf7a72);
    b.hull(
      [
        [-0.2, 0.05, -0.05, 0.05],
        [-0.16, 0.092, -0.092, 0.088],
        [-0.08, 0.1, -0.1, 0.095],
        [0.0, 0.085, -0.085, 0.085],
        [0.06, 0.1, -0.1, 0.1],
        [0.2, 0.092, -0.092, 0.092],
        [0.34, 0.062, -0.062, 0.062],
        [0.44, 0.028, -0.028, 0.028],
        [0.485, 0.004, -0.004, 0.004],
      ],
      (x, y, z, up) => mix(red, pink, 0.3 + 0.3 * -up),
    );
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) * PI) / 4,
        y = cos(a),
        z = sin(a),
        long = k % 2 ? 0.27 : 0.31;
      tube(b, [[-0.17, 0.055 * y, 0.055 * z], [-0.17 - long * 0.5, 0.085 * y, 0.085 * z], [-0.17 - long, 0.045 * y - 0.02, 0.05 * z]], 0.02, 0.003, (u) => mix(red, pink, u), 24, 9);
    }
    // One big eye looks up, and one small eye looks down.
    b.oval(-0.09, 0.055, -0.07, 0.062, 0.062, 0.05, 0xc4454a);
    b.oval(-0.092, 0.07, -0.094, 0.051, 0.05, 0.037, 0xe4e08a);
    b.oval(-0.094, 0.084, -0.118, 0.028, 0.028, 0.018, 0x0b1206);
    b.oval(-0.105, 0.1, -0.13, 0.007, 0.007, 0.005, 0xffffff);
    b.oval(-0.09, -0.015, 0.088, 0.026, 0.026, 0.017, 0x8fc6e8);
    b.oval(-0.092, -0.016, 0.1, 0.014, 0.014, 0.009, 0x070b12);
    for (const s of both)
      b.fin(
        (u) => [0.31 - 0.01 * u, 0.03, s * (0.045 + 0.12 * u)],
        (u) => [0.465 - 0.09 * u, 0.02, s * (0.02 + 0.145 * u)],
        [0, 1, 0],
        0.007,
        () => C(0xc95555),
      );
    for (let k = 0; k < 26; k++) {
      const u = k / 25,
        a = PI + 1.1 * sin(k * 2.4),
        x = lerp(0.05, 0.38, u),
        r = lerp(0.103, 0.05, u ** 1.4);
      l.oval(x, r * cos(a), r * sin(a), 0.004, 0.004, 0.004, 0x9fe6ff);
    }
  },
});

// Bloody-belly comb jelly
add({
  rough: 0.15,
  gloss: 0.8,
  turn: 0.4,
  tilt: 0.1,
  clear: 0.34,
  move: `p.xz*=1.+.03*sin(beat*.7+p.y*5.); p.y*=1.+.02*sin(beat*.7);`,
  // Light runs along the eight rows of beating combs in every color.
  shimmer: `float run=body.y*26.+beat*2.2; float a=atan(body.z,body.x);
    color*=(.3+.7*smoothstep(-.3,.5,sin(body.y*230.)))*mix(vec3(.8),.55+.45*cos(vec3(0.,2.1,4.2)+run+a*2.),.7)*1.4;`,
  build(b, c, l) {
    const outline = (u) => 0.33 * sin(PI * min(1, 0.005 + 0.9 * u)) ** 0.7;
    const at = (u, a) => {
      const lobe = 1 - 0.09 * (0.5 + 0.5 * cos(8 * a)) * sin(PI * u);
      return [outline(u) * lobe * cos(a), lerp(0.46, -0.44, u), 0.78 * outline(u) * lobe * sin(a)];
    };
    c.surface(48, 96, (u, v) => [...at(u, 2 * PI * v), mix(C(0xc23a45), C(0xf0a8a0), 0.4 + 0.4 * u)]);
    // The dark red gut
    b.surface(36, 32, (u, v) => {
      const a = 2 * PI * v,
        r = 0.15 * sin(PI * u) ** 0.7 * (1 + 0.12 * sin(3 * a + 5 * u));
      return [r * cos(a), lerp(0.3, -0.3, u), 0.75 * r * sin(a), mix(C(0x8c0f1c), C(0xc8323a), 0.5 + 0.5 * sin(u * 9))];
    });
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) * PI) / 4;
      l.surface(60, 3, (u, v) => {
        const s = lerp(0.07, 0.86, u),
          [x, y, z] = at(s, a + (v - 0.5) * 0.12);
        return [x * 1.012, y, z * 1.012, C(0xffffff)];
      });
    }
    // Two lobes around the mouth
    for (const s of both)
      c.surface(20, 16, (u, v) => {
        const a = PI * (v - 0.5);
        return [s * 0.16 * cos((PI / 2) * u) ** 0.6 * cos(a), -0.35 - 0.14 * u, 0.14 * sin(a) * cos((PI / 2) * u) ** 0.6, C(0xe0757a)];
      });
  },
});

// Crown jelly
add({
  rough: 0.25,
  gloss: 0.6,
  turn: 0.4,
  tilt: 0.42,
  clear: 0.5,
  move: `
    float beatNow=pow(.5+.5*sin(beat),2.); float r=length(p.xz);
    p.xz*=1.-.14*beatNow*smoothstep(.05,.3,r); p.y+=.09*beatNow*smoothstep(.1,.4,r);
    float hang=max(0.,-.06-p.y); p.x+=.35*hang*sin(beat*.7+p.y*9.+p.z*4.); p.z+=.3*hang*cos(beat*.6+p.y*8.+p.x*4.);`,
  shimmer: `float a=atan(body.z,body.x); color*=.35+1.5*pow(.5+.5*sin(a*2.-beat*1.7),4.);`,
  build(b, c, l) {
    const red = C(0xa8141f),
      rim = C(0xf07a5c);
    // The dome, then a deep groove, then a crown of lappets.
    c.surface(30, 88, (u, v) => {
      const a = 2 * PI * v,
        r = 0.36 * u,
        ripple = 1 + 0.06 * u * cos(22 * a);
      const y = 0.17 * sqrt(max(0, 1 - (r / 0.29) ** 2)) + (r > 0.27 ? -0.06 * (r - 0.27) / 0.09 : 0);
      return [r * ripple * cos(a), y, r * ripple * sin(a), mix(red, rim, smoothstep(u, 0.6, 1))];
    });
    b.surface(18, 44, (u, v) => {
      const a = 2 * PI * v,
        r = 0.21 * sin((PI / 2) * u) ** 0.8;
      return [r * cos(a), 0.12 * cos((PI / 2) * u) - 0.015, r * sin(a), mix(C(0x5c0911), C(0xd2262f), u * (0.5 + 0.5 * cos(4 * a)))];
    });
    for (let k = 0; k < 22; k++) {
      const a = (k * 2 * PI) / 22,
        x = cos(a),
        z = sin(a);
      b.oval(0.3 * x, -0.005, 0.3 * z, 0.028, 0.016, 0.028, 0xc8323a);
      // One of its tentacles is much longer than the others.
      const long = k ? 0.3 + 0.1 * sin(k * 2.7) : 0.78;
      tube(b, [[0.32 * x, -0.03, 0.32 * z], [0.39 * x, -0.03 - long * 0.4, 0.39 * z], [0.33 * x, -0.03 - long, 0.33 * z]], k ? 0.006 : 0.009, 0.002, k ? 0xe05a52 : 0xf3a08c, 22, 6);
    }
    l.surface(90, 5, (u, v) => {
      const a = 2 * PI * u,
        w = 2 * PI * v;
      return [(0.272 + 0.006 * cos(w)) * cos(a), 0.03 + 0.006 * sin(w), (0.272 + 0.006 * cos(w)) * sin(a), C(0x49b6ff)];
    });
  },
});

// Giant isopod
const step = (side, speed = 1) =>
  `float leg=max(0.,abs(p.z)-${side.toFixed(3)}); p.x+=.5*leg*sin(beat*${speed.toFixed(1)}+p.x*22.+sign(p.z)*1.57)*walk; p.y+=.35*leg*max(0.,cos(beat*${speed.toFixed(1)}+p.x*22.+sign(p.z)*1.57))*walk;`;
add({
  rough: 0.45,
  gloss: 0.35,
  turn: 0.7,
  tilt: 0.6,
  move: step(0.17),
  pattern: `color*=.8+.35*grain(body.xz*40.);`,
  build(b) {
    const shell = C(0xb9a3a6),
      edge = C(0x7f6a74),
      pale = C(0xddd0cc);
    // Overlapping plates. Each one is an arch with pointed sides.
    const plates = [
      [-0.35, 0.1, 0.13, 0.085],
      [-0.27, 0.11, 0.175, 0.115],
      [-0.19, 0.105, 0.2, 0.132],
      [-0.11, 0.105, 0.212, 0.142],
      [-0.03, 0.105, 0.215, 0.145],
      [0.05, 0.105, 0.21, 0.14],
      [0.13, 0.1, 0.2, 0.13],
      [0.2, 0.07, 0.18, 0.112],
      [0.245, 0.06, 0.168, 0.1],
      [0.285, 0.06, 0.158, 0.09],
      [0.325, 0.06, 0.145, 0.08],
    ];
    for (const [x, long, wide, high] of plates)
      b.surface(10, 30, (u, v) => {
        const a = PI * v,
          rise = sin(a);
        const lift = 1 + 0.07 * u;
        const w = -cos(a) * wide * lift * (1 - 0.06 * (1 - u));
        return [
          x + long * (u - 0.35) + 0.03 * (1 - rise) * u,
          -0.045 + rise ** 0.8 * high * lift,
          w,
          mix(mix(shell, pale, 0.5 * rise * (1 - u)), edge, smoothstep(u, 0.75, 1) * 0.8 + 0.25 * (1 - rise)),
        ];
      });
    // The tail plate ends in a row of spines.
    b.surface(14, 30, (u, v) => {
      const a = PI * v,
        r = sin(a),
        w = 0.13 * (1 - 0.45 * u * u);
      return [0.34 + 0.15 * u + (u > 0.9 ? 0.012 * abs(sin(a * 7)) : 0), -0.045 + r * 0.075 * (1 - 0.8 * u), -cos(a) * w, mix(shell, edge, u)];
    });
    b.hull(
      [
        [-0.45, 0.005, -0.03, 0],
        [-0.435, 0.035, -0.05, 0.055],
        [-0.39, 0.06, -0.06, 0.095],
        [-0.32, 0.06, -0.06, 0.11],
        [0.0, 0.02, -0.065, 0.12],
        [0.35, 0.0, -0.055, 0.08],
        [0.42, -0.01, -0.04, 0.03],
      ],
      (x, y, z, up) => mix(pale, shell, 0.5 + 0.5 * up),
    );
    // Big triangular eyes shine like mirrors.
    for (const s of both) {
      b.surface(8, 10, (u, v) => {
        const r = 0.03 * u,
          a = 2 * PI * v;
        return [-0.402 + r * cos(a) * 0.8, 0.012 + r * sin(a) * 0.9 + 0.02 * u * cos(a), s * (0.094 + 0.012 * sqrt(1 - u * u)), mix(C(0x9fb4a4), C(0x3b4a44), u)];
      });
      tube(b, [[-0.43, 0.02, s * 0.035], [-0.49, 0.03, s * 0.12], [-0.43, 0.01, s * 0.24], [-0.32, -0.01, s * 0.31]], 0.0085, 0.0018, 0xa08a90, 26, 7);
      tube(b, [[-0.44, 0.012, s * 0.02], [-0.485, 0.0, s * 0.05], [-0.49, -0.02, s * 0.085]], 0.0065, 0.002, 0xa08a90, 14, 6);
      for (let k = 0; k < 7; k++) {
        const x = lerp(-0.29, 0.2, k / 6),
          far = 0.2 + 0.07 * sin((PI * (k + 0.6)) / 7),
          to = lerp(-0.07, 0.09, k / 6);
        tube(b, [[x, -0.05, s * 0.1], [x + to * 0.4, -0.02, s * far * 0.86], [x + to, -0.115, s * (far + 0.035)]], 0.0125, 0.003, 0xcbb9b6, 16, 7);
      }
      // Two paddles beside the tail
      web(b, (u) => [0.36 + 0.03 * u, -0.045, s * 0.1], (u) => [0.44 + 0.045 * u, -0.055, s * (0.15 + 0.045 * (1 - u))], 0xb09aa0, 5, 0.85);
    }
  },
});

// Sea pig
add({
  rough: 0.25,
  gloss: 0.7,
  turn: 0.6,
  tilt: 0.2,
  move: `float leg=max(0.,-.1-p.y); p.x+=.38*leg*sin(beat*.8+p.x*14.+sign(p.z)*1.57); float top=max(0.,p.y-.16); p.x+=.25*top*sin(beat*.6+p.x*5.);
    p.y+=.006*sin(beat*.8+p.x*8.);`,
  build(b) {
    const pink = C(0xe9b3ad),
      pale = C(0xf7ddd4),
      dim = C(0xc77f80);
    b.hull(
      [
        [-0.42, -0.015, -0.05, 0],
        [-0.405, 0.05, -0.1, 0.085],
        [-0.33, 0.115, -0.13, 0.145],
        [-0.18, 0.15, -0.135, 0.175],
        [0.0, 0.165, -0.13, 0.18],
        [0.2, 0.15, -0.125, 0.165],
        [0.35, 0.1, -0.11, 0.115],
        [0.42, 0.01, -0.06, 0.02],
      ],
      (x, y, z, up) => mix(mix(pink, pale, 0.5 + 0.5 * up), dim, 0.22 * smoothstep(sin(x * 26), 0.2, 1)),
    );
    const leg = (points, r) => tube(b, points, r, r * 0.72, (u) => mix(pink, pale, 0.3 + 0.7 * u), 18, 12);
    for (const s of both) {
      for (let k = 0; k < 6; k++) {
        const x = lerp(-0.29, 0.29, k / 5);
        leg([[x, -0.08, s * 0.12], [x - 0.01, -0.16, s * 0.21], [x - 0.02, -0.31, s * 0.215]], 0.032);
        b.oval(x - 0.02, -0.308, s * 0.215, 0.026, 0.018, 0.026, 0xf7ddd4);
      }
      // Tall feelers stand on its back.
      leg([[-0.2, 0.13, s * 0.07], [-0.24, 0.26, s * 0.11], [-0.2, 0.36, s * 0.13]], 0.02);
      leg([[0.16, 0.14, s * 0.07], [0.2, 0.25, s * 0.1], [0.27, 0.33, s * 0.12]], 0.018);
    }
    // Ten small hands around the mouth push mud inside.
    for (let k = 0; k < 10; k++) {
      const a = (k * PI) / 5,
        y = -0.055 + 0.05 * cos(a),
        z = 0.06 * sin(a);
      tube(b, [[-0.4, y, z], [-0.445, -0.06 + 0.075 * cos(a), 0.09 * sin(a)], [-0.47, -0.085 + 0.08 * cos(a), 0.1 * sin(a)]], 0.013, 0.013, 0xd58f8d, 10, 8);
      for (let j = 0; j < 4; j++) b.oval(-0.475, -0.085 + 0.08 * cos(a) + 0.012 * cos(j * 1.6), 0.1 * sin(a) + 0.012 * sin(j * 1.6), 0.009, 0.009, 0.009, 0xf2c3bc);
    }
    b.oval(-0.418, -0.05, 0, 0.012, 0.028, 0.028, 0x6d3034);
  },
});

// Japanese spider crab. It faces -X, with its long legs out to both sides.
add({
  rough: 0.55,
  gloss: 0.2,
  turn: 0.9,
  tilt: 0.55,
  scale: 0.8,
  move: `float leg=max(0.,abs(p.z)-.12); float ph=beat*.9+p.x*9.+sign(p.z)*1.57;
    if(p.x>-.2){ p.y+=.1*leg*max(0.,sin(ph))*walk; p.z+=.09*leg*cos(ph)*walk; } else p.y+=.03*leg*sin(beat*.4);`,
  pattern: `color*=.72+.5*grain(body.xz*42.+body.y*20.);`,
  build(b) {
    const orange = C(0xd8622f),
      pale = C(0xf3c69a),
      red = C(0xa93c22);
    b.surface(40, 40, (u, v) => {
      const a = 2 * PI * v,
        h = PI * u;
      const knobs = 1 + 0.05 * sin(a * 9 + u * 14) * sin(u * 23);
      const r = sin(h) * knobs * (1 - 0.22 * max(0, -cos(a)) ** 3);
      return [0.155 * r * cos(a), 0.085 * cos(h) * knobs + 0.01, 0.125 * r * sin(a), mix(mix(pale, orange, smoothstep(cos(h), -0.5, 0.2)), red, 0.5 * (0.5 + 0.5 * sin(a * 9 + u * 14)) * smoothstep(cos(h), 0, 0.8))];
    });
    const banded = (u) => mix(orange, pale, smoothstep(cos(u * 21), 0.35, 0.8));
    for (const s of both) {
      tooth(b, [-0.135, 0.025, s * 0.02], [-0.215, 0.045, s * 0.045], 0.012, 0xd8622f);
      tube(b, [[-0.135, 0.02, s * 0.045], [-0.165, 0.03, s * 0.055]], 0.008, 0.007, 0xf3c69a, 6, 7);
      b.oval(-0.17, 0.032, s * 0.057, 0.011, 0.011, 0.011, 0x120c0c);
      // Four pairs of legs reach far beyond the body.
      for (let k = 0; k < 4; k++) {
        const x = lerp(-0.06, 0.09, k / 3),
          way = lerp(-0.42, 0.42, k / 3),
          far = [0.42, 0.47, 0.47, 0.42][k];
        const knee = [x + way * 0.42, 0.13, s * far * 0.56],
          ankle = [x + way * 0.86, 0.02, s * far * 0.94];
        tube(b, [[x, -0.02, s * 0.09], [x + way * 0.12, 0.05, s * (0.09 + far * 0.18)], knee], 0.0165, 0.0135, banded, 26, 9);
        tube(b, [knee, [(knee[0] + ankle[0]) / 2, 0.09, (knee[2] + ankle[2]) / 2 + s * 0.012], ankle], 0.0135, 0.0095, banded, 22, 9);
        tube(b, [ankle, [ankle[0] + way * 0.05, -0.07, s * far], [ankle[0] + way * 0.05, -0.17, s * far * 0.99]], 0.0095, 0.003, (u) => mix(orange, red, u), 18, 8);
        b.oval(...knee, 0.0165, 0.0165, 0.0165, 0xe88452);
        b.oval(...ankle, 0.012, 0.012, 0.012, 0xe88452);
      }
      // Slim arms with claws point forward.
      const wrist = [-0.36, -0.03, s * 0.15];
      tube(b, [[-0.09, -0.02, s * 0.07], [-0.17, 0.0, s * 0.18], [-0.27, 0.015, s * 0.2], wrist], 0.015, 0.0125, banded, 30, 9);
      b.oval(-0.4, -0.04, s * 0.138, 0.045, 0.02, 0.016, 0xe88452);
      tooth(b, [-0.43, -0.03, s * 0.13], [-0.5, -0.028, s * 0.1], 0.0105, 0xf3e0c6);
      tooth(b, [-0.43, -0.05, s * 0.13], [-0.495, -0.052, s * 0.098], 0.0085, 0xf3e0c6);
    }
  },
});

// ---- From shapes to models
const noise = `
float grainHash(vec2 p){return fract(sin(dot(p,vec2(12.7,78.2)))*43758.5);}
float grain(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(grainHash(i),grainHash(i+vec2(1,0)),f.x),mix(grainHash(i+vec2(0,1)),grainHash(i+1.),f.x),f.y);}
`;
const cache = new Map();
function parts(id) {
  if (!cache.has(id)) {
    const sets = [builder(), builder(), builder()];
    const used = sets.map((set) => {
      const watch = {};
      for (const kind of ["surface", "oval", "fin", "hull"])
        watch[kind] = (...rest) => {
          watch.used = true;
          set[kind](...rest);
        };
      return watch;
    });
    animals[id].build(...used);
    cache.set(id, sets.map((set, k) => (used[k].used ? set.finish() : null)));
  }
  return cache.get(id);
}

// The movement and the skin are part of the shader. All animals share the same
// few shaders and "kind" picks the right lines, because a shader for each one
// made the game stop for a moment whenever a new animal came into view.
// "walk" is 0 while an animal on the mud stands still.
const choose = (key) =>
  `switch(kind){ ${Object.entries(animals)
    .filter(([, a]) => a[key])
    .map(([id, a]) => `case ${id}: { ${a[key]} } break;`)
    .join("\n")} default: break; }`;
function dress(mat, id, part, uniforms) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms, {
      kind: { value: +id },
      deep: common.deep,
      scan: common.scan,
    });
    s.vertexShader =
      "uniform int kind; uniform float beat,walk; varying vec3 body;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `vec3 p=position; body=position; ${choose("move")} vec3 transformed=p;`,
      );
    s.fragmentShader =
      "uniform int kind; uniform float beat,deep,scan; varying vec3 body;\n" +
      noise +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          { vec3 color=diffuseColor.rgb; ${part === "light" ? choose("shimmer") : part === "skin" ? choose("pattern") : ""} diffuseColor.rgb=color; }`,
        )
        .replace(
          "#include <opaque_fragment>",
          part === "light"
            ? "#include <opaque_fragment>"
            : `
          // The submarine's lamp replaces the daylight in deep water.
          float far=length(vViewPosition);
          float facing=.3+.7*abs(normal.z);
          outgoingLight+=diffuseColor.rgb*facing*deep*1.15/(1.+.008*far*far);
          outgoingLight+=vec3(.04,.5,.5)*scan*.12;
          #include <opaque_fragment>`,
        );
  };
  mat.customProgramCacheKey = () => "deep" + part;
  return mat;
}
function make(id) {
  const { rough = 0.5, gloss = 0, metal = 0.02, clear = 0.3, tilt, pace } = animals[id];
  const [solid, film, lights] = parts(id);
  const beat = { value: Math.random() * 6 },
    speed = { value: 2 },
    walk = { value: 1 };
  const uniforms = { beat, walk };
  const root = new T.Group();
  const mat = dress(
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      roughness: rough,
      metalness: metal,
      // Never 0: a skin without any gloss would need a shader of its own.
      clearcoat: Math.max(gloss, 0.001),
    }),
    id,
    "skin",
    uniforms,
  );
  root.add(new T.Mesh(solid, mat));
  if (film) {
    const skin = dress(
      new T.MeshPhysicalMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        transparent: true,
        opacity: clear,
        depthWrite: false,
        roughness: 0.12,
        clearcoat: 0.8,
      }),
      id,
      "film",
      uniforms,
    );
    root.add(new T.Mesh(film, skin));
  }
  if (lights)
    root.add(
      new T.Mesh(
        lights,
        dress(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), id, "light", uniforms),
      ),
    );
  root.userData = { mat, phase: beat, speed, walk, soft: true, tilt, pace };
  return root;
}
export const makeDeep = make;
export const makeWhaleShark = () => make(WHALE_SHARK);
// How far to turn and tilt a model for its journal picture.
export const pictureTurn = (id) => [animals[id].turn ?? 0.3, animals[id].tilt ?? 0.25];
