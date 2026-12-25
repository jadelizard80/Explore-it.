import { shellTexture } from "./shellTexture.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BLUE_CRAB, EMERALD_CRAB } from "../data/catalog.js";

const V = T.Vector3;
const { sin, cos, PI } = Math;
const cache = new Map();

// Build in the resting pose. Each rigid shell segment is weighted to one
// bone so the hard plates pivot at the joints without bending like rubber.
function build(id) {
  const blue = id === BLUE_CRAB,
    green = id === EMERALD_CRAB;
  const back = blue ? 0x675c30 : green ? 0x395931 : 0xa33b20;
  const trim = blue ? 0x408098 : green ? 0x708340 : 0xed8852;
  const underside = blue ? 0xffecd0 : green ? 0xb6b677 : 0xffb678;
  const palm = blue ? 0x129dd3 : green ? 0x437c58 : 0xc94222;
  const tip = blue ? 0xed3814 : green ? 0xd6df92 : 0x4c221e;
  const parts = [],
    pivots = [new V()],
    legs = [],
    claws = [];
  let bone = 0;
  function joint(p) {
    bone = pivots.length;
    pivots.push(p);
    return bone;
  }
  function add(g, color) {
    const p = g.attributes.position,
      colors = [],
      indices = [],
      weights = [];
    const c = new T.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      if (typeof color === "function") color(c, x, y, z);
      else c.setHex(color);
      c.multiplyScalar(0.91 + 0.13 * sin(x * 190 + y * 114) * cos(z * 174));
      colors.push(c.r, c.g, c.b);
      indices.push(bone, 0, 0, 0);
      weights.push(1, 0, 0, 0);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(indices, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(weights, 4));
    parts.push(g);
  }
  function oval(p, x, y, z, color, angle = 0, n = 12) {
    add(
      new T.SphereGeometry(1, n, Math.ceil(n * 0.66))
        .scale(x, y, z)
        .rotateY(angle)
        .translate(...p),
      color,
    );
  }
  function taper(a, b, r, t, color) {
    const delta = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    const g = new T.CylinderGeometry(t, r, delta.length() * 1.055, 10);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), delta.normalize()),
    );
    add(g.translate(...mid), color);
  }
  const half = blue ? 0.34 : 0.285,
    depth = blue ? 0.19 : 0.225;
  const shell = new T.SphereGeometry(1, 64, 40);
  const p = shell.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = p.getY(i);
    const lobes = cos(z * 13) * sin(x * 9 + z * z * 4);
    p.setXYZ(
      i,
      x * depth,
      y * (y < 0 ? 0.069 : blue ? 0.092 : 0.128) * (1 + 0.09 * lobes),
      z * half * (1 - 0.16 * x),
    );
  }
  shell.computeVertexNormals();
  const accent = new T.Color(trim),
    belly = new T.Color(underside);
  add(shell, (c, x, y, z) => {
    c.setHex(back).lerp(
      accent,
      0.27 + 0.21 * sin(43 * x + cos(52 * z)) * cos(39 * z),
    );
    c.lerp(belly, 1 - T.MathUtils.smoothstep(y, -0.024, 0.008));
    if (y > 0.02 && sin(107 * x) * cos(z * 142) > 0.87) c.lerp(belly, 0.36);
  });
  for (const s of [-1, 1]) {
    const v = (x, y, z) => new V(x, y, z * s);
    if (blue)
      taper(v(-0.02, 0, 0.265), v(-0.055, 0.015, 0.49), 0.057, 0.001, trim);
    for (let i = 0; i < 8; i++) {
      const a = 0.28 + i * 0.168;
      const x = -depth * cos(a),
        z = half * sin(a) * (1 + 0.16 * cos(a));
      taper(
        v(x * 0.88, 0.003, z * 0.92),
        v(x - 0.026, 0.013, z + 0.02),
        0.023,
        0.002,
        back,
      );
      if (green)
        oval(
          v(x * 0.75, 0.078 + 0.007 * sin(i * 4), z * 0.65),
          0.036,
          0.018,
          0.033,
          back,
        );
    }
    const eye = v(-depth - 0.01, 0.067, 0.094);
    taper(v(-depth + 0.042, 0.01, 0.085), eye, 0.021, 0.014, back);
    oval(eye, 0.019, 0.021, 0.019, 0x121710);
    oval(
      eye.clone().add(v(-0.014, 0.012, 0.002)),
      0.005,
      0.005,
      0.005,
      0xfff8d9,
    );
    oval(v(-depth + 0.009, -0.019, 0.027), 0.026, 0.027, 0.027, trim);
    for (let j = 0; j < 4; j++) {
      taper(
        v(-depth + 0.024, -0.035, 0.021 + 0.015 * j),
        v(-depth - 0.031, -0.055 + 0.01 * j, 0.011 + 0.009 * j),
        0.009,
        0.002,
        underside,
      );
    }
    for (let i = 0; i < 2; i++)
      taper(
        v(-depth, 0.021, 0.024 + i * 0.017),
        v(-depth - 0.08, 0.05 + i * 0.03, 0.06),
        0.004,
        0.001,
        trim,
      );

    const base = v(-0.079, -0.016, 0.166);
    const arm = joint(base);
    const elbow = v(-0.215, 0.018, blue ? 0.46 : 0.37);
    const wrist = v(-0.343, 0.035, blue ? 0.39 : 0.31);
    taper(base, elbow, 0.042, 0.052, trim);
    oval(elbow, 0.055, 0.045, 0.047, palm);
    taper(elbow, wrist, 0.05, 0.042, palm);
    const center = v(-0.389, 0.036, blue ? 0.307 : 0.23);
    oval(
      center,
      0.137,
      green ? 0.079 : 0.067,
      green ? 0.08 : 0.065,
      (c, x, y) =>
        c.setHex(palm).lerp(belly, 1 - T.MathUtils.smoothstep(y, -0.01, 0.035)),
      -s * 0.84,
      24,
    );
    const jaw = v(-0.443, 0.04, blue ? 0.245 : 0.166);
    for (const upper of [false, true]) {
      if (upper) claws.push({ arm, jaw: joint(jaw), s });
      const sign = upper ? 1 : -1;
      let prev = jaw;
      for (let j = 1; j <= 8; j++) {
        const t = j / 8;
        const end = jaw
          .clone()
          .add(
            v(-0.125 * t, sign * (0.015 + 0.036 * sin(t * 2.7)), -0.128 * t),
          );
        taper(
          prev,
          end,
          0.033 - 0.003 * (j - 1),
          0.033 - 0.003 * j,
          j > 4 ? tip : upper ? palm : underside,
        );
        if (j > 1 && j < 7)
          taper(
            end,
            end.clone().add(v(0, -sign * 0.029, 0)),
            0.008,
            0.001,
            underside,
          );
        prev = end;
      }
    }
    for (let k = 0; k < 4; k++) {
      bone = 0;
      const paddle = blue && k === 3;
      const x = -0.086 + k * 0.072,
        rake = (k - 1.15) * 0.099;
      const root = v(x, -0.034, 0.155),
        hip = v(x + rake * 0.36, -0.045, 0.278);
      const knee = v(x + rake, 0.067, 0.416);
      const ankle = v(x + rake * 1.55, paddle ? -0.057 : -0.123, 0.522);
      const foot = v(x + rake * 1.78, paddle ? -0.07 : -0.17, 0.577);
      taper(root, hip, 0.029, 0.023, back);
      const upper = joint(hip);
      taper(hip, knee, 0.027, 0.018, trim);
      oval(
        hip.clone().lerp(knee, 0.84),
        0.021,
        0.019,
        0.022,
        blue ? 0x9b6943 : trim,
      );
      oval(hip, 0.026, 0.024, 0.025, underside);
      const lower = joint(knee);
      oval(knee, 0.023, 0.022, 0.023, back);
      const shin = knee.clone().lerp(ankle, 0.76);
      taper(knee, shin, 0.021, 0.014, green ? 0x74643d : trim);
      taper(shin, ankle, 0.014, 0.011, green ? 0x9a814d : underside);
      if (green)
        for (let h = 0; h < 36; h++) {
          const a = knee.clone().lerp(ankle, h / 36);
          taper(
            a,
            a.clone().add(v(0.028 * cos(h * 2.4), 0.015 * sin(h * 2.4), 0.026)),
            0.0026,
            0.0001,
            0xa79865,
          );
        }
      const toe = joint(ankle);
      if (paddle) oval(foot, 0.104, 0.013, 0.05, palm, -s * 0.5);
      else taper(ankle, foot, 0.014, 0.002, blue ? 0x986344 : 0x533a20);
      legs.push({ upper, lower, toe, hip, knee, ankle, s, k, paddle });
    }
    bone = 0;
  }
  return { geometry: mergeGeometries(parts), pivots, legs, claws };
}

