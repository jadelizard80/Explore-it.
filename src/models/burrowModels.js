import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { LANE, SQUASH, moundOf, rings, sandAt, wornRim } from "../world/burrowShape.js";
import { hash } from "../world/plantTiles.js";
import { REACH } from "../animals/burrowPairs.js";

const { sin, cos, PI } = Math;
const { lerp } = T.MathUtils;
const V = T.Vector3;
const cream = 0xffefd0,
  red = 0xc42e18,
  black = 0x101116;
const cache = new Map();
function colored(g, shade) {
  g.deleteAttribute("uv");
  const p = g.attributes.position,
    c = new T.Color(),
    colors = [];
  for (let i = 0; i < p.count; i++) {
    if (typeof shade === "function") shade(c, p.getX(i), p.getY(i), p.getZ(i));
    else c.setHex(shade);
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return g;
}
function oval(x, y, z, w, h, d, tint, turn = 0, detail = 1) {
  const g = new T.SphereGeometry(1, 20 * detail, 12 * detail)
    .scale(w, h, d)
    .rotateY(turn)
    .translate(x, y, z);
  return colored(g, tint);
}
function strand(points, r, tint) {
  const path = new T.CatmullRomCurve3(points.map((v) => new V(...v)));
  return colored(new T.TubeGeometry(path, 12, r, 6), tint);
}
function part(parent, key, build) {
  if (!cache.has(key)) cache.set(key, mergeGeometries(build()));
  const mesh = new T.Mesh(cache.get(key), parent.userData.mat);
  parent.add(mesh);
  return mesh;
}
function animal() {
  const group = new T.Group();
  group.userData = {
    soft: true,
    phase: { value: 0 },
    speed: { value: 1 },
    mat: new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.44,
      side: T.DoubleSide,
    }),
  };
  return group;
}

function finFan(edge, n, yellow) {
  const vertices = [],
    index = [],
    parts = [];
  for (let k = 0; k <= n; k++) {
    const [a, b] = edge(k / n);
    vertices.push(...a, ...b);
    if (k) index.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1);
    parts.push(strand([a, b], 0.0017, yellow ? 0xffe569 : 0xf8c064));
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  parts.push(
    colored(geo, (c, x, y) =>
      c.setHex(yellow ? (Math.abs(y) > 0.16 ? 0x6bd4d7 : 0xeab332) : Math.abs(y) > 0.112 ? 0xbd4620 : 0xe5b885),
    ),
  );
  return parts;
}

