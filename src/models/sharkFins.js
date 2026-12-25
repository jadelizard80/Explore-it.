import * as T from "three";

// The shark's pair of side fins. They reuse the fin painted in 9.webp. Both
// edges are traced on that image, in pixels, from the root to the tip:
// [share of the length, front x, front y, back x, back y].
const WIDTH = 1254,
  HEIGHT = 412;
const outline = [
  [0, 314, 297, 384, 287],
  [0.14, 333, 306, 470, 301],
  [0.26, 352, 322, 459, 321],
  [0.45, 383, 344, 470, 344],
  [0.63, 415, 367, 481, 368],
  [0.82, 450, 386, 490, 386],
  [0.94, 477, 397, 495, 396],
  [1, 491, 401, 496, 401],
];
const { sin, cos, PI } = Math;
const { lerp } = T.MathUtils;
const LENGTH = 1.7, // The painted fin points partly at the viewer.
  DROOP = 0.38, // Angle below horizontal at the root, in radians.
  ROOT = [-0.037, 0.05], // Height and distance from the middle of the body.
  THICK = 0.0075;

function edges(u) {
  let k = 1;
  while (k < outline.length - 1 && u > outline[k][0]) k++;
  const a = outline[k - 1],
    b = outline[k];
  return a.map((v, n) => lerp(v, b[n], (u - a[0]) / (b[0] - a[0])));
}
// The fin on the +Z side, in the shark's own units.
export function finPoint(u, v, face = 0) {
  const [, ax, ay, bx, by] = edges(u);
  const px = lerp(ax, bx, v),
    py = lerp(ay, by, v);
  // The root runs along the body, slightly tilted on the image.
  const span = Math.max(0, ((py - 297 + 0.14 * (px - 314)) / WIDTH) * LENGTH);
  // It curves down a little towards the tip.
  const angle = DROOP + 1.1 * span;
  const bulge = face * THICK * sin(PI * v) ** 0.7 * (1 - u) ** 0.6;
  return {
    position: [
      px / WIDTH - 0.5,
      ROOT[0] - span * sin(angle) + bulge * cos(angle),
      ROOT[1] + span * cos(angle) + bulge * sin(angle),
    ],
    uv: [px / WIDTH, 1 - py / HEIGHT],
  };
}
export function sharkFin() {
  const rows = 40,
    columns = 14;
  const position = [],
    uv = [],
    color = [],
    index = [];
  for (const face of [1, -1])
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= columns; j++) {
        const k = position.length / 3;
        const u = i / rows,
          p = finPoint(u, j / columns, face);
        position.push(...p.position);
        uv.push(...p.uv);
        // Pale below, except for the dark tip.
        const light = face > 0 ? 1 : lerp(1.75, 1, T.MathUtils.smoothstep(u, 0.5, 0.85));
        color.push(light, light, light);
        if (!i || !j) continue;
        const quad = [k - columns - 2, k - 1, k, k - columns - 2, k, k - columns - 1];
        index.push(...(face > 0 ? quad : quad.reverse()));
      }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("color", new T.Float32BufferAttribute(color, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
