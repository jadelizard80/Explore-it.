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
  // A broad, buoyant head and a narrow tail stock, as seen under pressure.
  const back = new T.Color(0x895c52),
    belly = new T.Color(0xefd0b8);
  const patch = new T.Color(0x503c3b);
  function skin(c, x, y, z) {
    const cloud = sin(29 * x + 3 * sin(z * 23)) * cos(26 * y + 2 * sin(x * 36));
    const grain = sin(174 * x + sin(142 * z)) * sin(133 * z + 129 * y);
    c.copy(belly)
      .lerp(back, smoothstep(y, -0.15, 0.115))
      .lerp(
        patch,
        0.43 * smoothstep(cloud, 0.15, 0.9) * smoothstep(y, -0.18, 0.015),
      )
      .multiplyScalar(1 + 0.08 * grain + 0.042 * sin(62 * x + 39 * y + 23 * z));
  }
  const body = new T.SphereGeometry(1, 120, 86),
    p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const rear = smoothstep(u, -0.59, 0.94);
    const width =
      0.26 * (1 - 0.79 * rear) * (1 + 0.09 * smoothstep(-y, 0, 0.65));
    const folds =
      0.004 * sin(u * 39 + y * 7) * smoothstep(Math.abs(z), 0.42, 0.85);
    p.setXYZ(
      i,
      0.415 * u - 0.075 - 0.011 * expNose(y, z),
      0.211 * y * (1 - 0.74 * rear) - 0.019 * (1 - rear),
      z * (width + folds),
    );
  }
  function expNose(y, z) {
    return Math.exp(-15 * (y - 0.12) ** 2 - 17 * z * z);
  }
  body.computeVertexNormals();
  const still = [paint(body, skin)];
  // The jaw wraps around the blunt snout, with the corners tucked into the cheeks.
  const jaw = Array.from({ length: 15 }, (_, i) => {
    const z = (i - 7) / 7;
    return [
      -0.477 + 0.086 * z * z + 0.076 * z ** 6,
      -0.069 - 0.029 * z * z,
      0.16 * z,
    ];
  });
  still.push(
    limb(
      jaw.map(([x, y, z]) => [x + 0.016, y - 0.014, z]),
      0.018,
      0xc68e7b,
    ),
    limb(jaw, 0.0068, 0x421e26),
    limb(
      jaw.map(([x, y, z]) => [x - 0.002, y + 0.009, z]),
      0.009,
      0xcd9786,
    ),
  );
  for (const s of [-1, 1]) {
    still.push(
      paint(ball(-0.349, 0.066, s * 0.132, 0.062, 0.056, 0.052, 32), skin),
      paint(ball(-0.364, 0.073, s * 0.149, 0.043, 0.041, 0.04, 32), 0x39251f),
      paint(ball(-0.372, 0.077, s * 0.158, 0.037, 0.035, 0.036, 32), 0xb5804f),
      paint(ball(-0.38, 0.08, s * 0.165, 0.032, 0.032, 0.032, 32), 0x0a1015),
      paint(ball(-0.398, 0.099, s * 0.183, 0.006, 0.006, 0.006, 12), 0xe3eff2),
      paint(ball(-0.477, 0.018, s * 0.061, 0.009, 0.005, 0.007), 0x5d3533),
      limb(
        [
          [-0.18, 0.052, s * 0.226],
          [-0.163, -0.019, s * 0.235],
          [-0.17, -0.076, s * 0.223],
          [-0.21, -0.116, s * 0.199],
        ],
        0.005,
        0x855447,
      ),
    );
  }
  // A thin web between the supporting fin rays.
  function fan(point, rays) {
    const parts = [],
      pairs = [];
    for (let k = 0; k <= rays * 3; k++) {
      const u = k / (rays * 3);
      const [base, tip] = point(u);
      pairs.push([base, tip]);
      if (k % 3 === 0) parts.push(limb([base, tip], 0.00125, 0xb18269));
    }
    parts.push(fin(pairs, 0x966253));
    return mergeGeometries(parts);
  }
  for (const s of [-1, 1])
    still.push(
      fan((u) => {
        const x = -0.115 + 0.405 * u;
        return [
          [x, 0, 0],
          [
            x + 0.032,
            s *
              (0.158 - 0.135 * u + 0.058 * sin(PI * u) ** 0.6) *
              (s < 0 ? 0.76 : 1),
            0,
          ],
        ];
      }, 16),
    );
  const fins = [-1, 1].map((s) =>
    fan((u) => {
      const a = (u - 0.5) * 2.78;
      return [
        [0, 0.052 * sin(a), 0],
        [0.23 * cos(a), 0.133 * sin(a) - 0.026, s * (0.046 + 0.113 * cos(a))],
      ];
    }, 15),
  );
  const tail = mergeGeometries([
    paint(ball(0.013, 0, 0, 0.075, 0.033, 0.023), skin),
    fan((u) => {
      const a = (u - 0.5) * 1.85;
      return [
        [0.018, 0.031 * sin(a), 0],
        [0.207 * cos(a * 0.76), 0.103 * sin(a), 0],
      ];
    }, 13),
  ]);
  return { still: mergeGeometries(still), tail, hinge: 0.293, fins };
}

const kinds = {
  frog: { build: frogParts, roughness: 0.35 },
  tadpole: { build: tadpoleParts, roughness: 0.35 },
  horseshoe: { build: horseshoeParts, roughness: 0.45 },
  flyingfish: { build: flyerParts, roughness: 0.25 },
  blobfish: { build: blobParts, roughness: 0.47, glow: 0.085 },
};
function makeSoft(name, id = 0) {
  const kind = kinds[name];
  kind.parts ??= kind.build();
  const { still, tail, hinge, wings, fins } = kind.parts;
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
  const caudal = tail && new T.Mesh(tail, material);
  if (caudal) {
    caudal.position.x = hinge;
    if (!fins)
      caudal.onBeforeRender = () => {
        caudal.rotation.y = 0.38 * sin(phase.value * 1.6);
      };
    group.add(caudal);
  }
  group.userData = { mat: material, phase, speed, soft: true };
  if (fins) {
    const fans = fins.map((geometry, i) => {
      const fan = new T.Mesh(geometry, material);
      fan.position.set(-0.155, -0.033, i ? 0.198 : -0.198);
      group.add(fan);
      return fan;
    });
    group.userData.animate = () => {
      const beat = phase.value * 0.59;
      caudal.rotation.y = 0.145 * sin(beat);
      fans.forEach((fan, i) => {
        const side = i ? 1 : -1;
        fan.rotation.y = side * (0.08 + 0.15 * sin(beat + 0.3 * side));
        fan.rotation.x = side * 0.09 * cos(beat);
      });
    };
  }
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
export const makeHorseshoeCrab = (id) => makeSoft("horseshoe", id);
export const makeFlyingfish = (id) => makeSoft("flyingfish", id);
export const makeBlobfish = (id) => makeSoft("blobfish", id);
