import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// Small procedural animals: frog, tadpole and blobfish. Every model faces -x.
const { sin, cos, PI } = Math;
const { smoothstep } = T.MathUtils;

function paint(geometry, shade) {
  geometry.deleteAttribute("uv");
  const { position } = geometry.attributes,
    colors = [],
    c = new T.Color();
  for (let i = 0; i < position.count; i++) {
    if (typeof shade === "number") c.setHex(shade);
    else shade(c, position.getX(i), position.getY(i), position.getZ(i));
    colors.push(c.r, c.g, c.b);
  }
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return geometry;
}
const ball = (x, y, z, w, h, d, detail = 20) =>
  new T.SphereGeometry(1, detail, Math.ceil(detail * 0.7))
    .scale(w, h, d)
    .translate(x, y, z);
function limb(points, radius, shade) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  // Round ends, so a limb never looks like an open pipe.
  const ends = [points[0], points.at(-1)].map((p) =>
    new T.SphereGeometry(radius, 8, 6).translate(...p),
  );
  return paint(
    mergeGeometries([new T.TubeGeometry(curve, 14, radius, 8), ...ends]),
    shade,
  );
}
// A flat fin through pairs of points, thick enough to light on both sides.
function fin(pairs, shade) {
  const vertices = [];
  for (let i = 1; i < pairs.length; i++) {
    const [a, b] = pairs[i - 1],
      [c, d] = pairs[i];
    vertices.push(...a, ...b, ...c, ...c, ...b, ...d);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex([...Array(vertices.length / 3).keys()]);
  g.computeVertexNormals();
  return paint(g, shade);
}

function frogParts() {
  const back = new T.Color(0x5c8f34),
    belly = new T.Color(0xf0ecc8),
    spot = new T.Color(0x3c5f26);
  const skin = (c, x, y, z) => {
    c.copy(belly).lerp(back, smoothstep(y, -0.06, 0.02));
    const mark = sin(x * 34) * cos(z * 38 + x * 12);
    if (y > 0.03) c.lerp(spot, smoothstep(mark, 0.45, 0.75));
  };
  const parts = [
    paint(ball(0.06, 0, 0, 0.3, 0.145, 0.2).rotateZ(-0.24), skin),
    paint(ball(-0.24, 0.085, 0, 0.18, 0.105, 0.17), (c, x, y, z) => {
      skin(c, x, y - 0.05, z);
      if (x < -0.3 && y > 0.03) c.setHex(0x86b544);
    }),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      paint(ball(-0.24, 0.185, s * 0.105, 0.056, 0.056, 0.05), 0x6fa03c),
      paint(ball(-0.262, 0.197, s * 0.126, 0.043, 0.043, 0.036), 0xd9b23c),
      paint(ball(-0.282, 0.202, s * 0.14, 0.024, 0.027, 0.027), 0x0b0b08),
      // The round eardrum behind the eye.
      paint(ball(-0.15, 0.115, s * 0.158, 0.034, 0.034, 0.012), 0x8a7a3a),
      paint(
        ball(0.17, -0.055, s * 0.19, 0.17, 0.062, 0.068).rotateY(s * 0.12),
        skin,
      ),
      limb(
        [
          [0.31, -0.08, s * 0.2],
          [0.16, -0.15, s * 0.29],
          [0.02, -0.17, s * 0.27],
        ],
        0.034,
        0x4f7f2f,
      ),
      limb(
        [
          [-0.13, -0.03, s * 0.14],
          [-0.14, -0.1, s * 0.22],
          [-0.21, -0.18, s * 0.2],
        ],
        0.03,
        0x5c8f34,
      ),
    );
    for (const toe of [-1, 0, 1])
      parts.push(
        limb(
          [
            [0.03, -0.18, s * 0.27],
            [-0.06, -0.186, s * 0.29 + toe * 0.035],
            [-0.14, -0.19, s * 0.3 + toe * 0.07],
          ],
          0.012,
          0x5c8f34,
        ),
        limb(
          [
            [-0.2, -0.18, s * 0.2],
            [-0.25, -0.186, s * 0.21 + toe * 0.02],
            [-0.29, -0.19, s * 0.21 + toe * 0.05],
          ],
          0.01,
          0x6fa03c,
        ),
      );
  }
  return { still: mergeGeometries(parts) };
}
function tadpoleParts() {
  const still = [
    paint(ball(-0.2, 0, 0, 0.24, 0.16, 0.165), (c, x, y) =>
      c
        .setHex(0x3f4426)
        .lerp(new T.Color(0xb7ad72), smoothstep(-y, 0.01, 0.12)),
    ),
  ];
  for (const s of [-1, 1])
    still.push(
      paint(ball(-0.33, 0.07, s * 0.105, 0.032, 0.032, 0.025, 12), 0xc7a848),
      paint(ball(-0.345, 0.075, s * 0.118, 0.019, 0.02, 0.019, 12), 0x080806),
    );
  const row = (u) => [
    [u * 0.54, 0.02 + 0.13 * sin(PI * Math.min(1, u * 0.93 + 0.07)) ** 0.8, 0],
    [u * 0.54, -0.02 - 0.1 * sin(PI * Math.min(1, u * 0.93 + 0.07)) ** 0.8, 0],
  ];
  return {
    still: mergeGeometries(still),
    tail: mergeGeometries([
      fin(
        Array.from({ length: 13 }, (_, i) => row(i / 12)),
        0x7b7a48,
      ),
      paint(
        new T.ConeGeometry(0.06, 0.5, 10)
          .rotateZ(-PI / 2)
          .translate(0.24, 0, 0),
        0x4a4d2b,
      ),
    ]),
    hinge: 0,
  };
}
function crabParts() {
  const shell = new T.Color(0x53705a),
    edge = new T.Color(0x3f7f9a),
    pale = new T.Color(0xe9ecdf);
  const top = (c, x, y, z) => {
    c.copy(pale).lerp(shell, smoothstep(y, -0.02, 0.02));
    if (y > 0) c.lerp(edge, smoothstep(Math.abs(z), 0.2, 0.36));
  };
  const parts = [paint(ball(0, 0, 0, 0.19, 0.085, 0.35, 28), top)];
  const blue = 0x2f78c8,
    navy = 0x2a5c94,
    red = 0xd8472e;
  for (const s of [-1, 1]) {
    // The long spine on each side of the shell.
    parts.push(
      paint(
        new T.ConeGeometry(0.045, 0.2, 10)
          .rotateX((s * PI) / 2)
          .translate(-0.01, 0.005, s * 0.4),
        0x5d8b98,
      ),
      limb(
        [
          [-0.17, 0.02, s * 0.06],
          [-0.2, 0.09, s * 0.075],
        ],
        0.012,
        0x51604f,
      ),
      paint(ball(-0.205, 0.1, s * 0.077, 0.02, 0.02, 0.02, 12), 0x0b0b0c),
      // Arm, claw and its two red-tipped fingers.
      limb(
        [
          [-0.1, -0.02, s * 0.24],
          [-0.22, 0.0, s * 0.4],
          [-0.33, 0.01, s * 0.36],
        ],
        0.036,
        blue,
      ),
      paint(ball(-0.4, 0.015, s * 0.3, 0.095, 0.05, 0.055), blue),
    );
    for (const k of [-1, 1])
      parts.push(
        limb(
          [
            [-0.45, 0.015, s * 0.3 + k * 0.025],
            [-0.53, 0.018, s * 0.27 + k * 0.045],
            [-0.6, 0.015, s * 0.25 + k * 0.012],
          ],
          0.015,
          (c, x) => c.setHex(x < -0.55 ? red : blue),
        ),
      );
    for (let k = 0; k < 4; k++) {
      const x = -0.07 + 0.07 * k,
        lean = -0.09 + 0.085 * k;
      const last = k === 3;
      parts.push(
        limb(
          [
            [x, -0.03, s * 0.24],
            [x + lean * 0.6, 0.05, s * 0.42],
            [x + lean * 1.3, last ? 0.02 : -0.15, s * (last ? 0.5 : 0.55)],
          ],
          0.019,
          navy,
        ),
      );
      // The back legs end in paddles for swimming.
      if (last)
        parts.push(
          paint(
            ball(x + lean * 1.7, 0.02, s * 0.56, 0.05, 0.014, 0.075, 14),
            blue,
          ),
        );
    }
  }
  return { still: mergeGeometries(parts) };
}
function horseshoeParts() {
  const rim = new T.Color(0x4a3a22),
    dome = new T.Color(0x8a7040);
  const shell = (c, x, y) => c.copy(rim).lerp(dome, smoothstep(y, 0.01, 0.13));
  // A domed shell with a flat underside.
  const cap = (x, w, h, d, taper = 0) => {
    const g = new T.SphereGeometry(1, 36, 24),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      p.setXYZ(
        i,
        x + p.getX(i) * w,
        y > 0 ? y * h : y * 0.025,
        p.getZ(i) * d * (1 - taper * p.getX(i)),
      );
    }
    g.computeVertexNormals();
    return paint(g, shell);
  };
  const parts = [
    cap(-0.2, 0.29, 0.17, 0.32),
    cap(0.12, 0.21, 0.115, 0.22, 0.32),
    // The tail spine turns the animal over when a wave flips it.
    paint(
      new T.ConeGeometry(0.024, 0.42, 10)
        .rotateZ(-PI / 2)
        .translate(0.5, 0.03, 0),
      0x3d2f1c,
    ),
    limb(
      [
        [-0.36, 0.135, 0],
        [-0.2, 0.172, 0],
        [0.0, 0.13, 0],
      ],
      0.011,
      0x6b5530,
    ),
  ];
  for (const s of [-1, 1]) {
    parts.push(
      limb(
        [
          [-0.33, 0.105, s * 0.15],
          [-0.2, 0.142, s * 0.17],
          [-0.04, 0.105, s * 0.15],
        ],
        0.01,
        0x6b5530,
      ),
      paint(ball(-0.19, 0.137, s * 0.185, 0.034, 0.018, 0.016, 12), 0x15110b),
    );
    for (let k = 0; k < 5; k++) {
      const x = 0.08 + 0.05 * k;
      parts.push(
        limb(
          [
            [x, 0.01, s * (0.2 - 0.022 * k)],
            [x + 0.02, 0.01, s * (0.23 - 0.025 * k)],
            [x + 0.05, 0.01, s * (0.25 - 0.028 * k)],
          ],
          0.007,
          0x3d2f1c,
        ),
        limb(
          [
            [-0.32 + 0.055 * k, -0.01, s * 0.04],
            [-0.32 + 0.06 * k, -0.035, s * 0.14],
            [-0.33 + 0.075 * k, -0.055, s * 0.2],
          ],
          0.013,
          0x54422a,
        ),
      );
    }
  }
  return { still: mergeGeometries(parts) };
}
function flyerParts() {
  const back = new T.Color(0x1d4f9c),
    side = new T.Color(0xdfeaf2);
  const still = [
    paint(ball(-0.08, 0, 0, 0.4, 0.085, 0.07), (c, x, y) =>
      c.copy(side).lerp(back, smoothstep(y, -0.005, 0.035)),
    ),
  ];
  for (const s of [-1, 1])
    still.push(
      paint(ball(-0.37, 0.015, s * 0.045, 0.028, 0.028, 0.016, 12), 0xf0f4f0),
      paint(ball(-0.374, 0.015, s * 0.054, 0.016, 0.017, 0.012, 12), 0x07090d),
    );
  still.push(
    fin(
      [
        [
          [0.12, 0.055, 0],
          [0.17, 0.13, 0],
        ],
        [
          [0.26, 0.03, 0],
          [0.27, 0.07, 0],
        ],
      ],
      0x6f8fb8,
    ),
  );
  // The lower half of the tail is longer. It drives the fish into the air.
  const tail = fin(
    [
      [
        [0.02, 0.012, 0],
        [0.17, 0.13, 0],
      ],
      [
        [0.03, 0, 0],
        [0.09, 0, 0],
      ],
      [
        [0.02, -0.012, 0],
        [0.22, -0.17, 0],
      ],
    ],
    0x5b7ea8,
  );
  // Each wing is hinged at the shoulder, with ribs in two shades of blue.
  const wing = (s) =>
    fin(
      Array.from({ length: 12 }, (_, i) => {
        const a = 0.12 + (i / 11) * 1.15,
          reach = 0.47 * (1 - 0.34 * (i / 11) ** 2);
        return [
          [0.014 * i, 0, 0],
          [reach * sin(a) + 0.03, 0.012 * (i % 2), s * reach * cos(a)],
        ];
      }),
      (c, x, y, z) => c.setHex(Math.abs(z) > 0.3 ? 0x8fb4dc : 0x4d7fbd),
    );
  return {
    still: mergeGeometries(still),
    tail,
    hinge: 0.28,
    wings: [wing(-1), wing(1)],
  };
}
function blobParts() {
  const pink = new T.Color(0xe6aca0),
    pale = new T.Color(0xf6d3c6),
    dusk = new T.Color(0xb9747a);
  const body = new T.SphereGeometry(1, 56, 40);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    // A heavy, sagging head that narrows quickly towards the tail.
    const back = smoothstep(x, -0.35, 1);
    const slim = 1 - 0.76 * back;
    const sag = y < 0 ? 1 + 0.14 * (1 - back) : 1;
    const jowl = 1 + 0.13 * smoothstep(-y, 0, 0.6) * (1 - back);
    y = y * 0.27 * slim * sag;
    z = z * 0.27 * slim * jowl;
    x = x * 0.4 - 0.08;
    const fold = 0.007 * sin(x * 38 + y * 20) * (1 - back);
    p.setXYZ(i, x + fold, y - 0.02 * (1 - back), z);
  }
  body.computeVertexNormals();
  const skin = (c, x, y, z) =>
    c
      .copy(pink)
      .lerp(pale, smoothstep(-y, 0.02, 0.24) * 0.8)
      .lerp(
        dusk,
        0.35 * smoothstep(sin(x * 19 + z * 11) * cos(y * 23), 0.4, 1),
      );
  const still = [
    paint(body, skin),
    // The famous drooping nose.
    paint(ball(-0.475, 0.0, 0, 0.066, 0.085, 0.066, 24), (c, x, y) =>
      c.copy(pink).lerp(dusk, 0.35 * smoothstep(-y, -0.02, 0.09)),
    ),
    paint(ball(-0.445, 0.065, 0, 0.055, 0.075, 0.045), 0xe6aca0),
    // A wide mouth that turns down at both corners.
    limb(
      [
        [-0.3, -0.175, -0.2],
        [-0.405, -0.13, -0.12],
        [-0.45, -0.108, 0],
        [-0.405, -0.13, 0.12],
        [-0.3, -0.175, 0.2],
      ],
      0.016,
      0x7a3d48,
    ),
    limb(
      [
        [-0.31, -0.205, -0.17],
        [-0.41, -0.168, -0.09],
        [-0.435, -0.155, 0],
        [-0.41, -0.168, 0.09],
        [-0.31, -0.205, 0.17],
      ],
      0.025,
      0xf0beb0,
    ),
  ];
  for (const s of [-1, 1]) {
    still.push(
      paint(ball(-0.372, 0.09, s * 0.142, 0.047, 0.047, 0.043), 0xf4ddd2),
      paint(ball(-0.4, 0.092, s * 0.16, 0.028, 0.031, 0.028), 0x0a0a0e),
      paint(ball(-0.424, 0.104, s * 0.168, 0.006, 0.006, 0.006, 8), 0xffffff),
      fin(
        Array.from({ length: 8 }, (_, i) => {
          const u = i / 7,
            a = -0.9 + 1.8 * u;
          return [
            [-0.08 + 0.05 * u, -0.09 + 0.07 * u, s * 0.235],
            [
              -0.02 + 0.2 * cos(a * 0.8),
              -0.1 + 0.15 * sin(a),
              s * (0.32 + 0.03 * sin(u * PI)),
            ],
          ];
        }),
        0xd98f8c,
      ),
    );
  }
  still.push(
    fin(
      Array.from({ length: 12 }, (_, i) => {
        const u = i / 11,
          x = -0.02 + 0.33 * u;
        const y = 0.225 - 0.17 * u ** 1.3;
        return [
          [x, y, 0],
          [x + 0.03, y + 0.075 * sin(PI * u) ** 0.6 + 0.006 * (i % 2), 0],
        ];
      }),
      0xd98f8c,
    ),
  );
  return {
    still: mergeGeometries(still),
    tail: mergeGeometries([
      paint(ball(0.02, 0, 0, 0.09, 0.055, 0.05), 0xe0a197),
      fin(
        Array.from({ length: 10 }, (_, i) => {
          const a = -0.85 + (1.7 * i) / 9;
          return [
            [0.05, 0.05 * sin(a), 0],
            [0.05 + 0.18 * cos(a * 0.7), 0.15 * sin(a), 0],
          ];
        }),
        0xd98f8c,
      ),
    ]),
    hinge: 0.29,
  };
}