export function makeWatchman(yellow = false) {
  const fan = (edge, n) => finFan(edge, n, yellow);
  const key = yellow ? "yellowGuard" : "guard";
  const group = animal();
  part(group, key, () => {
    const body = new T.SphereGeometry(1, 144, 72),
      p = body.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i),
        t = (u + 1) / 2;
      const r = (yellow ? 1.1 : 1) * (1 - 0.68 * t) * (0.94 + 0.5 * (1 - t) ** 3);
      p.setXYZ(
        i,
        u * 0.416 - 0.084,
        p.getY(i) * 0.112 * r,
        p.getZ(i) * 0.104 * r,
      );
    }
    body.computeVertexNormals();
    const pieces = [
      colored(body, (c, x, y, z) => {
        if (yellow) {
          const fleck = sin(133 * x + 1.5 * sin(73 * y)) * cos(144 * y + z * 52);
          c.setHex(y < -0.056 ? 0xffdd52 : 0xffb600);
          c.multiplyScalar(0.96 + 0.04 * cos(49 * x + 9 * y));
          if (fleck > (x < -0.12 ? 0.76 : 0.9)) c.setHex(0x3cbeec);
          return;
        }
        const band = cos(
          ((x + 0.394 + y * 0.23 + 0.006 * sin(63 * y)) * 2 * PI) / 0.111,
        );
        const speck = sin(176 * x + sin(91 * y)) * sin(196 * y + z * 94);
        c.setHex(0xffedbc).lerp(
          new T.Color(0x9c2614),
          T.MathUtils.smoothstep(band, -0.04, 0.18),
        );
        if (speck > 0.78) c.setHex(0x69e5ed);
        else if (x < -0.35 && speck < -0.58) c.setHex(0xc44a22);
        c.multiplyScalar(0.9 + 0.12 * sin(156 * x + 91 * z) * cos(140 * y));
      }),
    ];
    for (const s of [-1, 1]) {
      pieces.push(
        oval(-0.391, 0.065, s * 0.048, 0.049, 0.046, 0.041, 0xd09446),
        oval(-0.399, 0.073, s * 0.065, 0.036, 0.036, 0.03, 0xeac350),
        oval(-0.404, 0.076, s * 0.074, 0.028, 0.028, 0.025, black),
        oval(-0.417, 0.089, s * 0.09, 0.006, 0.006, 0.006, 0xfff5de),
        strand(
          [
            [-0.492, -0.007, 0],
            [-0.475, -0.019, s * 0.036],
            [-0.439, -0.027, s * 0.064],
          ],
          0.004,
          0x6e301b,
        ),
        strand(
          [
            [-0.299, 0.046, s * 0.073],
            [-0.277, 0.007, s * 0.092],
            [-0.302, -0.054, s * 0.066],
          ],
          0.003,
          0xaa5c37,
        ),
        ...fan(
          (u) => [
            [-0.244, -0.02, s * 0.066],
            [
              -0.185 + 0.105 * sin(PI * u),
              -0.108 + 0.098 * u,
              s * (0.115 + 0.07 * sin(PI * u)),
            ],
          ],
          10,
        ),
      );
    }
    if (yellow) {
      for (const s of [-1, 1]) {
        for (const [x, y, z] of [[-0.43, 0.012, 0.069], [-0.39, -0.015, 0.088],
          [-0.361, 0.03, 0.093], [-0.32, -0.02, 0.098], [-0.26, 0.048, 0.087]]) {
          pieces.push(oval(x, y, s*z, 0.009, 0.008, 0.01, 0x58ddff));
        }
      }
    }
    for (const [start, len, high] of [
      [-0.26, 0.18, 0.099],
      [-0.06, 0.29, 0.065],
    ]) {
      pieces.push(
        ...fan((u) => {
          const x = start + len * u;
          return [
            [x, 0.025, 0],
            [x + 0.047, 0.079 - 0.13 * x + high * sin(PI * u) ** 0.63, 0],
          ];
        }, 12),
      );
    }
    return pieces;
  });
  const tail = part(group, key + "Tail", () => [
    oval(0.022, 0, 0, 0.065, 0.032, 0.019, yellow ? 0xffbe00 : 0xbb471c),
    ...fan(
      (u) => [
        [0.016, 0.05 * (u - 0.5), 0],
        [0.137 + 0.065 * sin(PI * u), 0.183 * (u - 0.5), 0],
      ],
      15,
    ),
  ]);
  tail.position.x = 0.302;
  group.userData.animate = (t, f) => {
    tail.rotation.y =
      f.warning > 0 ? 0.71 * sin(40 * f.warning) : 0.105 * sin(3 * t);
    tail.rotation.z = 0.036 * sin(t * 2.8);
  };
  return group;
}

