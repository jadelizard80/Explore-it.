import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SIXGILL } from "../animals/sharkDepth.js";

// The bluntnose sixgill shark, one unit long with its snout at x = -0.5. It has
// a broad blunt head, six long gill slits, large green eyes, one small back fin
// near the tail, and a long, low tail with a notch.
const { sin, cos, abs, sqrt, exp, PI, max, min } = Math;
const { smoothstep, lerp } = T.MathUtils;
const tint = (hex) => new T.Color(hex);

const BACK = tint(0x565149),
  FLANK = tint(0x7b7468),
  BELLY = tint(0xb9b0a0),
  FIN = tint(0x4c4841),
  EDGE = tint(0xa79f91);


// Soft random blotches, the same every time.
const hash = (x, y, z) => {
  const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z);
  const ease = (v) => v * v * (3 - 2 * v);
  const u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const row = (b, c) => lerp(hash(i, b, c), hash(i + 1, b, c), u);
  return lerp(
    lerp(row(j, k), row(j + 1, k), v),
    lerp(row(j, k + 1), row(j + 1, k + 1), v),
    w,
  );
}
const blotches = (x, y, z) =>
  0.5 * noise(x * 14, y * 22, z * 22) +
  0.3 * noise(x * 37 + 9, y * 46, z * 46) +
  0.2 * noise(x * 95 + 4, y * 110, z * 110);

// Sections of the body: x, top, bottom and half width.
const sections = [
  [-0.5, 0.027, -0.03, 0.05],
  [-0.45, 0.036, -0.039, 0.058],
  [-0.4, 0.046, -0.05, 0.063],
  [-0.34, 0.056, -0.061, 0.067],
  [-0.26, 0.066, -0.073, 0.072],
  [-0.16, 0.073, -0.083, 0.076],
  [-0.05, 0.071, -0.08, 0.072],
  [0.05, 0.061, -0.064, 0.059],
  [0.14, 0.049, -0.045, 0.043],
  [0.21, 0.038, -0.03, 0.03],
  [0.27, 0.031, -0.018, 0.019],
  [0.33, 0.035, -0.002, 0.011],
  [0.39, 0.049, 0.024, 0.006],
  [0.43, 0.058, 0.046, 0.002],
];
// A smooth curve through rows of [x, a, b, ...], without overshooting.
function along(rows, x) {
  let k = 0;
  while (k < rows.length - 2 && x > rows[k + 1][0]) k++;
  const a = rows[max(0, k - 1)], b = rows[k], c = rows[k + 1], d = rows[min(rows.length - 1, k + 2)];
  const h = c[0] - b[0], u = min(1, max(0, (x - b[0]) / h));
  return b.slice(1).map((from, n) => {
    const to = c[n + 1];
    const m = (p, q) => (q[0] === p[0] ? 0 : ((q[n + 1] - p[n + 1]) / (q[0] - p[0])) * h);
    return (
      from * (1 + 2 * u) * (1 - u) ** 2 + m(a, c) * u * (1 - u) ** 2 +
      to * u * u * (3 - 2 * u) + m(b, d) * u * u * (u - 1)
    );
  });
}
function section(x) {
  const [top, bottom, wide] = along(sections, x);
  // The snout is as blunt as the end of an egg.
  const s = min(1, (x + 0.5) / 0.062);
  const round = sqrt(max(0, 1 - (1 - s) ** 2.3));
  const middle = lerp(-0.004, (top + bottom) / 2, s);
  // It ends in a point inside the tail fin.
  const end = round * sqrt(max(0, 1 - max(0, (x - 0.33) / 0.1) ** 2));
  return { y: middle, h: ((top - bottom) / 2) * end, w: wide * end };
}

// Six slits, the first one the longest. "up" runs from -1 at the belly to 1.
// The rings of the body bend along with them, so the slits stay smooth. The
// shader draws their dark insides, and the line of the mouth.
const bend = (up) => 0.012 * up + 0.008 * up * up;
const FIRST = -0.348, STEP = 0.0142;
function gills(x, up) {
  let depth = 0, flap = 0;
  if (x < -0.37 || x > -0.262) return { depth, flap };
  for (let k = 0; k < 6; k++) {
    const d = x - FIRST - STEP * k;
    const ends = smoothstep(up, -0.92 + 0.05 * k, -0.7 + 0.05 * k) *
      (1 - smoothstep(up, 0.36 - 0.035 * k, 0.58 - 0.035 * k));
    depth = max(depth, ends * exp(-((d / 0.0021) ** 2)));
    // Each flap swells towards its slit and drops behind it.
    if (d < 0 && d > -STEP) flap = max(flap, ends * (1 + d / STEP) ** 1.5);
  }
  return { depth, flap };
}
// The mouth is under the head. Seen from below it is a wide arch.
function mouth(x, z, up) {
  const far = abs(z) / 0.053;
  if (up > -0.15 || far > 1.15) return 0;
  const d = x - (-0.456 + 0.075 * far ** 2.1);
  return (1 - smoothstep(far, 0.85, 1.12)) * exp(-((d / 0.0055) ** 2));
}

