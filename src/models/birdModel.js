import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// One look per entry in birds.js. "wing" is span and chord on each side.
const looks = [
  {
    body: 0x4a3a33,
    belly: 0x4d3d36,
    cap: 0xd5d2cc,
    head: 0x5a4a42,
    wing: [0.62, 0.17],
    plume: 0x44352f,
    tip: 0x241c1a,
    bill: [0.15, 0.018, 0x15110f],
    leg: 0x1d1816,
    tail: "wedge",
    beat: 8,
  },
  {
    body: 0x8a4a24,
    belly: 0xf6f1e8,
    cap: 0xf1ebe0,
    head: 0x2a2320,
    wing: [0.55, 0.19],
    plume: 0x9c5a2c,
    tip: 0x201a18,
    bill: [0.12, 0.018, 0x171310],
    leg: 0xf0782a,
    tail: "wedge",
    beat: 15,
  },
  {
    body: 0xffffff,
    belly: 0xffffff,
    cap: 0xffffff,
    head: 0xffffff,
    wing: [0.64, 0.18],
    plume: 0xffffff,
    tip: 0xeef4f8,
    bill: [0.15, 0.019, 0x1c2a4a],
    leg: 0x44598a,
    tail: "fork",
    beat: 10,
  },
  {
    body: 0xf7f3e8,
    belly: 0xfffcf4,
    cap: 0xf6ecc9,
    head: 0xfaf5e6,
    wing: [0.76, 0.17],
    plume: 0xf5f1e6,
    tip: 0x26211f,
    bill: [0.17, 0.032, 0x7db4d8],
    leg: 0xe8402c,
    tail: "wedge",
    beat: 6,
  },
  {
    body: 0xfffaf5,
    belly: 0xffffff,
    cap: 0xffffff,
    head: 0xffffff,
    wing: [0.68, 0.18],
    plume: 0xfffcf9,
    tip: 0xf2ecea,
    bill: [0.13, 0.03, 0xdd3226],
    leg: 0x31405c,
    tail: "streamers",
    beat: 8,
  },
  {
    body: 0x1b1a1f,
    belly: 0x24232a,
    cap: 0x17161b,
    head: 0x1b1a1f,
    wing: [0.98, 0.18],
    plume: 0x1f1e24,
    tip: 0x121116,
    bill: [0.2, 0.024, 0x9aa3ac],
    leg: 0x8a3a34,
    tail: "deepFork",
    pouch: 0xd8231d,
    beat: 2.4,
  },
];

function paint(geometry, shade) {
  geometry.deleteAttribute("uv");
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const c = new T.Color();
  for (let i = 0; i < position.count; i++) {
    if (typeof shade === "number") c.setHex(shade);
    else shade(c, position.getX(i), position.getY(i), position.getZ(i));
    c.toArray(colors, i * 3);
  }
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  return geometry.index ? geometry.toNonIndexed() : geometry;
}
const ball = (x, y, z, w, h, d) =>
  new T.SphereGeometry(1, 20, 14).scale(w, h, d).translate(x, y, z);