const kinds = {
  frog: { build: frogParts, roughness: 0.35 },
  tadpole: { build: tadpoleParts, roughness: 0.35 },
  crab: { build: crabParts, roughness: 0.4 },
  horseshoe: { build: horseshoeParts, roughness: 0.45 },
  flyingfish: { build: flyerParts, roughness: 0.25 },
  blobfish: { build: blobParts, roughness: 0.3, glow: 0.2 },
};
function makeSoft(name, id = 0) {
  const kind = kinds[name];
  kind.parts ??= kind.build();
  const { still, tail, hinge, wings } = kind.parts;
  const material = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: kind.roughness,
    clearcoat: 0.4,
    side: T.DoubleSide,
  });
  if (kind.glow) {
    // Little light reaches 90 m, so keep the soft body faintly visible.
    material.emissive.setHex(0xe6aca0);
    material.emissiveIntensity = kind.glow;
  }
  const group = new T.Group();
  group.add(new T.Mesh(still, material));
  const phase = { value: id * 1.3 },
    speed = { value: 1 };
  if (tail) {
    const mesh = new T.Mesh(tail, material);
    mesh.position.x = hinge;
    mesh.onBeforeRender = () => {
      mesh.rotation.y = 0.38 * sin(phase.value * 1.6);
    };
    group.add(mesh);
  }
  group.userData = { mat: material, phase, speed, soft: true };
  if (wings) {
    const joints = wings.map((geometry, k) => {
      const side = k ? 1 : -1;
      const joint = new T.Group();
      joint.position.set(-0.24, 0.03, side * 0.05);
      joint.add(new T.Mesh(geometry, material));
      group.add(joint);
      return [joint, side];
    });
    // Folded wings lie flat along the body. Open ones point sideways.
    group.userData.setWings = (open) => {
      for (const [joint, side] of joints) {
        joint.rotation.set(-side * 0.2 * open, 0, 0);
        joint.scale.set(1, 1, 0.06 + 0.94 * open); // Closes like a fan.
      }
    };
    group.userData.setWings(0);
  }
  return group;
}
export const makeFrog = (id) => makeSoft("frog", id);
export const makeTadpole = (id) => makeSoft("tadpole", id);
export const makeBlueCrab = (id) => makeSoft("crab", id);
export const makeHorseshoeCrab = (id) => makeSoft("horseshoe", id);
export const makeFlyingfish = (id) => makeSoft("flyingfish", id);
export const makeBlobfish = (id) => makeSoft("blobfish", id);
