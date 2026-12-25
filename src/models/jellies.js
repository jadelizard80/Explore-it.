import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MOON, CRYSTAL, BOX, MANOWAR } from "../config/balance.js";

const { sin, cos, PI } = Math;
const tau = 2 * PI;
function tube(path, radius, steps = 22) {
  const points = Array.from(
    { length: steps + 1 },
    (_, n) => new T.Vector3(...path(n / steps)),
  );
  return new T.TubeGeometry(new T.CatmullRomCurve3(points), steps, radius, 5);
}
function reshaped(transform) {
  const geo = new T.SphereGeometry(1, 64, 32);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, ...transform(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  return geo;
}
export function makeJelly(id) {
  const sail = id === MANOWAR,
    box = id === BOX,
    moon = id === MOON;
  const root = new T.Group(),
    bell = new T.Group();
  root.add(bell);
  const tint = sail ? 0x3866fe : box ? 0x74f8ed : moon ? 0xc69afc : 0x47deff;
  const accent = sail ? 0xff68c4 : box ? 0xffc887 : moon ? 0xff99cd : 0x67ffbf;
  const mat = new T.MeshStandardMaterial({
    color: tint,
    emissive: tint,
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: sail ? 0.75 : 0.48,
    roughness: 0.19,
    depthWrite: false,
    side: T.DoubleSide,
  });
  root.userData = { soft: true, mat, phase: { value: 0 }, speed: { value: 1 } };
  const lines = (parts, color, opacity, parent = bell) => {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    parent.add(mesh);
    return mesh;
  };
  const ribs = [],
    rim = [],
    arms = [],
    threads = [];
  if (sail) {
    // Inflated float with a rippled crest and a deep blue underside.
    const wave = (u) => 0.84 + 0.16 * cos(u * 49);
    bell.add(
      new T.Mesh(
        reshaped((x, y, z) => [
          0.49 * x,
          y * (y > 0 ? 0.23 * wave(x) : 0.105) + 0.04 * x,
          z * 0.122 * (1 - 0.64 * Math.max(y, 0)),
        ]),
        mat,
      ),
    );
    rim.push(
      tube(
        (u) => {
          const x = cos(PI * u);
          return [0.49 * x, 0.23 * sin(PI * u) * wave(x) + 0.04 * x, 0];
        },
        0.012,
        90,
      ),
    );
    for (let i = 0; i < 17; i++) {
      const x = (i - 8) / 9;
      ribs.push(
        tube(
          (u) => [
            0.49 * x,
            0.04 * x + 0.23 * sin(u * PI) * wave(x) * Math.sqrt(1 - x * x),
            0.123 *
              cos(u * PI) *
              Math.sqrt(1 - x * x) *
              (1 - 0.64 * sin(u * PI)),
          ],
          0.004,
        ),
      );
    }
    arms.push(
      tube(
        (u) => [
          u * 0.77 - 0.37,
          -0.067 + 0.036 * cos(60 * u),
          0.014 * sin(49 * u),
        ],
        0.038,
        60,
      ),
    );
  } else {
    const radius = box ? 0.185 : 0.46;
    const edge = (a) => (box ? Math.sign(a) * Math.pow(Math.abs(a), 0.34) : a);
    const dome = (angle, u) => {
      const r = radius * Math.pow(sin((u * PI) / 2), box ? 0.46 : 1);
      return [
        r * edge(cos(angle)),
        (box ? 0.36 : 0.215) *
          Math.pow(Math.max(0, cos((u * PI) / 2)), box ? 1.8 : 1) +
          0.012 * cos(angle * 16) * u ** 5,
        r * edge(sin(angle)),
      ];
    };
    bell.add(
      new T.Mesh(
        reshaped((x, y, z) => {
          const [a, b, c] = dome(
            Math.atan2(z, x),
            (Math.acos(Math.abs(y)) * 2) / PI,
          );
          return [a, y < 0 ? -0.034 * Math.abs(y) : b, c];
        }),
        mat,
      ),
    );
    rim.push(tube((u) => dome(u * tau, 1), 0.009, 128));
    const count = id === CRYSTAL ? 48 : box ? 8 : 16;
    for (let n = 0; n < count; n++) {
      const a = (n * tau) / count + PI / 4;
      ribs.push(tube((u) => dome(a, 0.08 + 0.92 * u), 0.0035));
    }
    for (let n = 0; n < 4; n++) {
      const a = (n * PI) / 2 + PI / 4;
      if (moon)
        rim.push(
          tube((u) => {
            const b = a + 0.8 + u * 4.7;
            return [
              0.133 * cos(a) + 0.074 * cos(b),
              0.176,
              0.133 * sin(a) + 0.074 * sin(b),
            ];
          }, 0.021),
        );
      const [x, , z] = dome(a, box ? 1 : 0.17);
      arms.push(
        tube(
          (u) => [
            x + 0.027 * sin(u * 23 + a),
            -u * (box ? 0.18 : 0.39),
            z + 0.022 * cos(u * 23 + a),
          ],
          box ? 0.024 : 0.032,
        ),
      );
    }
  }
  lines(ribs, 0xe4fbff, 0.55);
  lines(rim, accent, 0.95);
  const stream = new T.Group();
  root.add(stream);
  lines(arms, sail ? 0x2a1777 : 0xffdfdf, 0.68, stream);
  const n = sail ? 26 : box ? 24 : 56;
  for (let i = 0; i < n; i++) {
    const a = box ? PI / 4 + ((i % 4) * PI) / 2 : (tau * i) / n;
    const x = sail ? 0.35 * cos(a) : (box ? 0.23 : 0.458) * cos(a);
    const z = (sail ? 0.05 : box ? 0.23 : 0.458) * sin(a);
    const len =
      (sail ? 6.7 : box ? 1.95 : moon ? 0.22 : 0.53) *
      (0.72 + 0.28 * sin(i * 37));
    threads.push(
      tube(
        (u) => [
          x +
            (box ? 0.012 * (Math.floor(i / 4) - 2.5) : 0) +
            (sail ? 0.09 : 0.034) * u * sin(12 * u + i),
          -len * u - (sail ? 0.06 : 0),
          z + (sail ? 0.1 : 0.043) * u * cos(11 * u + i),
        ],
        sail ? 0.012 : box ? 0.007 : 0.003,
        32,
      ),
    );
  }
  const strands = lines(
    threads,
    sail ? 0x703cff : box ? 0xffdda8 : 0xd4faff,
    0.78,
    stream,
  );
  const pos = strands.geometry.attributes.position,
    base = pos.array.slice();
  // Long tentacles bend in long waves.
  const wave = sail ? 1.3 : box ? 3.7 : 5;
  root.userData.animate = (t) => {
    const pulse = sail ? 0 : sin(t * 3.5 + id);
    bell.scale.set(1 + 0.066 * pulse, 1 - 0.14 * pulse, 1 + 0.066 * pulse);
    stream.scale.set(bell.scale.x, 1, bell.scale.z);
    for (let i = 0; i < base.length; i += 3) {
      const depth = -base[i + 1];
      pos.array[i] =
        base[i] + depth * 0.115 * sin(t * 1.8 - depth * wave + base[i + 2] * 2);
      pos.array[i + 2] =
        base[i + 2] + depth * 0.075 * cos(t * 1.1 - depth * 0.8 * wave + base[i] * 3);
    }
    pos.needsUpdate = true;
  };
  return root;
}

// Lighter jellies for a bloom. All of a species share their shapes and
// materials, and the graphics card bends their tentacles.
const sway = { value: 0 };
export const moveStreams = (t) => (sway.value = t);
const bloomParts = new Map();
function buildBloomParts(id) {
  const moon = id === MOON,
    radius = 0.46;
  const dome = (a, u) => {
    const r = radius * sin((u * PI) / 2);
    return [r * cos(a), (moon ? 0.2 : 0.24) * cos((u * PI) / 2) + 0.01 * cos(a * 16) * u ** 5, r * sin(a)];
  };
  const geo = new T.SphereGeometry(1, 32, 16),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const [a, b, c] = dome(Math.atan2(p.getZ(i), p.getX(i)), (Math.acos(Math.min(1, Math.abs(y))) * 2) / PI);
    p.setXYZ(i, a, y < 0 ? -0.03 * Math.abs(y) : b, c);
  }
  geo.computeVertexNormals();
  const marks = [],
    streams = [];
  // Four horseshoe-shaped gonads, or the crystal jelly's many canals.
  if (moon)
    for (let n = 0; n < 4; n++) {
      const a = (n * PI) / 2 + PI / 4;
      marks.push(tube((u) => {
        const b = a + 0.8 + u * 4.7;
        return [0.133 * cos(a) + 0.074 * cos(b), 0.155, 0.133 * sin(a) + 0.074 * sin(b)];
      }, 0.02, 14));
      streams.push(tube((u) => [
        0.07 * cos(a) + 0.03 * sin(u * 23 + a), -0.42 * u, 0.07 * sin(a) + 0.025 * cos(u * 23 + a),
      ], 0.024, 16));
    }
  else
    for (let n = 0; n < 24; n++)
      marks.push(tube((u) => dome((n * tau) / 24, 0.1 + 0.9 * u), 0.0045, 8));
  const count = moon ? 40 : 30;
  for (let n = 0; n < count; n++) {
    const a = (n * tau) / count,
      length = (moon ? 0.24 : 0.75) * (0.72 + 0.28 * sin(n * 37));
    streams.push(tube((u) => [radius * cos(a) + 0.03 * u * sin(9 * u + n), -length * u,
      radius * sin(a) + 0.03 * u * cos(8 * u + n)], moon ? 0.004 : 0.005, 7));
  }
  const tint = moon ? 0xd3bdf4 : 0x8fe6f5;
  const film = (color, opacity) => new T.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false });
  const stream = film(moon ? 0xffe3ea : 0xd4faff, 0.6);
  stream.onBeforeCompile = (shader) => {
    shader.uniforms.sway = sway;
    shader.vertexShader = "uniform float sway;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float along = -position.y, own = modelMatrix[3].x * 2. + modelMatrix[3].z;
      transformed.x += along * .16 * sin(sway * 1.6 - along * 6. + own);
      transformed.z += along * .12 * cos(sway * 1.1 - along * 5. + own);`,
    );
  };
  return {
    bell: geo,
    marks: mergeGeometries(marks),
    streams: mergeGeometries(streams),
    rim: tube((u) => dome(u * tau, 1), 0.011, 48),
    mats: {
      bell: new T.MeshStandardMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.22,
        transparent: true, opacity: 0.42, roughness: 0.2, depthWrite: false, side: T.DoubleSide }),
      marks: film(moon ? 0xff9fcb : 0xe4fbff, moon ? 0.9 : 0.5),
      stream,
      rim: () => film(moon ? 0xf6dcf4 : 0x9ff5d0, 0.6),
    },
  };
}
const quiet = new T.Color(0x9ff5d0),
  lit = new T.Color(0x2bff7a);
export function makeBloomJelly(id) {
  if (!bloomParts.has(id)) bloomParts.set(id, buildBloomParts(id));
  const { bell, marks, streams, rim, mats } = bloomParts.get(id);
  const root = new T.Group(),
    cap = new T.Group(),
    edge = new T.Mesh(rim, mats.rim());
  cap.add(new T.Mesh(bell, mats.bell), new T.Mesh(marks, mats.marks), edge);
  const stream = new T.Mesh(streams, mats.stream);
  root.add(cap, stream);
  root.userData = {
    soft: true,
    // The materials are shared, so nothing may tint or fade them.
    mat: { opacity: 1, color: new T.Color() },
    phase: { value: 0 },
    speed: { value: 1 },
    animate(t, f) {
      const squeeze = f ? f.squeeze : 0.5 + 0.5 * sin(t * 3);
      cap.scale.set(1 - 0.2 * squeeze, 1 + 0.3 * squeeze, 1 - 0.2 * squeeze);
      stream.scale.set(1 - 0.2 * squeeze, 1, 1 - 0.2 * squeeze);
      if (id === CRYSTAL) {
        const glow = f?.glow ?? 0;
        edge.material.color.lerpColors(quiet, lit, glow);
        edge.material.opacity = 0.6 + 0.4 * glow;
      }
    },
  };
  return root;
}

// Plankton and the young fish of a bloom.
export function makeBloomLife(plankton, fry) {
  const group = new T.Group();
  const dots = new T.BufferGeometry();
  const at = new T.Float32BufferAttribute(new Float32Array(plankton * 3), 3);
  dots.setAttribute("position", at);
  const speck = new T.PointsMaterial({
    color: 0xffe2c2, size: 0.02, transparent: true, opacity: 0.8, depthWrite: false });
  // Round specks that stay small beside the camera.
  speck.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      "#include <logdepthbuf_vertex>",
      "gl_PointSize = min(gl_PointSize, 7.);\n#include <logdepthbuf_vertex>",
    );
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <clipping_planes_fragment>",
      "#include <clipping_planes_fragment>\nif (length(gl_PointCoord - .5) > .5) discard;",
    );
  };
  const specks = new T.Points(dots, speck);
  // A slim silver body with a forked tail, facing -x.
  const paint = (g, shade) => {
    const p = g.attributes.position, c = new T.Color(), colors = [];
    for (let i = 0; i < p.count; i++) colors.push(...c.setHex(shade(p.getY(i))).toArray());
    return g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  };
  const part = (x, y, z, w, h, d, shade) => paint(
    new T.SphereGeometry(1, 12, 10).scale(w, h, d).translate(x, y, z).toNonIndexed(), shade);
  const body = part(0, 0, 0, 0.5, 0.15, 0.075,
    (y) => (y > 0.06 ? 0x4c7480 : y > 0.02 ? 0xe8c95a : 0xf2fafc));
  const eyes = [-1, 1].map((s) => part(-0.35, 0.03, s * 0.043, 0.04, 0.04, 0.02, () => 0x0c1114));
  const tail = new T.BufferGeometry();
  tail.setAttribute("position", new T.Float32BufferAttribute(
    [0.4, 0, 0, 0.8, 0.2, 0, 0.6, 0, 0, 0.4, 0, 0, 0.6, 0, 0, 0.8, -0.2, 0], 3));
  tail.setAttribute("normal", new T.Float32BufferAttribute(Array(6).fill([0, 0, 1]).flat(), 3));
  tail.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(12), 2));
  const shape = mergeGeometries([body, ...eyes, paint(tail, () => 0xe8c95a)]);
  const fish = new T.InstancedMesh(shape, new T.MeshStandardMaterial({
    vertexColors: true, roughness: 0.4, side: T.DoubleSide }), fry);
  specks.frustumCulled = fish.frustumCulled = false;
  group.add(specks, fish);
  const pose = new T.Object3D();
  group.userData.update = (bloom, t) => {
    bloom.plankton.forEach((p, n) => at.setXYZ(n, p.x, p.y, p.z));
    at.needsUpdate = true;
    bloom.fry.forEach((f, n) => {
      pose.position.copy(f.position);
      pose.rotation.set(0, f.heading + 0.25 * sin(t * 13 + n), 0);
      pose.scale.setScalar(f.host ? 0.13 + 0.03 * sin(n * 9) : 0);
      pose.updateMatrix();
      fish.setMatrixAt(n, pose.matrix);
    });
    fish.instanceMatrix.needsUpdate = true;
  };
  return group;
}