export function makePistol(tiger = false) {
  const key = tiger ? "tigerPistol" : "pistol";
  const group = animal();
  const band = (c, x, y, z) => {
    if (tiger) {
      const ripple = sin(79 * y + 34 * z) + 0.44 * cos(127 * z - 32 * x);
      const stripe = cos(61 * x + ripple + 0.7 * sin(55 * x + 90 * y));
      c.setHex(stripe > 0.22 ? 0x533421 : stripe > -0.18 ? 0xae6e32 : 0xffefc6);
      c.multiplyScalar(0.91 + 0.09 * sin(290 * x + 173 * z) * cos(229 * y));
      return;
    }
    const edge = sin(44 * x + 4 * y + 2 * sin(z * 16));
    c.setHex(edge > 0.17 ? 0xd32c0e : 0xfff6da).multiplyScalar(
      0.92 + 0.08 * sin(172 * x + z * 48),
    );
  };
  part(group, key, () => {
    const pieces = [oval(-0.076, 0.024, 0, 0.19, 0.1, 0.088, band)];
    for (let k = 0; k < 6; k++) {
      const x = 0.069 + k * 0.051,
        r = 0.092 - 0.007 * k;
      pieces.push(
        oval(
          x,
          0.031 - 0.0028 * k * k,
          0,
          0.058,
          r,
          r * 0.86,
          tiger ? band : k % 2 ? cream : red,
        ),
      );
    }
    for (let k = -2; k <= 2; k++)
      pieces.push(
        oval(
          0.383,
          -0.052,
          k * 0.035,
          0.099,
          0.012,
          0.034,
          tiger ? band : k % 2 ? 0xe95922 : cream,
          -k * 0.22,
        ),
      );
    for (const s of [-1, 1]) {
      pieces.push(
        oval(-0.222, 0.071, s * 0.055, 0.031, 0.03, 0.028, 0xd88d21),
        oval(-0.234, 0.079, s * 0.059, 0.019, 0.02, 0.021, black),
        strand(
          [
            [-0.207, 0.042, s * 0.036],
            [-0.293, 0.086, s * 0.057],
            [-0.402, 0.105, s * 0.085],
          ],
          0.004,
          cream,
        ),
      );
    }
    return pieces;
  });
  const legs = [],
    claws = [];
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const leg = part(group, "legs" + s, () => [
        strand(
          [
            [0, 0, 0],
            [0.008, -0.005, s * 0.082],
            [0.062, -0.124, s * 0.129],
          ],
          0.008,
          0xf5b53f,
        ),
        strand(
          [
            [0.062, -0.124, s * 0.129],
            [0.047, -0.148, s * 0.153],
          ],
          0.005,
          cream,
        ),
      ]);
      leg.position.set(-0.132 + i * 0.064, -0.01, s * 0.048);
      legs.push(leg);
    }
    const claw = part(group, key + "Pincer" + s, () => [
      strand(
        [
          [0, 0, 0],
          [-0.058, -0.025, s * 0.075],
          [-0.125, -0.017, s * 0.085],
        ],
        0.025,
        0xf89e33,
      ),
      oval(-0.211, -0.024, s * 0.086, 0.124, 0.067, 0.072, band),
      strand(
        [
          [-0.273, -0.031, s * 0.055],
          [-0.353, -0.045, s * 0.06],
          [-0.39, -0.038, s * 0.081],
        ],
        0.017,
        cream,
      ),
      strand(
        [
          [-0.279, -0.026, s * 0.119],
          [-0.342, -0.022, s * 0.114],
          [-0.38, -0.028, s * 0.09],
        ],
        0.019,
        tiger ? 0xa45516 : red,
      ),
    ]);
    claw.position.set(-0.155, -0.022, s * 0.048);
    if (s < 0) claw.scale.set(0.81, 0.53, 0.57);
    claws.push(claw);
  }
  // One long antenna reaches across to the goby's flank.
  const whisker = part(group, "contact", () => [
    strand(
      [
        [0, 0, 0],
        [0.45, 0.086, 0],
        [1, 0, 0],
      ],
      0.004,
      0xffe7a3,
    ),
  ]);
  whisker.position.set(-0.218, 0.059, -0.04);
  const free = part(group, "freeWhisker", () => [
    strand(
      [
        [0, 0, 0],
        [-0.32, 0.097, 0.09],
        [-0.74, 0.041, 0.35],
      ],
      0.004,
      cream,
    ),
  ]);
  free.position.set(-0.218, 0.06, 0.04);
  // The collapsing bubble that stuns its prey.
  const jet = part(group, "snapJet", () =>
    Array.from({ length: 14 }, (_, i) =>
      oval(0.1 * hash(i, 24, 5) * sin(i * 2.4), 0.13 * (hash(i, 23, 5) - 0.5),
        0.1 * hash(i, 24, 5) * cos(i * 2.4), 0.014, 0.015, 0.014, 0xffffff),
    ),
  );
  jet.material = new T.MeshBasicMaterial({
    color: 0xe2ffff, transparent: true, opacity: 0.85,
  });
  jet.visible = false;
  const muzzle = new V(-0.6, -0.02, 0.09), goal = new V();
  group.userData.animate = (t, f, partner) => {
    const pace = f.digging ? 9 : 3;
    // Legs fold against the body inside the tunnel.
    const tuck = f.tuck || 0;
    legs.forEach((leg, i) => {
      leg.rotation.y = 0.31 * (1 - tuck) * sin(t * pace + i * 2.1);
      leg.scale.set(1, 1 - 0.65 * tuck, 1 - 0.65 * tuck);
    });
    // Both claws reach down to the sand and push it.
    const push = f.press || 0;
    claws.forEach((claw, i) => {
      claw.rotation.z = lerp(0.04 - 0.14 * tuck, f.claws?.[i] ?? 0, push);
      claw.rotation.y = (i ? -1 : 1) * (0.16 + 0.12 * tuck) * push;
      claw.position.x = -0.155 - (i ? 0 : REACH * push);
    });
    // Snap the big claw shut and send the bubbles to where the prey was.
    const snap = f.snap > 0 ? f.snap / 0.45 : 0;
    jet.visible = snap > 0;
    if (snap) {
      claws[1].rotation.z -= 0.5 * snap;
      claws[1].rotation.y -= 0.3 * sin(PI * snap);
      if (f.snapAt) group.worldToLocal(jet.position.copy(f.snapAt));
      else jet.position.copy(muzzle);
      jet.position.lerp(muzzle, Math.max(0, 3 * snap - 2));
      jet.scale.setScalar(0.6 + 2.2 * sin(PI * snap));
    }
    free.rotation.y = 0.11 * sin(t * 2);
    if (partner) {
      goal.copy(partner.position);
      goal.x += 0.14;
      goal.z += 0.036;
      group.worldToLocal(goal);
      goal.sub(whisker.position);
    } else goal.set(-0.65, 0.1, -0.32);
    whisker.scale.x = goal.length();
    whisker.quaternion.setFromUnitVectors(axis, goal.normalize());
  };
  return group;
}
const axis = new V(1, 0, 0);

