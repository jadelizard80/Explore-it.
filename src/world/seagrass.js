import * as T from "three";
import { MOUTH, SAND_Y, caveDistance, localLedge } from "./caves.js";
import { onIsland } from "./islands.js";
import { insideMeadow } from "./meadows.js";
import { hash, plantRoom, plantTiles } from "./plantTiles.js";

const ROW = 11; // Tufts along one side of a tile.

// Height of the grass here, or 0 on bare sand.
export function grassHeight(x, z) {
  // A ragged edge, with a few small clearings inside.
  const ragged = 1.6 * Math.sin(x * 0.55 + 1.3 * Math.sin(z * 0.31));
  const inside = insideMeadow(x, z) + Math.min(0, ragged);
  if (inside <= 0) return 0;
  const patch =
    Math.sin(x * 0.23 + Math.sin(z * 0.17) * 2) *
    Math.sin(z * 0.27 + Math.sin(x * 0.13) * 2);
  if (patch > 0.93) return 0;
  if (caveDistance(x, z) < MOUTH + 1.1 || onIsland(x, z, 0.5)) return 0;
  const ledge = localLedge(x, z);
  if (Math.hypot(ledge.x - x, ledge.z - z) < 1.75) return 0;
  return Math.min(1, 0.45 + inside * 0.14) * (0.78 - 0.16 * patch);
}

// One tuft of narrow, curved blades.
function tuft() {
  const vertices = [],
    indices = [];
  const blades = 5,
    parts = 3;
  for (let b = 0; b < blades; b++) {
    const a = b * 2.4,
      start = vertices.length / 3;
    const tall = 0.62 + 0.38 * hash(b, 3, 1),
      lean = 0.1 + 0.16 * hash(b, 5, 2);
    const x = 0.13 * Math.cos(a * 1.7) * hash(b, 7, 3) ** 0.5,
      z = 0.13 * Math.sin(a * 1.7) * hash(b, 7, 3) ** 0.5;
    for (let k = 0; k <= parts; k++) {
      const u = k / parts,
        w = 0.0125 * (1 - 0.75 * u ** 3);
      for (const side of [-1, 1])
        vertices.push(
          x + lean * u * u * Math.cos(a) - side * w * Math.sin(a),
          tall * u,
          z + lean * u * u * Math.sin(a) + side * w * Math.cos(a),
        );
      if (!k) continue;
      const n = start + 2 * k;
      indices.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(indices);
  return g;
}

export function createSeagrass(scene, common, water) {
  const geometry = tuft();
  // Position on the floor, height and turn of each tuft.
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
      varying vec3 world;
      varying float up,shade;
      void main(){
        float s=sin(place.w),c=cos(place.w);
        vec3 p=position;
        p.xz=mat2(c,s,-s,c)*p.xz;
        up=clamp(p.y,0.,1.);
        shade=fract(place.w*3.7);
        p.y*=place.z;
        // A slow swell passes over the whole plain.
        float swell=sin(time*.9+place.x*.55+place.y*.35)+.4*sin(time*1.7+place.x*1.3-place.y);
        p.xz+=vec2(.8,.45)*swell*.13*up*up*place.z;
        // Blades bend away from the submarine.
        vec2 off=place.xy-cameraPosition.xz;
        float d=length(off);
        float near=(1.-smoothstep(.3,1.5,d))*(1.-smoothstep(1.,2.2,cameraPosition.y-(${SAND_Y.toFixed(2)})));
        p.xz+=off/max(d,.01)*near*.5*up;
        p.y*=1.-.6*near;
        world=vec3(place.x+p.x,${SAND_Y.toFixed(2)}+p.y,place.y+p.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader:
        water +
        `
      varying vec3 world;
      varying float up,shade;
      void main(){
        float d=distance(world,cameraPosition);
        float alpha=(1.-smoothstep(12.,20.,d))*smoothstep(-8.7,-8.15,cameraPosition.y);
        if(alpha<.02) discard;
        vec3 leaf=mix(vec3(.10,.27,.10),vec3(.36,.62,.20),shade*.55+.2);
        vec3 color=leaf*(.35+.85*up)*(.85+.5*up*rippleLight(world));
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
    inside: insideMeadow,
    height: grassHeight,
    vary: 0.25,
  });
  return ({ position }, hide) => {
    mesh.visible = !hide && position.y > -8.7;
    if (!mesh.visible) return;
    update(position);
    mesh.visible = geometry.instanceCount > 0;
  };
}
