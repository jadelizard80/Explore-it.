import * as T from "three";
import {
  MOUTH,
  SAND_Y,
  caveDistance,
  localBoulder,
  localLedge,
} from "./caves.js";
import { insideForest } from "./kelpForests.js";
import { hash, plantAt, plantRoom, plantTiles } from "./plantTiles.js";

const VARY = 0.06;
const ROW = 3; // Plants along one side of a tile.
// Longer than the water is deep, so the top of every plant trails along the
// surface.
const TALL = -SAND_Y * 1.14;

// Height of the kelp here in metres, or 0 where none grows.
export function kelpHeight(x, z) {
  if (insideForest(x, z) <= 0) return 0;
  // Winding lanes leave room to swim between the thickets.
  const lane =
    Math.sin(x * 0.19 + 2 * Math.sin(z * 0.11)) *
    Math.sin(z * 0.21 + 2 * Math.sin(x * 0.09));
  if (Math.abs(lane) < 0.1) return 0;
  if (caveDistance(x, z) < MOUTH + 1) return 0;
  const ledge = localLedge(x, z);
  if (Math.hypot(ledge.x - x, ledge.z - z) < 1.9) return 0;
  const rock = localBoulder(x, z);
  if (rock && Math.hypot(rock.x - x, rock.z - z) < rock.radius + 0.6) return 0;
  return TALL;
}

const bend = (s, y) => [
  (s ? 0.16 : -0.12) + 0.12 * Math.sin(y * 7 + s * 2),
  (s ? 0.1 : -0.08) + 0.12 * Math.cos(y * 6 + s * 3),
];

export function kelpAt(i, j, a, b) {
  return plantAt(i, j, ROW, a, b, kelpHeight, VARY);
}

// Follow a vertex on the first stalk, including the displacement in the shader.
export function stalkPoint(out, [x, z, height, angle], up, time, camera) {
  const [dx, dz] = bend(0, up);
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const swell =
    Math.sin(time * 0.6 + x * 0.3 + z * 0.2 - up * 1.4) +
    0.35 * Math.sin(time * 1.3 + x - up * 3);
  out.set(
    x + c * dx - s * dz + 0.8 * swell * 0.42 * up * up,
    SAND_Y + height * up,
    z + s * dx + c * dz + 0.45 * swell * 0.42 * up * up,
  );
  const ox = out.x - camera.x,
    oz = out.z - camera.z,
    d = Math.hypot(ox, oz);
  const level = 1 - T.MathUtils.smoothstep(Math.abs(out.y - camera.y), 1, 3);
  const shift =
    ((1 - T.MathUtils.smoothstep(d, 0.2, 1.5)) * level * 0.85) /
    Math.max(0.01, d);
  out.x += ox * shift;
  out.z += oz * shift;
  return out;
}