export function makeDen() {
  const group = animal();
  group.userData.mat.roughness = 1;
  part(group, "sand", () => {
    const positions = [],
      colors = [],
      index = [];
    // Built with the lane along +x and turned into place below.
    for (const [k, [r, y, shift, color]] of rings.entries()) {
      for (let n = 0; n <= 56; n++) {
        const a = (n * 2 * PI) / 56;
        // Only the outer sand is uneven. The tunnel stays wide enough.
        const uneven = T.MathUtils.smoothstep(r, 0.16, 0.23);
        const radius = r * (1 + uneven * (0.065 * sin(a * 5) + 0.05 * cos(a * 9)));
        const height = y > 0 ? y * wornRim(a) * (1 + 0.16 * sin(7 * a)) : y;
        positions.push(
          radius * cos(a) - shift,
          height,
          radius * SQUASH * sin(a),
        );
        colors.push(
          ...new T.Color(color)
            .multiplyScalar(0.84 + 0.26 * hash(n, k, 7))
            .toArray(),
        );
        const v = k * 57 + n;
        if (n && k) index.push(v - 58, v - 57, v, v - 58, v, v - 1);
      }
    }
    const rim = new T.BufferGeometry();
    rim.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    rim.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    rim.setIndex(index);
    rim.computeVertexNormals();
    rim.rotateY(PI + LANE);
    const pieces = [rim];
    for (let i = 0; i < 52; i++) {
      const a = i * 2.4,
        r = 0.225 + 0.235 * hash(i, 3, 1),
        size = 0.008 + 0.037 * hash(i, 3, 2);
      // Leave the shrimp's lane clear of rubble.
      if (cos(a - PI + LANE) > 0.6) continue;
      const g = new T.DodecahedronGeometry(size).scale(1, 0.6, 0.78);
      const rock = g.index
        ? g
        : g.setIndex(
            Array.from({ length: g.attributes.position.count }, (_, j) => j),
          );
      pieces.push(
        colored(
          rock.translate(
            r * cos(a),
            0.006 + (0.051 * (0.46 - r)) / 0.24,
            0.87 * r * sin(a),
          ),
          [0xe1c99e, 0x937452, 0x786962, 0xd2b481][i % 4],
        ),
      );
    }
    return pieces;
  });
  // A low, uneven mound with coarse grains scattered down the sides.
  const sand = [0xeac993, 0xc09968, 0xf3ddaf, 0xb18c60];
  const mound = part(group, "spoil", () => {
    const dome = new T.SphereGeometry(1, 42, 18, 0, 2 * PI, 0, PI / 2);
    const p = dome.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const ripple = 1 + 0.08 * sin(9*x + 6*z) + 0.05 * cos(17*z);
      p.setXYZ(i, x * ripple, p.getY(i) ** 2 * ripple, z * ripple);
    }
    dome.computeVertexNormals();
    const pieces = [colored(dome, (c, x, y, z) => {
      c.setHex(0xe7c797).multiplyScalar(0.74 + 0.22*y + 0.13*sin(66*x + 41*z));
    })];
    for (let i = 0; i < 50; i++) {
      const r = 0.94 * Math.sqrt(hash(i, 31, 4));
      const x = r * cos(i * 2.4), z = r * sin(i * 2.4);
      const ripple = 1 + 0.08 * sin(9*x + 6*z) + 0.05 * cos(17*z);
      pieces.push(oval(x*ripple, (1-r*r)*ripple, z*ripple,
        0.036, 0.047, 0.032, sand[i % 4]));
    }
    return pieces;
  });
  // The load is a small heap that the shrimp bulldozes along the ground.
  const heap = part(group, "heap", () => {
    const dome = new T.SphereGeometry(1, 26, 12, 0, 2 * PI, 0, PI / 2);
    const p = dome.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const bump = 1 + 0.12 * sin(7 * x + 5 * z) + 0.08 * cos(11 * z);
      p.setXYZ(i, x * bump, p.getY(i) ** 1.5 * bump, z * bump);
    }
    dome.computeVertexNormals();
    const pieces = [colored(dome, (c, x, y, z) =>
      c.setHex(0xe7c797).multiplyScalar(0.72 + 0.26 * y + 0.12 * sin(31 * x + 23 * z)))];
    for (let i = 0; i < 26; i++) {
      const r = 1.08 * Math.sqrt(hash(i, 1, 1));
      pieces.push(oval(r * cos(i * 2.4), Math.max(0.05, 1 - r * r), r * sin(i * 2.4),
        0.13, 0.16, 0.13, sand[i % 4]));
    }
    return pieces;
  });
  const place = (mesh, x, y) => mesh.position.set(-x * cos(LANE), y, x * sin(LANE));
  mound.rotation.y = heap.rotation.y = LANE;
  group.userData.animate = (pair, occupied) => {
    const { x, long, high, wide } = moundOf(pair.pile);
    mound.visible = pair.pile > 0;
    place(mound, x, 0.001);
    mound.scale.set(long, high, wide);
    heap.visible = occupied && pair.load > 0.02;
    if (!heap.visible) return;
    // It stays on the sand all the way and flattens where it is left.
    const at = pair.heap, slope = 0.03;
    place(heap, at, sandAt(at, pair.pile) - 0.004);
    heap.rotation.z = -Math.atan2(
      sandAt(at + slope, pair.pile) - sandAt(at - slope, pair.pile), 2 * slope);
    const flat = 1 - pair.load;
    // Bigger claws push more sand.
    heap.scale.set(0.15 * (1 + 0.7 * flat), 0.165 * pair.load, 0.22 * (1 + 0.4 * flat))
      .multiplyScalar(pair.shrimp.size);
  };
  return group;
}

