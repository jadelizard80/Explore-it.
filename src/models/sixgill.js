import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { SIXGILL } from "../animals/sharkDepth.js";

// Normalized longitudinal sections: x, half height, half width, centre height.
// The head is broad and blunt, tapering to a narrow caudal peduncle.
const profile = [
  [-0.5, 0, 0, 0],
  [-0.497, 0.012, 0.022, 0],
  [-0.485, 0.024, 0.043, 0.002],
  [-0.46, 0.033, 0.056, 0.002],
  [-0.405, 0.049, 0.067, 0.002],
  [-0.33, 0.063, 0.072, 0],
  [-0.23, 0.074, 0.074, -0.002],
  [-0.11, 0.076, 0.073, -0.004],
  [0.03, 0.063, 0.055, -0.002],
  [0.16, 0.044, 0.036, 0],
  [0.24, 0.029, 0.023, 0],
  [0.295, 0.021, 0.014, 0.002],
  [0.335, 0.016, 0.009, 0.011],
  [0.365, 0, 0, 0.028],
];
export function sixgillModel() {
  const pieces = [];
  const back = new T.Color(0x52616a),
    belly = new T.Color(0xd5d0bc);
  function add(g, paint) {
    const p = g.attributes.position,
      colors = [];
    for (let i = 0; i < p.count; i++) {
      const c =
        typeof paint === "function"
          ? paint(p.getX(i), p.getY(i), p.getZ(i))
          : new T.Color(paint);
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.deleteAttribute("uv");
    pieces.push(g);
  }
  function section(x) {
    const j = profile.findIndex((r) => r[0] >= x);
    const a = profile[j - 1],
      b = profile[j];
    return b.map((v, k) =>
      T.MathUtils.lerp(a[k], v, (x - a[0]) / (b[0] - a[0])),
    );
  }
  const pts = [],
    tri = [],
    n = 48;
  for (const [x, h, w, y] of profile) {
    for (let i = 0; i < n; i++) {
      const a = (2 * Math.PI * i) / n,
        k = pts.length / 3;
      pts.push(x, y + h * Math.cos(a), w * Math.sin(a));
      if (k >= n) {
        const j = i === n - 1 ? k - n + 1 : k + 1;
        tri.push(k - n, j - n, k, k, j - n, j);
      }
    }
  }
  const body = new T.BufferGeometry();
  body.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  body.setIndex(tri);
  body.computeVertexNormals();
  add(body, (x, y, z) =>
    back
      .clone()
      .lerp(
        belly,
        1 -
          T.MathUtils.smoothstep(
            y + 0.012 + 0.003 * Math.sin(x * 31),
            -0.019,
            0.006,
          ),
      )
      .multiplyScalar(0.95 + 0.05 * Math.cos(370 * x + 137 * z)),
  );
  function line(points, r, c) {
    add(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
        12,
        r,
        6,
        false,
      ),
      c,
    );
  }
  function fin(points, color) {
    const shape = new T.BufferGeometry();
    shape.setAttribute(
      "position",
      new T.Float32BufferAttribute(points.flat(), 3),
    );
    const indices = [];
    for (let i = 2; i < points.length; i++) indices.push(0, i - 1, i);
    shape.setIndex(indices);
    shape.computeVertexNormals();
    add(shape, color);
  }
  // A single dorsal fin well back, and a long upper tail lobe.
  fin(
    [
      [0.19, 0.034, 0],
      [0.136, 0.039, 0],
      [0.204, 0.099, 0],
      [0.212, 0.096, 0],
      [0.22, 0.056, 0],
      [0.244, 0.025, 0],
      [0.19, 0.018, 0],
    ],
    0x485760,
  );
  fin(
    [
      [0.337, 0.011, 0],
      [0.295, 0.02, 0],
      [0.39, 0.091, 0],
      [0.492, 0.129, 0],
      [0.5, 0.126, 0],
      [0.457, 0.082, 0],
      [0.45, 0.085, 0],
      [0.398, 0.031, 0],
      [0.36, 0.005, 0],
      [0.388, -0.055, 0],
      [0.356, -0.04, 0],
      [0.289, -0.016, 0],
    ],
    0x465761,
  );
  fin(
    [
      [0.19, -0.02, 0],
      [0.215, -0.054, 0],
      [0.226, -0.056, 0],
      [0.223, -0.019, 0],
    ],
    0x9da39f,
  );
  for (const side of [-1, 1]) {
    fin(
      [
        [-0.235, -0.026, side * 0.041],
        [-0.293, -0.017, side * 0.048],
        [-0.21, -0.064, side * 0.16],
        [-0.188, -0.066, side * 0.17],
        [-0.172, -0.051, side * 0.113],
        [-0.147, -0.032, side * 0.043],
      ],
      0x65747a,
    );
    fin(
      [
        [0.051, -0.038, side * 0.024],
        [0.142, -0.062, side * 0.076],
        [0.131, -0.03, side * 0.016],
      ],
      0x929995,
    );
    for (let i = 0; i < 6; i++) {
      const points = [];
      for (let j = 0; j <= 6; j++) {
        const t = j / 6,
          x = -0.386 + i * 0.015 + t * 0.008 - 0.005 * Math.sin(Math.PI * t);
        const [, h, w, cy] = section(x),
          v = (0.46 - 1.04 * t) * (1 - 0.045 * i);
        points.push([x, cy + v * h, side * w * Math.sqrt(1 - v * v)]);
      }
      line(points, 0.00185, 0x18242a);
    }
    line(
      [
        [-0.486, -0.016, side * 0.032],
        [-0.47, -0.022, side * 0.041],
        [-0.445, -0.024, side * 0.049],
        [-0.426, -0.019, side * 0.057],
      ],
      0.0017,
      0x271e22,
    );
    for (const [r, z, c] of [
      [0.009, 0.057, 0x18252a],
      [0.0068, 0.061, 0x8bd6bf],
      [0.0044, 0.064, 0x08171c],
    ]) {
      add(
        new T.SphereGeometry(r, 16, 10).translate(-0.447, 0.009, z * side),
        c,
      );
    }
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.54,
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
  });
  const phase = { value: 0 };
  mat.onBeforeCompile = (s) => {
    s.uniforms.stroke = phase;
    s.vertexShader =
      "uniform float stroke;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      vec3 transformed=position;
      float flex=smoothstep(-.33,.55,position.x);
      transformed.z+=(.005+.092*flex*flex)*sin(stroke-position.x*6.);
    `,
      );
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      outgoingLight+=diffuseColor.rgb*vec3(.085,.17,.24);
      #include <opaque_fragment>
    `,
    );
  };
  const mesh = new T.Mesh(mergeGeometries(pieces), mat);
  mesh.name = SIXGILL;
  mesh.userData = { mat, phase };
  mesh.visible = false;
  return mesh;
}
