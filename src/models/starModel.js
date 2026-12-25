import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { FIRST_STAR } from "../animals/stars.js";

export function makeStar(id) {
  const brittle = id !== FIRST_STAR,
    black = id === FIRST_STAR + 2;
  const base = black ? 0x242039 : brittle ? 0x903f87 : 0xeb4514;
  const light = black ? 0x655674 : brittle ? 0xffdcaa : 0xffb436;
  const tip = black ? 0xab8761 : brittle ? 0xffb488 : 0xffedb2;
  const pieces = [];
  // Build in arm-local coordinates. A shared attribute lets the skin,
  // plates and spines bend together without separate animated joints.
  function part(angle, x, y, z, w, h, d, color, detail = 6) {
    const g = new T.SphereGeometry(1, detail, Math.max(4, detail / 2));
    g.scale(w, h, d).translate(x, y, z).rotateY(angle);
    const n = g.attributes.position.count,
      c = new T.Color(color);
    const colors = [],
      arms = [];
    for (let k = 0; k < n; k++) {
      colors.push(c.r, c.g, c.b);
      arms.push(Math.cos(angle), -Math.sin(angle));
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setAttribute("arm", new T.Float32BufferAttribute(arms, 2));
    pieces.push(g);
  }
  const radius = brittle ? 0.065 : 0.132;
  const height = brittle ? 0.048 : 0.092;
  part(0, 0, height * 0.46, 0, radius, height * 0.54, radius, base, 32);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * (0.5 + i * 0.4);
    const count = brittle ? 37 : 25;
    for (let j = 0; j < count; j++) {
      const u = j / count;
      const x =
        (brittle ? 0.048 : 0.056) + u * (0.44 + 0.014 * Math.cos(i * 4));
      const z = (brittle ? 0.033 : 0.014) * u * Math.sin(8 * u + i * 2);
      const w = brittle ? 0.021 * (1 - 0.78 * u) : 0.093 * Math.pow(1 - u, 0.6);
      const h = w * (brittle ? 0.86 : 0.46);
      part(
        a,
        x,
        h,
        z,
        brittle ? 0.0095 : 0.027 - u * 0.014,
        h,
        w,
        brittle && j % 6 < 2 ? light : base,
        12,
      );
      for (const side of [-1, 1]) {
        if (brittle)
          part(
            a,
            x,
            h,
            z + side * w * 1.35,
            0.0026,
            0.0026,
            w * 0.85,
            j % 3 ? light : tip,
          );
        else if (j % 2 === 0)
          part(
            a,
            x,
            h * 1.83,
            z + side * w * 0.52,
            w * 0.086,
            w * 0.093,
            w * 0.09,
            light,
          );
      }
      if (!brittle || j % 3 === 0)
        part(
          a,
          x,
          h * 2,
          z,
          w * 0.115,
          w * 0.096,
          w * 0.12,
          j % 3 ? light : tip,
        );
    }
    for (let j = 1; j <= 6; j++) {
      const u = j / 7,
        size = brittle ? 0.004 : 0.008;
      part(
        a,
        radius * u,
        height * (0.46 + 0.54 * Math.sqrt(1 - u * u)),
        0,
        size,
        size * 0.6,
        size,
        j % 2 ? light : tip,
      );
    }
  }
  const geometry = mergeGeometries(pieces);
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.8,
  });
  const phase = { value: 0 };
  if (brittle)
    mat.onBeforeCompile = (s) => {
      s.uniforms.stroke = phase;
      s.vertexShader =
        "uniform float stroke; attribute vec2 arm;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `
      vec3 transformed=position;
      float reach=smoothstep(.063,.48,dot(position.xz,arm));
      float wave=stroke-4.*reach+arm.x*3.+arm.y*2.;
      transformed.xz+=vec2(-arm.y,arm.x)*(.082*reach*sin(wave));
      transformed.y+=.012*reach*max(0.,cos(wave));
    `,
        );
    };
  const mesh = new T.Mesh(geometry, mat);
  mesh.userData = { mat, phase, speed: { value: 0 } };
  return mesh;
}
