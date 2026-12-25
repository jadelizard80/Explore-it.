import { shellTexture } from "./shellTexture.js";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { AMERICAN_LOBSTER, PRAWN, SHRIMP } from "../data/catalog.js";
import { common, water } from "../world/ocean.js";

const shapes = new Map(),
  V = T.Vector3;
const { sin, cos, PI } = Math;
function build(kind) {
  const prawn = kind === PRAWN,
    shrimp = kind === SHRIMP || prawn,
    american = kind === AMERICAN_LOBSTER;
  const pieces = [];
  const cream = 0xffefc3,
    amber = shrimp ? 0xffb453 : american ? 0xb04d2b : 0xa68249,
    chestnut = american ? 0x253847 : 0x434424,
    ink = 0x281616;
  const width = shrimp ? 0.041 : american ? 0.092 : 0.098;
  // Keep a separate phase per leg and a mask for the mobile feeding appendages.
  let leg = 0;
  function add(g, color) {
    const count = g.attributes.position.count;
    if (color !== undefined) {
      const rgb = new T.Color(color),
        data = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) rgb.toArray(data, i * 3);
      g.setAttribute("color", new T.BufferAttribute(data, 3));
    }
    g.setAttribute(
      "joint",
      new T.BufferAttribute(new Float32Array(count).fill(leg), 1),
    );
    pieces.push(g);
  }
  function oval(x, y, z, w, h, d, color, tilt = 0) {
    add(
      new T.SphereGeometry(1, 12, 8)
        .scale(w, h, d)
        .rotateZ(tilt)
        .translate(x, y, z),
      color,
    );
  }
  function limb(a, b, r, s, color) {
    const v = b.clone().sub(a),
      mid = a.clone().lerp(b, 0.5);
    const g = new T.CylinderGeometry(s, r, v.length() * 1.025, 8);
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), v.normalize()),
    );
    add(g.translate(mid.x, mid.y, mid.z), color);
  }
  // Sweep a cross-section along the body. Each plate has its own rolled edge.
  function plate(rows, cols, point) {
    const pos = [],
      colors = [],
      uv = [],
      index = [];
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const u = i / rows,
          v = j / cols;
        const [x, y, z, c] = point(u, 2 * PI * v);
        pos.push(x, y, z);
        colors.push(c.r, c.g, c.b);
        uv.push(u, v);
        if (i && j) {
          const n = i * (cols + 1) + j,
            m = n - cols - 1;
          index.push(m - 1, m, n, n, n - 1, m - 1);
        }
      }
    const g = new T.BufferGeometry();
    for (const [name, values, size] of [
      ["position", pos, 3],
      ["color", colors, 3],
      ["uv", uv, 2],
    ])
      g.setAttribute(name, new T.Float32BufferAttribute(values, size));
    g.setIndex(index);
    g.computeVertexNormals();
    add(g);
  }
  function pigment(a, u, head) {
    const top = cos(a),
      side = Math.abs(sin(a));
    const c = new T.Color(shrimp ? 0xffac40 : head ? 0x754529 : 0x86331a);
    if (prawn) {
      // Fine curved transverse stripes on a translucent straw-colored shell.
      c.setHex(0xffe39b);
      const band = u + 0.09 * top;
      const stripe = head
        ? Math.abs(sin(12 * a + 1.6 * sin(4 * u)))
        : Math.abs(sin(PI * band));
      if (stripe < (head ? 0.22 : 0.2)) c.setHex(0x644320);
      if (top < -0.45) c.lerp(new T.Color(cream), 0.8);
    } else if (shrimp) {
      c.setHex(0xffbb49);
      c.lerp(new T.Color(0xffebaa), Math.max(0, -top) * 0.8);
      if (top > 0.52 + 0.06 * sin(u * 5)) c.setHex(0xc01812);
      if (top > 0 && side < 0.29) c.setHex(0xfffdf8);
    } else if (american) {
      c.setHex(u > 0.92 && !head ? 0x985535 : 0x27273a);
      c.lerp(new T.Color(0x266574), 0.7 * Math.max(0, 0.5 - top));
      if (!head && u < 0.07) c.setHex(0xe2be85);
      if (head && sin(42 * u + 2 * cos(a * 6)) * cos(a * 13) > 0.9)
        c.setHex(0xe5b88b);
    } else {
      c.setHex(head ? 0x505943 : 0x615336);
      if (top < -0.55) c.lerp(new T.Color(0xc78744), 0.65);
      if (!head && u < 0.22) c.setHex(0x361b18);
      if (!head && u > 0.83) c.setHex(0xe8ac5a);
      if (!head && u > 0.93) c.setHex(0x53201a);
      if (!head && Math.hypot((u - 0.52) * 0.83, top - 0.16) < 0.137)
        c.setHex(cream);
    }
    return c.multiplyScalar(0.65 + 0.35 * Math.min(1, 7 * u, 9 * (1 - u)));
  }
  plate(36, 64, (u, a) => {
    const q =
      Math.pow(Math.max(0, Math.min(1, u * 5, (1 - u) * 12)), 0.42) *
      (0.83 + 0.18 * sin(PI * u));
    const x = -0.273 + u * 0.32;
    const r = width * q;
    return [
      x,
      0.008 + r * cos(a) * (shrimp ? 1.24 : 1),
      r * sin(a),
      pigment(a, u, true),
    ];
  });
  function spine(t) {
    return shrimp
      ? prawn
        ? 0.009 - 0.038 * t * t
        : 0.009 + 0.015 * sin(t * PI) - 0.08 * t * t
      : 0.005 - 0.039 * t * t;
  }
  for (let i = 0; i < 6; i++) {
    plate(16, 52, (u, a) => {
      const t = (i + u) / 6;
      const r =
        width *
        (1 - 0.41 * t ** 1.8) *
        (0.95 + 0.055 * sin(u * PI)) *
        (u === 1 ? 0.81 : 1);
      const skirt = Math.max(0, -cos(a));
      const x = 0.014 + 0.31 * t + 0.012 * u + 0.021 * skirt * sin(u * PI);
      return [
        x,
        spine(t) +
          r * cos(a) * (shrimp ? 1.22 : 0.98) -
          0.014 * skirt * sin(PI * u),
        r * sin(a),
        pigment(a, u, false),
      ];
    });
  }
  // Thin, fluted uropods spread around the central telson.
  for (let j = -2; j <= 2; j++)
    plate(24, 32, (u, a) => {
      const span = Math.pow(Math.max(0.0001, sin(PI * u)), 0.44);
      const c = new T.Color(
        prawn ? 0xebcb84 : shrimp ? 0xbb2b1b : american ? 0x2c4250 : 0x74653e,
      );
      if (u > 0.89)
        c.setHex(shrimp ? 0xfff7de : american ? 0x9a5428 : 0xf7bb65);
      if (u > 0.65 && u < 0.74)
        c.setHex(
          prawn ? 0x876638 : shrimp ? 0xba2715 : american ? 0x274856 : 0x471e1b,
        );
      c.multiplyScalar(0.85 + 0.15 * cos(22 * sin(a)));
      return [
        0.31 + (0.195 - 0.018 * Math.abs(j)) * u,
        spine(1) - 0.047 * u + 0.01 * span * cos(a) - 0.004 * Math.abs(j),
        (j * (0.016 + 0.046 * u) + 0.044 * span * sin(a)) * (shrimp ? 0.54 : 1),
        c,
      ];
    });
  if (shrimp) {
    limb(
      new V(-0.212, 0.051, 0),
      new V(-0.386, 0.104, 0),
      0.011,
      0.0007,
      cream,
    );
    for (let i = 0; i < 8; i++)
      limb(
        new V(-0.248 - i * 0.015, 0.062 + i * 0.0046, 0),
        new V(-0.263 - i * 0.015, 0.077 + i * 0.0046, 0),
        0.003,
        0.0001,
        amber,
      );
  }
  // A heavy crusher on one side and a slimmer cutter on the other.
  function claw(side) {
    const bulk = side > 0 ? 1.42 : 1.04;
    const shoulder = new V(-0.2, -0.03, side * 0.055),
      elbow = new V(-0.285, -0.045, side * 0.15),
      wrist = new V(-0.36, -0.06, side * 0.192);
    limb(shoulder, elbow, 0.016, 0.022, chestnut);
    limb(elbow, wrist, 0.026, 0.03, chestnut);
    oval(elbow.x, elbow.y, elbow.z, 0.027, 0.025, 0.026, amber);
    const x = wrist.x - 0.075,
      z = wrist.z;
    oval(x, -0.062, z, 0.096, 0.036 * bulk, 0.053 * bulk, 0x451f30, 0.03);
    oval(x + 0.01, -0.076, z, 0.078, 0.024 * bulk, 0.045 * bulk, 0x80322c);
    // The fixed finger and the thumb curve towards each other.
    for (const [offset, bend, thick] of [
      [0.026, -0.016, 0.02],
      [-0.027, 0.02, 0.016],
    ]) {
      leg = offset < 0 ? -12 : 0;
      const inner = z - side * offset * bulk;
      let a = new V(x - 0.05, -0.064, inner);
      for (let k = 1; k <= 6; k++) {
        const u = k / 6;
        const b = new V(
          x - 0.05 - 0.125 * u,
          -0.064 + 0.006 * sin(PI * u),
          inner - side * bend * (1.6 * u * u - 0.9 * sin(PI * u)),
        );
        const thin = (n) => thick * bulk * (1.08 - 0.92 * n ** 1.6);
        limb(a, b, thin((k - 1) / 6), thin(u), k < 5 ? 0x57192b : 0x983c2c);
        if (k < 5)
          limb(
            b,
            b
              .clone()
              .add(new V(0, 0, side * Math.sign(offset) * thin(u) * 1.45)),
            0.007,
            0.001,
            cream,
          );
        a = b;
      }
    }
    leg = 0;
  }
  for (const side of [-1, 1]) {
    const z = side * width * (shrimp ? 1.14 : 0.79),
      eye = shrimp ? 0.015 : 0.017;
    limb(
      new V(-0.205, 0.022, z * 0.6),
      new V(-0.262, 0.065, z),
      eye,
      eye * 0.66,
      amber,
    );
    oval(-0.262, 0.065, z, eye, eye, eye, 0x090f11);
    oval(
      -0.268,
      0.071,
      z + side * eye * 0.81,
      0.0028,
      0.0028,
      0.0028,
      0xd8fafa,
    );
    if (american) claw(side);
    if (!shrimp && !american) {
      limb(
        new V(-0.205, 0.07, side * 0.041),
        new V(-0.307, 0.142, side * 0.069),
        0.033,
        0.002,
        amber,
      );
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 10; k++) {
          const u = (k + 1.5 + 0.28 * sin(j * 3 + k)) / 12;
          const a = 0.18 + j * 0.34 + 0.11 * cos(k * 2 + j);
          const r =
            width * (0.83 + 0.18 * sin(PI * u)) * Math.min(1, Math.sqrt(5 * u));
          const p = new V(
            -0.273 + 0.32 * u,
            0.008 + r * cos(a),
            side * r * sin(a),
          );
          const size = 0.005 + 0.008 * (1 - u) * (0.55 + 0.45 * sin(k + j * 3));
          limb(
            p.clone().addScaledVector(new V(0, cos(a), side * sin(a)), -0.006),
            p
              .clone()
              .add(new V(-size * 1.6, size * cos(a), side * size * sin(a))),
            size,
            0.0004,
            k % 3 ? amber : cream,
          );
        }
    }
    // Mouthparts, paddling swimmerets and fine terminal setae.
    leg = -8;
    for (let j = 0; j < 5; j++) {
      const x = 0.044 + j * 0.052,
        y = spine(j / 6) - width * 0.48;
      limb(
        new V(x, y, side * width * 0.46),
        new V(x + 0.026, y - 0.054, side * 0.025),
        0.009,
        0.002,
        amber,
      );
      const p = new V(-0.233, -0.01, side * 0.026),
        b = new V(
          -0.286 - j * 0.011,
          -0.043 - j * 0.005,
          side * (0.018 + j * 0.008),
        );
      limb(p, b, 0.007, 0.002, amber);
      limb(
        b,
        b.clone().add(new V(-0.027, -0.035, 0.015 * side)),
        0.002,
        0.0004,
        cream,
      );
    }
    for (let i = 0; i < 5; i++) {
      if (american && !i) continue; // The claws replace the first pair.
      leg = side * (i + 1);
      const x = -0.208 + i * 0.052,
        spread = (i - 1.8) * 0.068;
      const r = shrimp ? 0.0054 : 0.012;
      const a = new V(x, -0.024, side * width * 0.52);
      const b = new V(x + spread * 0.24, -0.068, side * width * 1.17);
      const c = new V(
        x + spread * 0.76,
        0.007 - 0.015 * sin(i * 2),
        side * width * 1.93,
      );
      const d = new V(x + spread * 1.32, -0.112, side * width * 2.35);
      const end = new V(x + spread * 1.54, -0.166, side * width * 2.47);
      limb(a, b, r, r, amber);
      for (const [start, finish, rad] of [
        [b, c, r],
        [c, d, r * 0.81],
        [d, end, r * 0.52],
      ]) {
        for (let k = 0; k < 6; k++) {
          const tone = shrimp
            ? k === 0
              ? prawn
                ? 0x3e7793
                : amber
              : cream
            : american
              ? [chestnut, amber][k >> 2]
              : [ink, amber, chestnut, cream, chestnut, amber][k];
          limb(
            start.clone().lerp(finish, k / 6),
            start.clone().lerp(finish, (k + 1) / 6),
            rad * (1 - k * 0.064),
            rad * (0.94 - k * 0.064),
            tone,
          );
        }
        oval(
          start.x,
          start.y,
          start.z,
          rad,
          rad,
          rad,
          shrimp ? cream : chestnut,
        );
      }
      limb(
        end,
        end.clone().add(new V(-0.018, 0.001, -side * 0.005)),
        r * 0.34,
        0.0003,
        ink,
      );
    }
    leg = -10;
    for (let k = 0; k < (shrimp ? 3 : 2); k++) {
      let a = new V(-0.216, 0.009, side * 0.029);
      for (let j = 1; j <= 36; j++) {
        const u = j / 36;
        const b = new V(
          -0.216 - u * [0.567, 0.43, 0.37][k] * (shrimp && !prawn ? 1.2 : 1),
          0.009 -
            (shrimp ? 0.017 : 0) * Math.min(1, u * 12) +
            u * [0.163, -0.117, 0.27][k] +
            sin(u * PI) * (0.107 - 0.048 * k),
          side * (0.029 + u * [0.221, 0.102, 0.064][k]),
        );
        const r =
          shrimp || american
            ? 0.0033 * (american ? 1.5 : 1) * (1.22 - u)
            : k
              ? 0.005 * (1.14 - u)
              : 0.002 + 0.02 * (1 - u) ** 2;
        limb(
          a,
          b,
          r + 0.00035,
          r,
          shrimp
            ? prawn
              ? 0xd99534
              : 0xfffbea
            : american
              ? 0x9c3f22
              : [cream, chestnut, amber, chestnut][j % 4],
        );
        a = b;
      }
    }
    leg = 0;
  }
  const g = mergeGeometries(pieces);
  pieces.forEach((p) => p.dispose());
  return g;
}