// Two winding stalks with long, ruffled leaves on alternate sides. Heights run
// from 0 to 1 and are stretched in the shader. "leaf" is the distance out
// along a leaf, or 0 on the stalk.
function plant() {
  const vertices = [],
    leaf = [],
    indices = [];
  function strip(points) {
    const n = vertices.length / 3;
    points.forEach(([a, b, u], k) => {
      vertices.push(...a, ...b);
      leaf.push(u, u);
      if (k)
        indices.push(...[-2, -1, 0, 0, -1, 1].map((step) => n + 2 * k + step));
    });
  }
  for (let s = 0; s < 2; s++) {
    const top = s ? 0.96 : 1,
      stalk = [];
    for (let k = 0; k <= 12; k++) {
      const y = (top * k) / 12,
        [x, z] = bend(s, y);
      stalk.push([[x - 0.014, y, z - 0.008], [x + 0.014, y, z + 0.008], 0]);
    }
    strip(stalk);
    const leaves = 17;
    for (let k = 0; k < leaves; k++) {
      const y = top * (0.07 + (0.93 * k) / (leaves - 1)),
        [x, z] = bend(s, y);
      const a = k * 2.5 + s,
        long = 0.42 + 0.26 * hash(k, s, 1);
      const blade = [];
      for (let m = 0; m <= 4; m++) {
        const u = m / 4;
        const w = 0.062 * Math.sin(Math.PI * (0.1 + 0.88 * u)) + 0.002;
        const out = long * u,
          // Leaves rise from the stalk and then droop at the tip.
          rise = 0.022 * Math.sin(2.6 * u) - 0.012 * u * u;
        const px = x + out * Math.cos(a),
          pz = z + out * Math.sin(a);
        const ruffle = 0.004 * Math.sin(m * 2.4 + k);
        blade.push([
          [
            px - w * Math.sin(a),
            y + rise + w * 0.09 + ruffle,
            pz + w * Math.cos(a),
          ],
          [
            px + w * Math.sin(a),
            y + rise - w * 0.09 - ruffle,
            pz - w * Math.cos(a),
          ],
          Math.max(0.01, u),
        ]);
      }
      strip(blade);
    }
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("leaf", new T.Float32BufferAttribute(leaf, 1));
  g.setIndex(indices);
  return g;
}

export function createKelp(scene, common, water) {
  const geometry = plant();
  // Position on the floor, height and turn of each plant.
  const place = new T.InstancedBufferAttribute(
    new Float32Array(plantRoom(ROW)),
    4,
  );
  place.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("place", place);
  geometry.instanceCount = 0;
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: common,
      side: T.DoubleSide,
      transparent: true,
      forceSinglePass: true,
      vertexShader: `
      uniform float time;
      attribute vec4 place;
      attribute float leaf;
      varying vec3 world;
      varying float up,along,shade;
      void main(){
        float s=sin(place.w),c=cos(place.w);
        vec3 p=position;
        p.xz=mat2(c,s,-s,c)*p.xz;
        up=clamp(p.y,0.,1.);
        along=leaf;
        shade=fract(place.w*3.7+floor(position.y*17.)*.21);
        p.y*=place.z;
        // The whole forest leans with a slow swell. The leaves flutter.
        float swell=sin(time*.6+place.x*.3+place.y*.2-up*1.4)+.35*sin(time*1.3+place.x-up*3.);
        p.xz+=vec2(.8,.45)*swell*.42*up*up;
        p.y+=leaf*.07*sin(time*1.6+place.w*5.+position.y*40.);
        // Stalks bend away from the submarine at its own height.
        vec2 off=place.xy+p.xz-cameraPosition.xz;
        float d=length(off);
        float level=1.-smoothstep(1.,3.,abs(${SAND_Y.toFixed(2)}+p.y-cameraPosition.y));
        p.xz+=off/max(d,.01)*(1.-smoothstep(.2,1.5,d))*level*.85*smoothstep(0.,.12,up);
        world=vec3(place.x+p.x,${SAND_Y.toFixed(2)}+p.y,place.y+p.z);
        // Whatever is too long floats along the surface with the swell.
        float over=max(0.,world.y+.05);
        world.xz+=over*normalize(vec2(.8,.45)+.6*vec2(c,s));
        world.y=min(world.y,-.05+.02*leaf);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader:
        water +
        `
      varying vec3 world;
      varying float up,along,shade;
      void main(){
        float d=distance(world,cameraPosition);
        float alpha=(1.-smoothstep(12.,20.,d))*smoothstep(-8.7,-8.15,cameraPosition.y);
        if(alpha<.02) discard;
        vec3 leaf=mix(vec3(.13,.25,.05),vec3(.46,.52,.12),shade*.6+.35*along);
        if(along<.005) leaf=vec3(.27,.27,.07);
        vec3 color=leaf*(.42+.75*up)*(.85+.45*rippleLight(world));
        color=mix(color,waterHaze(vec3(.015,.39,.61)),1.-exp(-.004*d*d))*light;
        gl_FragColor=vec4(color,alpha);
      }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -3;
  mesh.visible = false;
  scene.add(mesh);
  const update = plantTiles(geometry, place, {
    row: ROW,
    inside: insideForest,
    height: kelpHeight,
    vary: VARY,
  });
  return ({ position }, hide) => {
    mesh.visible = !hide && position.y > -8.7;
    if (!mesh.visible) return;
    update(position);
    mesh.visible = geometry.instanceCount > 0;
  };
}