export function sixgillGeometry() {
  const parts = [];
  // A closed surface: rings of "n" points around each of "m" + 1 stations.
  function loft(m, n, point) {
    const positions = [], colors = [], detail = [], index = [];
    for (let i = 0; i <= m; i++)
      for (let j = 0; j < n; j++) {
        const [x, y, z, color, up = 2] = point(i / m, j / n);
        positions.push(x, y, z);
        colors.push(color.r, color.g, color.b);
        detail.push(0, up);
        if (!i) continue;
        const a = (i - 1) * n + j, b = (i - 1) * n + ((j + 1) % n);
        index.push(a, a + n, b + n, a, b + n, b);
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("detail", new T.Float32BufferAttribute(detail, 2));
    g.setIndex(index);
    g.computeVertexNormals();
    parts.push(g);
  }

  // Most rings are on the head, where the mouth and the gills need them.
  loft(250, 120, (u, v) => {
    const a = 2 * PI * v, up = cos(a), side = sin(a);
    const ring = u < 0.72 ? lerp(-0.5, -0.24, (u / 0.72) ** 1.2) : lerp(-0.24, 0.43, (u - 0.72) / 0.28);
    const x = ring + bend(up) * smoothstep(ring, -0.42, -0.36) * (1 - smoothstep(ring, -0.262, -0.2));
    const { y: middle, h, w } = section(x);
    // The head is flatter than an ellipse, above and below.
    const flat = 1 - smoothstep(x, -0.4, -0.2);
    const wide = Math.sign(side) * abs(side) ** lerp(1, 0.82, flat);
    let y = middle + h * up, z = w * wide;
    const { depth, flap } = gills(ring, up);
    const gap = mouth(x, z, up);
    // The brow above each eye.
    const brow = 0.0035 * exp(-(((x + 0.436) / 0.026) ** 2) - ((up - 0.52) / 0.2) ** 2);
    const push = 1 + (0.0017 * flap - 0.0036 * depth - 0.0018 * gap + brow) / max(h, 0.012);
    y = middle + (y - middle) * push;
    z *= push;

    const spots = blotches(x, y, z);
    const line = 0.03 * sin(x * 21) + 0.16 * (spots - 0.5) + 0.4 * (1 - smoothstep(x, -0.5, -0.4));
    const color = BELLY.clone()
      .lerp(FLANK, smoothstep(up + line, -0.72, -0.28))
      .lerp(BACK, smoothstep(up + line, -0.05, 0.62));
    // The body goes over into the tail fin.
    color.lerp(FIN, smoothstep(x, 0.19, 0.31)).multiplyScalar(0.72 + 0.56 * spots);
    // A pale line runs along each side, from the gills to the tail.
    const lateral = exp(-(((up - 0.3) / 0.035) ** 2)) * smoothstep(x, -0.25, -0.18) * (1 - smoothstep(x, 0.2, 0.33));
    color.lerp(EDGE, 0.2 * lateral);
    // Old scratches and pale freckles.
    const freckle = smoothstep(noise(x * 230, a * 17, 3), 0.84, 0.97) * smoothstep(up, -0.3, 0.2);
    color.lerp(EDGE, 0.16 * freckle);
    color.lerp(EDGE, 0.3 * smoothstep(flap, 0.72, 0.95));
    return [x, y, z, color, up];
  });

  // A blade between two edges that meet at its tip. Each edge is a list of
  // points from root to tip. The front is rounded and the back is thin.
  function fin(front, back, normal, thickness, pale = 0.5) {
    const curve = (points) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), false, "centripetal");
    const lead = curve(front), trail = curve(back);
    const side = new T.Vector3(...normal).normalize();
    loft(34, 30, (u, v) => {
      const a = 2 * PI * v, across = (1 - cos(a)) / 2;
      const p = lead.getPoint(u).lerp(trail.getPoint(u), across);
      const spots = blotches(p.x, p.y, p.z);
      p.addScaledVector(side, thickness * (1 - u) ** 0.7 * sin(a) * (1.25 - across));
      const color = FIN.clone().lerp(FLANK, 0.35 * (1 - u)).multiplyScalar(0.74 + 0.52 * spots);
      // Fine rays, and a worn pale rim at the back.
      color.multiplyScalar(1 + 0.05 * sin(across * 70 + u * 9));
      color.lerp(EDGE, pale * smoothstep(max(across, u ** 6), 0.86, 1));
      return [p.x, p.y, p.z, color];
    });
  }
  // The single back fin, far behind the middle.
  fin(
    [[0.126, 0.036, 0], [0.158, 0.066, 0], [0.19, 0.091, 0], [0.207, 0.0975, 0], [0.2145, 0.094, 0]],
    [[0.204, 0.028, 0], [0.206, 0.05, 0], [0.209, 0.072, 0], [0.2145, 0.087, 0], [0.2145, 0.094, 0]],
    [0, 0, 1], 0.0065,
  );
  // Its loose rear corner.
  fin(
    [[0.18, 0.052, 0], [0.206, 0.048, 0], [0.229, 0.0405, 0]],
    [[0.18, 0.026, 0], [0.206, 0.03, 0], [0.229, 0.0405, 0]],
    [0, 0, 1], 0.003,
  );
  // The fin under the tail.
  fin(
    [[0.158, -0.028, 0], [0.18, -0.05, 0], [0.2, -0.066, 0], [0.213, -0.066, 0]],
    [[0.207, -0.022, 0], [0.208, -0.038, 0], [0.216, -0.052, 0], [0.213, -0.066, 0]],
    [0, 0, 1], 0.0045,
  );
  for (const side of [-1, 1]) {
    // Broad side fins with round tips.
    fin(
      [
        [-0.287, -0.034, side * 0.05], [-0.268, -0.048, side * 0.088], [-0.24, -0.063, side * 0.126],
        [-0.208, -0.075, side * 0.156], [-0.184, -0.079, side * 0.165],
      ],
      [
        [-0.2, -0.04, side * 0.048], [-0.178, -0.052, side * 0.085], [-0.169, -0.064, side * 0.12],
        [-0.17, -0.074, side * 0.148], [-0.184, -0.079, side * 0.165],
      ],
      [0, 0.94, side * 0.34], 0.0085,
    );
    fin(
      [[0.028, -0.052, side * 0.026], [0.062, -0.067, side * 0.05], [0.092, -0.076, side * 0.066], [0.106, -0.077, side * 0.068]],
      [[0.096, -0.044, side * 0.022], [0.112, -0.057, side * 0.036], [0.12, -0.069, side * 0.054], [0.106, -0.077, side * 0.068]],
      [0, 0.8, side * 0.6], 0.005,
    );
  }

  // The tail: the body runs on into the long upper lobe.
  const tail = [
    // x, upper edge, lower edge
    [0.222, 0.026, -0.018],
    [0.25, 0.037, -0.03],
    [0.285, 0.049, -0.05],
    [0.31, 0.056, -0.056],
    [0.328, 0.061, -0.044],
    [0.35, 0.067, -0.014],
    [0.38, 0.077, 0.013],
    [0.415, 0.089, 0.034],
    [0.448, 0.101, 0.054],
    [0.459, 0.104, 0.062],
    [0.466, 0.107, 0.055],
    [0.482, 0.111, 0.066],
    [0.495, 0.113, 0.088],
    [0.5, 0.107, 0.103],
  ];
  loft(90, 32, (u, v) => {
    const x = lerp(0.222, 0.5, u);
    const [top, low] = along(tail, x);
    const a = 2 * PI * v, across = (1 - cos(a)) / 2;
    const y = lerp(top, low, across);
    const spots = blotches(x, y, 0);
    const z = 0.0075 * (1 - u) ** 0.6 * sin(a) * (1.3 - across);
    const color = FIN.clone().lerp(FLANK, 0.45 * (1 - u) * across).multiplyScalar(0.74 + 0.52 * spots);
    color.multiplyScalar(1 + 0.05 * sin((x - y) * 420));
    color.lerp(EDGE, 0.42 * smoothstep(across, 0.9, 1));
    return [x, y, z, color];
  });

  // Small round parts, in a frame that faces out of the head.
  function ball(at, out, [wide, high, deep], paint, shine) {
    const g = new T.SphereGeometry(1, 56, 40);
    const p = g.attributes.position, colors = [];
    for (let i = 0; i < p.count; i++) {
      const c = paint(sqrt(p.getX(i) ** 2 + p.getY(i) ** 2), p.getX(i), p.getY(i), p.getZ(i));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("detail", new T.Float32BufferAttribute(colors.flatMap((_, i) => (i % 3 ? [] : [shine, 2])), 2));
    g.deleteAttribute("uv");
    g.scale(wide, high, deep);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...out).normalize()));
    g.translate(...at);
    parts.push(g);
  }
  const plain = (hex) => () => tint(hex);
  const iris = tint(0x3b7f68), glow = tint(0x6fae8e), rim = tint(0x15251f), pupil = tint(0x050c0c);
  for (const side of [-1, 1]) {
    const out = [-0.2, 0.2, side];
    ball([-0.4365, 0.0105, side * 0.0535], out, [0.0146, 0.0118, 0.0042], plain(0x2b2621), 0);
    ball([-0.4365, 0.0106, side * 0.0542], out, [0.0126, 0.0101, 0.0062], (r, x, y) => {
      const c = glow.clone().lerp(iris, smoothstep(r, 0.45, 0.72)).lerp(rim, smoothstep(r, 0.76, 0.96));
      return c.lerp(pupil, 1 - smoothstep(sqrt((x / 1.05) ** 2 + (y / 0.95) ** 2), 0.4, 0.5));
    }, 1);
    // Behind the eye is a small breathing hole, and the nostrils are in front.
    ball([-0.398, 0.0325, side * 0.0505], [0, 0.6, side], [0.0036, 0.0013, 0.0016], plain(0x1b1512), 0);
    ball([-0.4835, -0.0165, side * 0.0265], [-0.6, -0.5, side * 0.6], [0.0042, 0.0019, 0.0016], plain(0x1b1311), 0);
  }
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