export function crustacean(kind, id) {
  const prawn = kind === PRAWN,
    shrimp = kind === SHRIMP || prawn,
    american = kind === AMERICAN_LOBSTER;
  if (!shapes.has(kind)) shapes.set(kind, build(kind));
  const mat = new T.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: shrimp ? 0.29 : 0.42,
    clearcoat: 0.31,
    clearcoatRoughness: 0.24,
    transparent: true,
  });
  const phase = { value: id },
    stride = { value: 0 },
    flex = { value: 0 };
  mat.customProgramCacheKey = () =>
    prawn ? "prawn" : shrimp ? "cleaner" : american ? "american" : "spiny";
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, common, { gait: phase, stride, flex });
    // Roll a lobster's tail under its body. The bend grows along the tail.
    const tail = `
   float bend=flex*7.4*max(0.,position.x-.08);
   if(abs(joint)>.5 && abs(joint)<6.) bend=0.;`;
    s.vertexShader =
      "uniform float time,gait,stride,flex;attribute float joint;varying vec3 shellPos,reefPos;\n" +
      s.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
   ${shrimp ? "" : `{${tail}
    objectNormal.xy=mat2(cos(bend),-sin(bend),sin(bend),cos(bend))*objectNormal.xy;
   }`}`,
      ).replace(
        "#include <begin_vertex>",
        `
   vec3 transformed=position;
   shellPos=position;
   if(abs(joint)>.5 && abs(joint)<6.){
    float angle=gait+abs(joint)*2.45+sign(joint)*1.57;
    float foot=smoothstep(.034,.162,-position.y);
    float knee=smoothstep(.055,.185,abs(position.z))*(1.-foot);
    transformed.x+=stride*.047*(foot+.5*knee)*sin(angle);
    transformed.y+=stride*.042*(foot+.27*knee)*max(0.,cos(angle));
    transformed.z+=sign(joint)*stride*.013*knee*sin(angle);
   }
   if(joint< -7. && position.x>0.)transformed.z+=.013*sin(gait*2.-position.x*25.);
   if(joint < -11.) transformed.z+=sign(position.z)*.018*smoothstep(.49,.61,-position.x)*sin(time*2.4+position.z*8.);
   float tip=joint == -10. ? smoothstep(.24,.78,-position.x) : 0.;
   transformed.y+=tip*.048*sin(time*1.7+position.z*6.);
   transformed.z+=tip*.063*cos(time*1.21+position.z*4.);
   float curl=smoothstep(.08,.49,position.x);
   transformed.y+=curl*.009*sin(time*2.);
   ${
     shrimp
       ? `transformed.y-=.119*curl*flex;
   transformed.x-=.13*curl*flex;`
       : `${tail}
   if(bend>.001){
    float along=transformed.x-.08, tight=bend/along;
    transformed.xy=vec2(.08+sin(bend)/tight,(cos(bend)-1.)/tight)
     +transformed.y*vec2(sin(bend),cos(bend));
   }`
   }
   reefPos=(modelMatrix*vec4(transformed,1.)).xyz;
  `,
      );
    s.fragmentShader =
      water +
      "varying vec3 shellPos,reefPos;\n" +
      shellTexture +
      "\n" +
      s.fragmentShader
        .replace(
          "#include <color_fragment>",
          `
   #include <color_fragment>
   float fleck=mottling(shellPos*242.);
   float grain=mottling(shellPos*610.);
   float shellPattern=mottling(shellPos*39.+fleck*.63);
   ${
     prawn
       ? `
    diffuseColor.rgb*=.85+.32*fleck;
    if(diffuseColor.g>.42) diffuseColor.a*=.52+.29*shellPattern;
   `
       : shrimp
         ? `
    diffuseColor.rgb*=.82+.38*fleck;
    if(diffuseColor.g>.24 && diffuseColor.b<.42)diffuseColor.a*=.73+.25*shellPattern;
   `
         : american
           ? `
    diffuseColor.rgb*=.7+.62*shellPattern;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.035,.02),.55*smoothstep(.6,.8,fleck));
    diffuseColor.rgb*=.78+.4*grain;
   `
           : `
    float pale=smoothstep(.7,.84,shellPattern*.48+fleck*.52);
    diffuseColor.rgb*=.39+1.27*shellPattern;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.94,.66,.31),pale*.91);
    diffuseColor.rgb*=.66+.72*grain;
   `
   }
  `,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `
    #include <normal_fragment_maps>
    normal=normalize(normal+vec3(dFdx(grain),dFdy(grain),0.)*.39*showcase);
  `,
        )
        .replace(
          "#include <opaque_fragment>",
          `
   float glint=rippleLight(reefPos);
   float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
   outgoingLight*=1.09+glint*mix(.78,.23,showcase);
   outgoingLight+=diffuseColor.rgb*showcase*.18+edge*vec3(.08,.22,.24)*(.24+showcase);
   outgoingLight+=vec3(.04,.65,.64)*scan*(.21+edge);
   #include <opaque_fragment>
  `,
        );
  };
  const a = new T.Group();
  a.add(new T.Mesh(shapes.get(kind), mat));
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.22, 0.69),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { strength: { value: 0 } },
      vertexShader:
        "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec2 st;uniform float strength;void main(){vec2 p=st-.5;gl_FragColor=vec4(.003,.05,.074,strength*exp(-19.*dot(p,p)));}",
    }),
  );
  shadow.rotation.x = -PI / 2;
  shadow.visible = false;
  a.add(shadow);
  a.userData = { mat, phase, stride, flex, shadow, speed: { value: 3 } };
  return a;
}