export function makeCrab(kind, id = 0) {
  if (!cache.has(kind)) cache.set(kind, build(kind));
  const { geometry, pivots, legs, claws } = cache.get(kind);
  const mat = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.42,
    clearcoat: 0.27,
    transparent: true,
  });
  // Sample color in the unposed mesh so markings follow the moving plates.
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 shellPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n shellPos=position;",
      );
    shader.fragmentShader =
      "varying vec3 shellPos;\n" +
      shellTexture +
      "\n" +
      shader.fragmentShader
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
      float grain = mottling(shellPos*328.);
      float spots = mottling(shellPos*83.+grain*.45);
      float blotch = mottling(shellPos*22.+spots*.6);
      diffuseColor.rgb *= (.47+.92*blotch)*(.64+.67*grain);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.82,.68,.4),.49*smoothstep(.69,.87,spots));
      diffuseColor.rgb *= 1.-.48*smoothstep(.66,.87,grain);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
      normal = normalize(normal+vec3(dFdx(grain),dFdy(grain),0.)*.34);`,
        );
  };
  const mesh = new T.SkinnedMesh(geometry, mat);
  const bones = pivots.map((p) => {
    const bone = new T.Bone();
    bone.position.copy(p);
    mesh.add(bone);
    return bone;
  });
  mesh.bind(new T.Skeleton(bones));
  const group = new T.Group();
  group.add(mesh);
  const phase = { value: id * 1.7 },
    speed = { value: 0 };
  const axis = new V(),
    bend = new V(),
    target = new V(),
    mid = new V(),
    rest = new V(),
    aim = new V(),
    jawTurn = new T.Quaternion(),
    up = new V(0, 0, 1);
  function align(index, from, to, a, b) {
    bones[index].position.copy(a);
    bones[index].quaternion.setFromUnitVectors(
      rest.subVectors(to, from).normalize(),
      aim.subVectors(b, a).normalize(),
    );
  }
  // "display" raises and spreads the open claws. See crabReaction.js.
  function walk(stride, direction, time, display) {
    for (const { upper, lower, toe, hip, knee, ankle, s, k, paddle } of legs) {
      const t = phase.value + k * 2.63 + s * PI * 0.5;
      // The foot moves back during stance and lifts on the return stroke.
      target.copy(ankle);
      target.z += direction * stride * 0.064 * sin(t);
      target.y += stride * 0.063 * Math.max(0, cos(t));
      if (paddle) target.x += stride * 0.041 * cos(t);
      // Two-link inverse kinematics keeps both leg plates rigid.
      axis.subVectors(target, hip);
      const a = knee.distanceTo(hip),
        b = knee.distanceTo(ankle);
      const d = Math.min(axis.length(), a + b - 0.0001);
      axis.normalize();
      target.copy(hip).addScaledVector(axis, d);
      const along = (a * a - b * b + d * d) / (2 * d);
      bend.subVectors(knee, hip);
      bend.addScaledVector(axis, -bend.dot(axis)).normalize();
      mid
        .copy(hip)
        .addScaledVector(axis, along)
        .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
      align(upper, hip, knee, hip, mid);
      align(lower, knee, ankle, mid, target);
      bones[toe].position.copy(target);
    }
    const u = display?.raise ?? 0;
    const raise = u * u * (3 - 2 * u),
      // The claws swing forward and shut during a pinch.
      pinch = sin(PI * (display?.lunge ?? 0));
    for (const { arm, jaw, s } of claws) {
      const reach =
        0.065 * sin(time * 1.65 + s + id) +
        0.06 * stride * sin(phase.value + s);
      const wave = 0.09 * sin(time * 3.4 + s);
      bones[arm].rotation.set(
        s * raise * 0.62 * (1 - pinch),
        s * raise * (0.55 + wave - 0.65 * pinch),
        reach - raise * (0.95 + wave - 0.75 * pinch),
      );
      bones[jaw].position
        .copy(pivots[jaw])
        .sub(pivots[arm])
        .applyQuaternion(bones[arm].quaternion)
        .add(pivots[arm]);
      jawTurn.setFromAxisAngle(
        up,
        0.13 * sin(time * 2.7 + s + id) * (1 - raise) - 0.42 * raise * (1 - 1.25 * pinch),
      );
      bones[jaw].quaternion.copy(bones[arm].quaternion).multiply(jawTurn);
    }
  }
  group.userData = { mat, phase, speed, walk, soft: true };
  return group;
}