// Peacock mantis shrimp. Both clubs swing out from folded forelimbs.
export function makeMantis() {
  const group = animal();
  group.userData.mat.roughness = 0.29;
  const turquoise = 0x0793bf, wine = 0x630f22, vermilion = 0xdc3113;
  // Broken ivory markings over the dark carapace and folded striking limbs.
  const shell = (c, x, y, z) => {
    const m = sin(x * 102 + sin(y * 91)) * cos(z * 108 + sin(x * 56) + y * 47);
    c.setHex(y < -0.025 ? wine : y > 0.115 ? 0x006886 : 0x453620);
    if (m > 0.19) c.setHex(m > 0.39 ? 0xf3f5d9 : 0x83abb0);
    c.multiplyScalar(0.87 + 0.13 * sin(x * 210 + z * 90));
  };
  const plate = (c, x, y, z) => {
    c.setHex(y < -0.035 ? 0x325061 : 0x778676);
    c.multiplyScalar(0.87 + 0.13 * sin(135*x + 43*z) + 0.07*cos(205*y));
  };
  part(group, "mantis", () => {
    const parts = [
      oval(-0.135, 0.034, 0, 0.205, 0.122, 0.122, shell, 0, 3),
      oval(-0.28, 0.044, 0, 0.101, 0.082, 0.104, shell, 0, 3),
    ];
    for (let n = 0; n < 7; n++) {
      const x = 0.003 + n * 0.051,
        y = 0.036 - 0.0024 * n * n,
        r = 0.115 - 0.006 * n;
      parts.push(
        oval(x + 0.023, y, 0, 0.055, r, r * 1.06, 0x18262b),
        oval(x + 0.012, y, 0, 0.058, r + 0.002, r * 1.07, turquoise),
        oval(
          x,
          y + 0.003,
          0,
          0.061,
          r + 0.003,
          r * 1.08,
          plate,
        ),
      );
    }
    for (let n = -2; n <= 2; n++) {
      parts.push(
        oval(0.395, -0.066, n * 0.05, 0.112, 0.021, 0.044, 0x051e47, -n * 0.27),
        oval(0.38, -0.053, n * 0.05, 0.102, 0.019, 0.04, wine, -n * 0.27),
        oval(0.357, -0.041, n * 0.05, 0.079, 0.016, 0.032, 0x321d31, -n * 0.27),
      );
    }
    for (const s of [-1, 1]) {
      parts.push(
        strand(
          [
            [-0.26, 0.072, s * 0.044],
            [-0.324, 0.18, s * 0.083],
          ],
          0.023,
          turquoise,
        ),
        // Broad green antennal scales with a burgundy edge and dark tips.
        oval(-0.293, 0.084, s * 0.155, 0.139, 0.021, 0.059, wine, s * 0.77),
        oval(-0.293, 0.093, s * 0.155, 0.13, 0.017, 0.054,
          (c, x, y, z) => {
            c.setHex(Math.abs(z) > 0.21 ? 0x172125 : 0x758521);
            c.multiplyScalar(0.85 + 0.15 * sin(352 * (x + s * z)));
          }, s * 0.77, 2),
        oval(-0.305, 0.119, s * 0.06, 0.058, 0.026, 0.039, turquoise),
        strand(
          [
            [-0.293, 0.045, s * 0.051],
            [-0.452, 0.095, s * 0.103],
            [-0.61, 0.023, s * 0.174],
          ],
          0.004,
          turquoise,
        ),
        strand(
          [
            [-0.293, 0.05, s * 0.051],
            [-0.421, 0.122, s * 0.152],
            [-0.53, -0.032, s * 0.265],
          ],
          0.003,
          wine,
        ),
      );
      for (let i = 0; i < 4; i++) {
        const x = -0.104 + i * 0.061;
        parts.push(
          strand(
            [
              [x, -0.01, s * 0.075],
              [x + 0.035, -0.028, s * 0.147],
              [x + 0.074, -0.12, s * 0.18],
            ],
            0.014,
            wine,
          ),
          strand(
            [
              [x + 0.074, -0.12, s * 0.18],
              [x + 0.025, -0.162, s * 0.199],
            ],
            0.008,
            0x370d24,
          ),
        );
      }
    }
    return parts;
  });
  const arms = [],
    eyes = [];
  for (const s of [-1, 1]) {
    const eye = part(group, "mantisEye", () => [
      oval(0, 0, 0, 0.047, 0.057, 0.045, 0x332134),
      oval(-0.006, 0, 0, 0.046, 0.052, 0.044, (c, x, y, z) => {
        c.setHex(Math.abs(y) < 0.004 ? 0x89647f : 0xeab5ca);
        c.multiplyScalar(0.89 + 0.11 * sin(720*x + 240*y) * cos(730*z));
      }, 0, 3),
      oval(-0.046, 0.017, 0.009, 0.006, 0.009, 0.007, 0xfff7eb),
    ]);
    eye.position.set(-0.332, 0.194, s * 0.087);
    eyes.push(eye);
    const arm = part(group, "mantisClub", () => [
      oval(-0.105, 0, 0, 0.122, 0.039, 0.041, shell, 0, 2),
      oval(-0.197, 0, 0, 0.073, 0.049, 0.046, shell, 0, 2),
      oval(-0.215, 0.008, 0, 0.062, 0.04, 0.045, vermilion),
      oval(-0.251, 0.015, 0, 0.029, 0.031, 0.033, 0xff7142),
    ]);
    arm.position.set(-0.202, -0.043, s * 0.108);
    arms.push(arm);
  }
  const bubbles = part(group, "impact", () =>
    Array.from({ length: 12 }, (_, i) =>
      oval(
        0.055 * sin(i * 2.1),
        0.08 * hash(i, 21, 5),
        0.09 * cos(i * 2.1),
        0.012,
        0.014,
        0.012,
        0xcaffff,
      ),
    ),
  );
  group.userData.animate = (t, f) => {
    const u = (f.punch || 0) / 0.28;
    arms.forEach((arm, k) => {
      const extension = k === 1 ? Math.min(1, u * 2.7) : 0;
      arm.position.x = -0.202 - 0.25 * extension;
      arm.rotation.z = (0.37 + 0.05 * sin(3 * t + k)) * (1 - extension);
      arm.rotation.y = (k ? 1 : -1) * (0.18 - 0.54 * extension);
      eyes[k].rotation.y = 0.45 * sin(1.9 * t + 3 * k);
      eyes[k].rotation.z = 0.25 * cos(2.7 * t + k);
    });
    bubbles.visible = u > 0;
    bubbles.position.set(-0.73, 0.14 * (1 - u), 0);
    bubbles.scale.setScalar(0.4 + 1.25 * sin(PI * u));
  };
  group.userData.animate(0, {});
  return group;
}