// A rod or cone between two points.
function rod(a, b, r, s) {
  const from = new T.Vector3(...a),
    along = new T.Vector3(...b).sub(from);
  return new T.CylinderGeometry(s, r, along.length(), 8)
    .translate(0, along.length() / 2, 0)
    .applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        along.normalize(),
      ),
    )
    .translate(...a);
}
// A flat feathered surface through pairs of leading and trailing points.
function vane(pairs, shade) {
  const vertices = [];
  for (let i = 1; i < pairs.length; i++) {
    const [a, b] = pairs[i - 1],
      [c, d] = pairs[i];
    vertices.push(...a, ...b, ...c, ...c, ...b, ...d);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.computeVertexNormals();
  g.setAttribute(
    "uv",
    new T.Float32BufferAttribute(
      new Float32Array((vertices.length / 3) * 2),
      2,
    ),
  );
  return paint(g, shade);
}

function build(look) {
  const { body, belly, cap, head, wing, plume, tip, bill, leg } = look;
  const pieces = [
    paint(ball(0, 0, 0, 0.27, 0.115, 0.105), (c, x, y) =>
      c
        .setHex(body)
        .lerp(new T.Color(belly), T.MathUtils.smoothstep(-y, -0.01, 0.05)),
    ),
    paint(rod([-0.16, 0.02, 0], [-0.27, 0.1, 0], 0.09, 0.066), head),
    paint(ball(-0.285, 0.115, 0, 0.088, 0.073, 0.066), (c, x, y) =>
      c.setHex(y > 0.135 ? cap : head),
    ),
    paint(
      rod([-0.35, 0.11, 0], [-0.35 - bill[0], 0.085, 0], bill[1], 0.004),
      bill[2],
    ),
  ];
  const legs = [];
  if (look.pouch)
    pieces.push(paint(ball(-0.27, 0.01, 0, 0.075, 0.085, 0.062), look.pouch));
  for (const side of [-1, 1]) {
    pieces.push(
      paint(ball(-0.312, 0.128, side * 0.057, 0.013, 0.013, 0.01), 0x080808),
    );
    legs.push(
      paint(
        rod(
          [0.02, -0.08, side * 0.045],
          [0.01, -0.28, side * 0.05],
          0.013,
          0.009,
        ),
        leg,
      ),
    );
    for (const toe of [-0.035, 0, 0.035])
      legs.push(
        paint(
          rod(
            [0.012, -0.285, side * 0.05],
            [-0.065, -0.295, side * 0.05 + toe],
            0.01,
            0.005,
          ),
          leg,
        ),
      );
    // Tail feathers. A fork leaves the outer feathers longest.
    const [inner, outer] = {
      wedge: [0.52, 0.44],
      fork: [0.42, 0.55],
      deepFork: [0.38, 0.68],
      streamers: [0.46, 0.38],
    }[look.tail];
    pieces.push(
      vane(
        [
          [
            [0.2, 0.02, 0],
            [inner, 0.015, 0],
          ],
          [
            [0.2, 0.02, side * 0.06],
            [outer, 0.005, side * 0.1],
          ],
        ],
        plume,
      ),
    );
    if (look.tail === "streamers")
      pieces.push(
        paint(
          rod(
            [0.4, 0.015, side * 0.012],
            [0.98, -0.05, side * 0.045],
            0.007,
            0.004,
          ),
          0xd6281f,
        ),
      );
  }
  // Wings are folded beside the body at rest and hinged twice in flight.
  const [span, chord] = wing;
  const folded = [-1, 1].map((side) =>
    paint(
      ball(0, 0, 0, 0.25, 0.074, 0.022)
        .rotateZ(-0.1)
        .translate(0.09, 0.03, side * 0.098),
      (c, x) => c.setHex(x > 0.22 ? tip : plume),
    ),
  );
  const half = span / 2;
  const row = (z, lead, back) => [
    [lead, 0, z],
    [back, -0.004, z],
  ];
  const panels = (side) => [
    vane(
      [0, 0.25, 0.5, 0.75, 1].map((u) =>
        row(side * half * u, -0.1 - 0.05 * u, -0.1 + chord * (1 - 0.06 * u)),
      ),
      plume,
    ),
    vane(
      [0, 0.2, 0.4, 0.6, 0.8, 1].map((u) =>
        row(
          side * half * u,
          -0.15 + 0.2 * u * u,
          -0.1 + chord * (0.94 - 0.5 * u * u) + 0.07 * u,
        ),
      ),
      (c, x, y, z) => c.setHex(Math.abs(z) > half * 0.55 ? tip : plume),
    ),
  ];
  return {
    body: mergeGeometries(pieces),
    legs: mergeGeometries(legs),
    folded: mergeGeometries(folded),
    wings: [-1, 1].map((side) => [side, ...panels(side)]),
    half,
  };
}

const shapes = new Map();
let material;
export function makeBird(index) {
  const look = looks[index];
  if (!shapes.has(index)) shapes.set(index, build(look));
  const { body, legs, folded, wings, half } = shapes.get(index);
  material ??= new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
    side: T.DoubleSide,
  });
  const group = new T.Group();
  const rest = new T.Mesh(folded, material);
  const stand = new T.Mesh(legs, material);
  group.add(new T.Mesh(body, material), rest, stand);
  const joints = wings.map(([side, near, far]) => {
    const shoulder = new T.Group(),
      wrist = new T.Group();
    shoulder.position.set(0, 0.05, side * 0.07);
    wrist.position.z = side * half;
    wrist.add(new T.Mesh(far, material));
    shoulder.add(new T.Mesh(near, material), wrist);
    group.add(shoulder);
    return { side, shoulder, wrist };
  });
  const phase = { value: index * 1.7 };
  function setFlight(flying, effort = 1) {
    // Birds tuck their legs into their feathers in flight.
    rest.visible = stand.visible = !flying;
    const beat = Math.sin(phase.value) * effort,
      trail = Math.sin(phase.value - 0.9) * effort;
    for (const { side, shoulder, wrist } of joints) {
      shoulder.visible = flying;
      shoulder.rotation.x = -side * (0.12 + 0.55 * beat);
      wrist.rotation.x = -side * (-0.1 + 0.5 * trail);
    }
  }
  setFlight(false);
  group.userData = {
    mat: material,
    speed: { value: 0 },
    phase,
    setFlight,
    beat: look.beat,
  };
  return group;
}