export function sixgillModel() {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.6,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
  });
  const phase = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.stroke = phase;
    s.vertexShader =
      "uniform float stroke; attribute vec2 detail; varying vec2 mark; varying vec3 skin;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec3 transformed=position;
      skin=position;
      mark=detail;
      float flex=smoothstep(-.33,.55,position.x);
      transformed.z+=(.005+.092*flex*flex)*sin(stroke-position.x*6.);
    `,
      );
    s.fragmentShader =
      `varying vec2 mark; varying vec3 skin;
      // Dark gill slits with a frilled edge, and the mouth with its pale lips.
      vec2 openings(){
        float up=mark.y,x=skin.x,dark=0.,pale=0.;
        if(up<1.5){
          float along=x-(.012*up+.008*up*up);
          for(int i=0;i<6;i++){
            float k=float(i),d=along-(${FIRST.toFixed(4)}+${STEP.toFixed(4)}*k);
            float ends=smoothstep(-.9+.05*k,-.72+.05*k,up)*(1.-smoothstep(.4-.035*k,.56-.035*k,up));
            d+=.0004*sin(up*27.+k*2.)-.0004;
            float wide=.0024*sqrt(ends)+1e-5;
            dark=max(dark,ends*(1.-smoothstep(wide*.45,wide,abs(d))));
            pale=max(pale,.5*ends*(1.-smoothstep(0.,.0016,abs(d+wide+.0009))));
          }
          float far=abs(skin.z)/.053;
          if(up<-.15&&far<1.15){
            float d=x-(-.456+.075*pow(far,2.1)),ends=1.-smoothstep(.95,1.1,far);
            float wide=.0021*sqrt(ends)+1e-5;
            dark=max(dark,ends*(1.-smoothstep(wide*.5,wide,abs(d))));
            pale=max(pale,.55*ends*(1.-smoothstep(0.,.0028,abs(abs(d)-wide-.0022))));
          }
        }
        return vec2(dark,pale);
      }
      float grit(vec3 p){
        vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        #define H(o) fract(sin(dot(i+o,vec3(127.1,311.7,74.7)))*43758.5453)
        return mix(mix(mix(H(vec3(0,0,0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),
          mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z);
      }\n` +
      s.fragmentShader
        // Rough skin close up. It fades before it is finer than a pixel.
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      float close=1.-smoothstep(.0008,.0032,length(fwidth(skin)));
      float grain=(grit(skin*vec3(420.,620.,620.))-.5)*close+(grit(skin*vec3(130.,210.,210.))-.5)*.8;
      diffuseColor.rgb*=1.+.3*grain*(1.-mark.x);
      vec2 cut=openings();
      diffuseColor.rgb=mix(mix(diffuseColor.rgb,vec3(.42,.35,.29),cut.y),vec3(.012,.006,.006),cut.x);`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor+.18*grain,.08,mark.x);`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
      outgoingLight+=diffuseColor.rgb*vec3(.085,.17,.24);
      // The eyes catch the last light of the deep.
      outgoingLight+=diffuseColor.rgb*vec3(.12,.3,.24)*step(.9,mark.x);
      #include <opaque_fragment>
    `,
        );
  };
  const mesh = new T.Mesh(sixgillGeometry(), mat);
  mesh.name = SIXGILL;
  mesh.userData = { mat, phase };
  mesh.visible = false;
  return mesh;
}