export function makeCrevice() {
  const group = animal();
  group.userData.mat.roughness = 1;
  part(group, "crevice", () => {
    const parts = [];
    function rock(x, y, z, w, h, d, seed) {
      const g = new T.DodecahedronGeometry(1, 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const a = p.getX(i),
          b = p.getY(i),
          c = p.getZ(i);
        const r =
          1 +
          0.093 * sin(6 * a + seed) * cos(5 * b + 4 * c) +
          0.055 * cos(12 * c + 7 * a);
        p.setXYZ(i, x + a * r * w, y + b * r * h, z + c * r * d);
      }
      g.computeVertexNormals();
      g.setIndex(Array.from({ length: p.count }, (_, i) => i));
      parts.push(
        colored(g, (color, a, b, c) => {
          const grain = sin(73 * a + 24 * b) * cos(86 * c + 91 * b);
          color
            .setHex(0x33424b)
            .lerp(
              new T.Color(0x988768),
              T.MathUtils.smoothstep(b, -0.02, 0.43),
            );
          if (grain > 0.66) color.setHex(0xad807c);
          color.multiplyScalar(
            (0.81 + 0.2 * grain) *
              (0.26 + 0.74 * T.MathUtils.smoothstep(b, -0.05, 0.24)),
          );
        }),
      );
    }
    rock(-0.309, 0.115, 0, 0.175, 0.185, 0.37, 1);
    rock(0.312, 0.117, 0.017, 0.174, 0.19, 0.34, 2);
    rock(0, 0.157, -0.22, 0.352, 0.205, 0.154, 3);
    rock(0, 0.34, 0, 0.49, 0.138, 0.349, 4);
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      if (sin(a) > 0.74) continue;
      rock(0.49 * cos(a), 0.014, 0.39 * sin(a), 0.063, 0.046, 0.071, i);
    }
    return parts;
  });
  return group;
}
