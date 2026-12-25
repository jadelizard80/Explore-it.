import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// The bill points along -X. Length from bill to tail is one model unit.
const { sin, cos, PI } = Math;
const { smoothstep } = T.MathUtils;
function buildSailfish() {
  const parts = [];
  const navy = new T.Color(0x09244a),
    blue = new T.Color(0x1466a2),
    silver = new T.Color(0xd2e5e9),
    flash = new T.Color(0x55dcff);
  function surface(m, n, point) {
    const positions = [],
      colors = [],
      indices = [];
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const [x, y, z, color] = point(i / m, j / n);
        positions.push(x, y, z);
        colors.push(color.r, color.g, color.b);
        if (i && j) {
          const k = i * (n + 1) + j;
          indices.push(k - n - 2, k - 1, k, k - n - 2, k, k - n - 1);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    parts.push(g);
  }
  function oval(x, y, z, w, h, d, hex) {
    const g = new T.SphereGeometry(1, 18, 12).scale(w, h, d).translate(x, y, z);
    g.deleteAttribute("uv");
    const colors = [],
      color = new T.Color(hex);
    for (let j = 0; j < g.attributes.position.count; j++)
      colors.push(...color.toArray());
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    parts.push(g);
  }
  // A deep shoulder tapers into the narrow tail wrist.
  const height = (u) =>
    0.008 + 0.062 * Math.pow(sin(PI * u), 0.78) * (1.45 - 1.2 * u);
  surface(160, 48, (u, v) => {
    const x = -0.292 + 0.676 * u,
      a = 2 * PI * v,
      h = height(u),
      up = cos(a);
    const y = h * up - 0.009 * cos(u * PI);
    const c = silver
      .clone()
      .lerp(blue, smoothstep(up, -0.27, 0.45))
      .lerp(navy, smoothstep(up, 0.36, 0.88));
    const bars = Math.pow(0.5 + 0.5 * cos(2 * PI * (u * 17 + up * 0.09)), 4);
    if (u > 0.2 && u < 0.9)
      c.lerp(
        flash,
        bars *
          0.68 *
          smoothstep(up, -0.24, 0.18) *
          (1 - smoothstep(up, 0.56, 0.96)),
      );
    return [x, y, 0.64 * h * sin(a), c];
  });
  // Long upper bill, shorter lower jaw and dark mouth line.
  surface(20, 14, (u, v) => {
    const r = 0.00065 + 0.009 * u * u;
    return [
      -0.51 + 0.247 * u,
      -0.005 - 0.006 * u + r * cos(2 * PI * v),
      r * sin(2 * PI * v),
      navy,
    ];
  });
  oval(-0.266, -0.021, 0, 0.069, 0.007, 0.012, 0xb2c8cf);
  oval(-0.269, -0.016, 0, 0.052, 0.002, 0.014, 0x061833);
  oval(0.374, 0.008, 0, 0.052, 0.01, 0.007, 0x104276);
  for (const side of [-1, 1]) {
    oval(-0.204, 0.003, side * 0.027, 0.014, 0.014, 0.005, 0x092040);
    oval(-0.204, 0.003, side * 0.031, 0.01, 0.01, 0.003, 0xf6cf72);
    oval(-0.205, 0.003, side * 0.033, 0.007, 0.007, 0.002, 0x020919);
    oval(-0.207, 0.006, side * 0.035, 0.002, 0.002, 0.001, 0xffffff);
    // Swept-back pectorals and paired slender pelvic fins.
    surface(22, 4, (u, v) => [
      -0.117 + 0.175 * u + 0.043 * v * (1 - u),
      -0.023 - 0.029 * u,
      side * (0.028 + 0.114 * u),
      blue.clone().lerp(navy, v),
    ]);
    surface(18, 2, (u, v) => [
      -0.103 + 0.206 * u,
      -0.061 - 0.049 * u - 0.013 * v * (1 - u),
      side * (0.009 + 0.021 * u),
      navy,
    ]);
    // Two sickle-shaped lobes with a deep fork.
    surface(40, 8, (u, v) => {
      const w = 0.069 * (1 - u) ** 0.66;
      return [
        0.354 + 0.138 * u ** 1.58 + v * w,
        0.008 + side * (0.158 * u + 0.006 * (1 - u)),
        0.002 * sin(PI * v),
        navy.clone().lerp(blue, 0.8 * v),
      ];
    });
  }
  // Ribbed blue sail with a scalloped edge and staggered rows of dark spots.
  surface(196, 70, (u, v) => {
    const root = -0.17 + 0.465 * u;
    const base = height((root + 0.292) / 0.676) * 0.81 - 0.004;
    const rib = 0.5 + 0.5 * cos(2 * PI * 28 * u);
    const top = 0.21 + 0.039 * sin(PI * u) - 0.113 * u ** 3 + 0.006 * rib;
    const c = navy
      .clone()
      .lerp(blue, 0.26 + 0.66 * v)
      .lerp(flash, 0.32 * rib ** 6);
    const row = Math.floor(v * 6);
    const dot = Math.hypot(
      ((u * 18 + row * 0.5) % 1) - 0.5,
      ((v * 6) % 1) - 0.5,
    );
    if (dot < 0.184) c.multiplyScalar(0.14);
    if (v > 0.975) c.lerp(flash, 0.62);
    return [
      root + (0.049 + 0.058 * u) * v,
      base + (top - base) * v,
      0.004 * sin(56 * PI * u) * v,
      c,
    ];
  });
  // Anal and second dorsal fins.
  for (const side of [-1, 1])
    surface(24, 3, (u, v) => [
      0.25 + 0.096 * u + 0.027 * v,
      0.006 + side * (0.018 + 0.048 * (1 - u) * v),
      0,
      blue.clone().lerp(navy, v),
    ]);
  const geometry = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return geometry;
}

let geometry;
export function makeSailfish(id) {
  geometry ??= buildSailfish();
  const mat = new T.MeshPhysicalMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    metalness: 0.22,
    roughness: 0.36,
    clearcoat: 0.25,
  });
  const phase = { value: id * 1.3 },
    speed = { value: 2 };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.beat = phase;
    shader.vertexShader =
      "uniform float beat;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec3 transformed=position;
      float bend=smoothstep(-.12,.49,position.x);
      transformed.z+=.093*bend*bend*sin(beat-position.x*7.);
      transformed.z+=.012*smoothstep(.07,.22,position.y)*sin(beat*.6-position.x*13.);
    `,
      );
  };
  const group = new T.Group();
  group.add(new T.Mesh(geometry, mat));
  group.userData = { mat, phase, speed, soft: true };
  return group;
}
