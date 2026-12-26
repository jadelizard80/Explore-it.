import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { lilyPads } from "../animals/pondLife.js";
import {
  UNDERWATER_ISLAND_RANGE,
  BANK,
  BASE,
  POND,
  POND_LEVEL,
  RIM,
  SHORE,
  groundAt,
  islandPoint,
  nearestIsland,
  profile,
  rocksOn,
  treesOn,
} from "./islands.js";

export const HORIZON = 700;
const { sin, cos, PI } = Math;
const { smoothstep, lerp } = T.MathUtils;

function tint(geometry, hex, spread = 0) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute("uv");
  const c = new T.Color(hex),
    colors = [];
  const { position } = g.attributes;
  for (let i = 0; i < position.count; i++) {
    const k = 1 + spread * sin(Math.floor(i / 3) * 12.9);
    colors.push(c.r * k, c.g * k, c.b * k);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return g;
}

function terrain(island) {
  const cols = 120,
    radii = [];
  if (island.pond) for (let r = 0; r < BANK; r += 0.2) radii.push(r);
  for (let r = island.pond ? BANK : 0; r < SHORE; r += 0.6) radii.push(r);
  for (let r = SHORE; r < RIM; r += 0.4) radii.push(r);
  for (let k = 0; k <= 12; k++) radii.push(RIM + ((BASE - RIM) * k) / 12);
  const vertices = [],
    colors = [],
    uv = [],
    index = [];
  const grass = new T.Color(0x6f9a45),
    beach = new T.Color(0xf3dfb0),
    wet = new T.Color(0xb99f74),
    rock = new T.Color(0x857a68),
    mud = new T.Color(0x5d5a3c),
    c = new T.Color();
  radii.forEach((r, row) => {
    for (let i = 0; i <= cols; i++) {
      const a = ((i % cols) / cols) * 2 * PI;
      const cliff = smoothstep(r, RIM - 0.2, RIM + 0.3);
      // Only the cliff is rough. The ground must match where the diver drives.
      const rough =
        cliff *
        (0.2 * sin(a * 23 + r * 9) +
          0.16 * sin(a * 41 - r * 17 + 2 * sin(a * 7)));
      const [x, z] = islandPoint(island, r + rough * 0.8, a);
      const y = profile(r, island.pond);
      vertices.push(x - island.x, y, z - island.z);
      const patch = 0.5 + 0.5 * sin(x * 0.9 + 2 * sin(z * 0.7)) * cos(z * 1.1);
      c.copy(beach)
        .lerp(grass, smoothstep(r, 9.2, 6.8) ? 0 : 0.92)
        .lerp(beach, smoothstep(r + 2.2 * patch, 7.6, 9.4))
        .lerp(mud, island.pond ? smoothstep(-r, -POND - 0.25, -POND + 0.5) : 0)
        .lerp(wet, smoothstep(r, SHORE - 0.9, SHORE + 0.1))
        .lerp(rock, cliff);
      const shade = 0.88 + 0.2 * patch + 0.9 * rough;
      colors.push(c.r * shade, c.g * shade, c.b * shade);
      uv.push(x * 0.28 + y * 0.17, z * 0.28 + y * 0.31);
      if (row && i) {
        const n = row * (cols + 1) + i,
          m = n - cols - 1;
        index.push(m - 1, m, n, n, n - 1, m - 1);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function palm(tree, island, pieces) {
  const at = (p) => new T.Vector3(p.x - island.x, p.y, p.z - island.z);
  const foot = at(tree),
    crown = at(tree.crown);
  const middle = foot.clone().lerp(crown, 0.5);
  middle.x = lerp(foot.x, crown.x, 0.2);
  middle.z = lerp(foot.z, crown.z, 0.2);
  const curve = new T.QuadraticBezierCurve3(foot, middle, crown);
  const rings = 26,
    trunk = new T.TubeGeometry(curve, rings, 1, 10);
  const p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / 11),
      u = row / rings;
    const centre = curve.getPointAt(u);
    const r = 0.2 - 0.09 * u + 0.09 * (1 - u) ** 8 + (row % 2 ? 0.014 : 0);
    p.setXYZ(
      i,
      centre.x + (p.getX(i) - centre.x) * r,
      centre.y + (p.getY(i) - centre.y) * r,
      centre.z + (p.getZ(i) - centre.z) * r,
    );
  }
  trunk.computeVertexNormals();
  pieces.push(tint(trunk, 0x9a7b58, 0.08));
  for (let k = 0; k < 4; k++)
    pieces.push(
      tint(
        new T.SphereGeometry(0.115, 10, 8).translate(
          crown.x + 0.17 * cos(k * 1.7),
          crown.y - 0.14,
          crown.z + 0.17 * sin(k * 1.7),
        ),
        0x5b4028,
      ),
    );
  // Arching fronds with separate leaflets along both sides of the rib.
  const vertices = [];
  const fronds = 13;
  for (let k = 0; k < fronds; k++) {
    const a = (k / fronds) * 2 * PI + 0.2 * sin(k * 5 + island.seed);
    const length = 2.1 + 0.35 * sin(k * 3.3),
      lift = 0.75 + 0.35 * sin(k * 2.4);
    const rib = (u) =>
      new T.Vector3(
        crown.x + cos(a) * length * u,
        crown.y + 0.05 + lift * 1.5 * u - (lift + 1.45) * u * u,
        crown.z + sin(a) * length * u,
      );
    const side = new T.Vector3(-sin(a), 0, cos(a));
    const leaves = 20;
    for (let j = 1; j < leaves; j++) {
      const u = j / leaves,
        from = rib(u - 0.022),
        to = rib(u + 0.026);
      const reach = 0.55 * sin(PI * Math.min(1, u * 0.86 + 0.13)) ** 0.7;
      for (const s of [-1, 1]) {
        const tip = rib(Math.min(1.12, u + 0.15)).addScaledVector(
          side,
          s * reach,
        );
        tip.y -= 0.24 * reach + 0.05;
        for (const v of [from, to, tip]) vertices.push(v.x, v.y, v.z);
      }
    }
  }
  const leaves = new T.BufferGeometry();
  leaves.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  leaves.computeVertexNormals();
  pieces.push(tint(leaves, 0x4f8f35, 0.16));
}

// Lily pads with a notch, two flowers and a fringe of reeds.
function pondPlants(island, pieces, blades) {
  lilyPads.forEach(([r, a, size], k) => {
    const [x, z] = islandPoint(island, r, a);
    const at = [x - island.x, POND_LEVEL + 0.015, z - island.z];
    pieces.push(
      tint(
        new T.CircleGeometry(size, 22, 0.22, 2 * PI - 0.44)
          .rotateX(-PI / 2)
          .rotateY(k * 2.1)
          .translate(...at),
        0x4c8a3f,
        0.05,
      ),
    );
    if (k % 3) return;
    for (let j = 0; j < 8; j++)
      pieces.push(
        tint(
          new T.SphereGeometry(1, 8, 6)
            .scale(0.03, 0.075, 0.02)
            .translate(0, 0.07, 0)
            .rotateX(0.65)
            .rotateY((j * PI) / 4)
            .translate(at[0] + 0.1, at[1], at[2]),
          0xf6c3d6,
        ),
      );
  });
  // Leave the south bank open for the view from the beach.
  for (let k = 0; k < 70; k++) {
    const a = PI * 0.78 + (k / 70) * PI * 1.44,
      r = POND + 0.12 + 0.3 * sin(k * 5.1) ** 2;
    if (sin(k * 0.55) < -0.25) continue;
    const [x, z] = islandPoint(island, r, a);
    const px = x - island.x,
      pz = z - island.z,
      y = groundAt(x, z) - 0.03,
      h = 0.5 + 0.35 * sin(k * 7.3) ** 2;
    blades.push(px - 0.02, y, pz, px + 0.02, y, pz);
    blades.push(px + 0.1 * sin(k * 3), y + h, pz + 0.1 * cos(k * 4));
  }
}
function pondSurface(island) {
  const vertices = [0, 0, 0],
    index = [];
  const cols = 72;
  for (let i = 0; i < cols; i++) {
    const [x, z] = islandPoint(island, POND + 0.05, (i / cols) * 2 * PI);
    vertices.push(x - island.x, 0, z - island.z);
    index.push(0, 1 + ((i + 1) % cols), 1 + i);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setIndex(index);
  return g;
}

function plants(island) {
  const pieces = [];
  for (const tree of treesOn(island)) palm(tree, island, pieces);
  // Grass tufts on the crown of the island and a few stones on the beach.
  const blades = [];
  for (let k = 0; k < 90; k++) {
    const a = k * 2.4 + island.seed,
      r = 0.8 * Math.sqrt(k);
    if (island.pond && r < BANK - 0.2) continue;
    const [x, z] = islandPoint(island, r, a);
    const y = groundAt(x, z) - 0.02;
    for (let j = 0; j < 7; j++) {
      const b = j * 0.9 + k,
        h = 0.2 + 0.13 * sin(k * 3 + j * 5);
      const bx = x - island.x + 0.06 * cos(b),
        bz = z - island.z + 0.06 * sin(b);
      blades.push(bx - 0.016 * sin(b), y, bz + 0.016 * cos(b));
      blades.push(bx + 0.016 * sin(b), y, bz - 0.016 * cos(b));
      blades.push(bx + 0.13 * cos(b), y + h, bz + 0.13 * sin(b));
    }
  }
  if (island.pond) pondPlants(island, pieces, blades);
  const tufts = new T.BufferGeometry();
  tufts.setAttribute("position", new T.Float32BufferAttribute(blades, 3));
  tufts.computeVertexNormals();
  pieces.push(tint(tufts, 0x7fae48, 0.2));
  // A capstone on two smaller stones leaves a dark gap for crabs.
  rocksOn(island).forEach(({ x, y, z, size, angle }, n) => {
    for (const [along, up, w, h] of [
      [0, 0.52, 1, 0.52],
      [-0.72, 0.14, 0.42, 0.42],
      [0.7, 0.12, 0.46, 0.38],
    ]) {
      const stone = new T.IcosahedronGeometry(1, 3);
      const { position } = stone.attributes;
      for (let i = 0; i < position.count; i++) {
        const px = position.getX(i),
          py = position.getY(i),
          pz = position.getZ(i);
        const bump =
          1 +
          0.11 * sin(px * 3.1 + n) * cos(pz * 2.7 + n) +
          0.06 * sin(py * 7 + px * 5 + n * 2);
        position.setXYZ(i, px * bump, py * bump, pz * bump);
      }
      stone
        .scale(size * w, size * h, size * w * 0.82)
        .translate(size * along, size * up, 0)
        .rotateY(-angle)
        .translate(x - island.x, y, z - island.z);
      stone.computeVertexNormals();
      pieces.push(tint(stone, n % 2 ? 0x8d8375 : 0x7c7569, 0.05));
    }
  });
  for (let k = 0; k < 7; k++) {
    const [x, z] = islandPoint(island, 10.6 + sin(k * 7), k * 0.83 + 2.6);
    const size = 0.17 + 0.12 * sin(k * 4) ** 2;
    pieces.push(
      tint(
        new T.IcosahedronGeometry(size, 1)
          .scale(1.3, 0.7, 1)
          .rotateY(k)
          .translate(x - island.x, groundAt(x, z), z - island.z),
        0x9c9284,
        0.06,
      ),
    );
  }
  return mergeGeometries(pieces);
}

// Shared by the sky behind everything and the reflections in the sea.
export const skyShader = `
uniform vec3 skyTop,skyLow,sunDir;uniform float sunGlow;
float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float skyNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),mix(skyHash(i+vec2(0,1)),skyHash(i+vec2(1,1)),f.x),f.y);
}
vec3 openSky(vec3 ray){
 float up=max(0.,ray.y);
 return mix(skyLow,skyTop,1.-exp(-3.6*up));
}`;

export function createIslands(scene, sand, common, water, sky) {
  const group = new T.Group();
  scene.add(group);
  const ground = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({
      map: sand,
      vertexColors: true,
      roughness: 0.95,
      envMapIntensity: 0.3,
    }),
  );
  const greenery = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      side: T.DoubleSide,
      envMapIntensity: 0.3,
    }),
  );
  group.add(ground, greenery);
  // Clear enough to see the koi and tadpoles from above.
  const pond = new T.Mesh(
    new T.BufferGeometry(),
    new T.ShaderMaterial({
      uniforms: { ...common, ...sky },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader:
        water +
        skyShader +
        `
      varying vec3 world;
      void main(){
        vec2 p=world.xz*2.6;
        vec2 slope=(vec2(skyNoise(p+time*.4),skyNoise(p.yx-time*.35+5.))-.5)*.14;
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 view=normalize(world-cameraPosition);
        float mirror=.05+.75*pow(1.-max(0.,-dot(view,n)),4.);
        vec3 c=mix(vec3(.13,.36,.33)*light,openSky(reflect(view,n)),mirror);
        c+=light*sunGlow*pow(max(0.,dot(reflect(view,n),sunDir)),220.);
        gl_FragColor=vec4(c,mix(.34,.92,mirror));
      }`,
    }),
  );
  pond.position.y = POND_LEVEL;
  group.add(pond);

  const isle = { value: new T.Vector3() };
  const sea = new T.Mesh(
    new T.PlaneGeometry(2 * HORIZON, 2 * HORIZON).rotateX(-PI / 2),
    new T.ShaderMaterial({
      uniforms: { ...common, ...sky, isle },
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader:
        water +
        skyShader +
        `
      varying vec3 world;
      uniform vec3 isle;
      vec2 ripple(vec2 p,vec2 dir,float size,float pace){
        return dir*cos(dot(p,dir)*size+time*pace);
      }
      void main(){
        vec2 p=world.xz;
        float d=distance(world,cameraPosition);
        if(cameraPosition.y<0.){
          // The bright, rippling ceiling seen by a diver.
          float towardSun=max(0.,dot(normalize(world-cameraPosition),waterSun));
          float shine=rippleLight(world)*(.2+.6*towardSun)+.65*pow(towardSun,36.);
          vec3 c=mix(vec3(.55,.86,.97),vec3(1.),min(1.,.25+shine))*waterLight();
          gl_FragColor=vec4(c,min(.85,.3+.5*shine)*exp(-.012*d*d)*shallows());
          return;
        }
        vec2 slope=ripple(p,vec2(.8,.6),.9,1.3)*.05+ripple(p,vec2(-.5,.87),1.7,1.9)*.045
          +ripple(p,vec2(.97,-.26),3.1,2.6)*.04+ripple(p,vec2(-.2,-.98),5.3,3.4)*.035;
        slope+=(vec2(skyNoise(p*2.3+time*.6),skyNoise(p*2.3-time*.5+9.))-.5)*.16;
        slope*=exp(-.012*d);
        vec3 n=normalize(vec3(-slope.x,1.,-slope.y));
        vec3 view=normalize(world-cameraPosition);
        float facing=max(0.,-dot(view,n));
        float mirror=.04+.8*pow(1.-facing,4.);
        // The island's own coastline sets the colour of the shallows.
        vec2 off=p-isle.xy;
        float a=atan(off.y,off.x);
        float r=length(off)/(1.+.05*sin(3.*a+isle.z)+.03*sin(5.*a+2.*isle.z));
        float depth=smoothstep(${SHORE.toFixed(1)},${(RIM + 7).toFixed(1)},r);
        vec3 body=mix(vec3(.36,.84,.80),vec3(.03,.36,.55),sqrt(depth));
        body*=(.86+.7*sunGlow*dot(n.xz,sunDir.xz))*mix(vec3(1.),light,.85);
        vec3 c=mix(body,openSky(reflect(view,n)),mirror);
        float glint=pow(max(0.,dot(reflect(view,n),sunDir)),260.);
        c+=light*sunGlow*glint*1.1;
        float wash=${SHORE.toFixed(1)}+.35+.25*sin(time*.8)+.3*skyNoise(p*1.4+time*.2);
        float foam=1.-smoothstep(.0,.34,abs(r-wash));
        foam=max(foam,(1.-smoothstep(.0,.2,abs(r-wash-.9)))*.6*skyNoise(p*5.));
        c=mix(c,vec3(.95,1.,1.)*light,foam*.8);
        c=mix(c,skyLow,1.-exp(-.0000055*d*d));
        // Clear enough beside the beach to see what crawls on the sand.
        float clear=1.-smoothstep(${(RIM - 0.3).toFixed(1)},${(RIM + 0.3).toFixed(1)},r);
        gl_FragColor=vec4(c,1.-.6*clear*(1.-foam*.8));
      }`,
    }),
  );
  sea.frustumCulled = false;
  sea.renderOrder = -2;
  scene.add(sea);

  let shown;
  return (camera, hide, above) => {
    const { x, y, z } = camera.position;
    const island = nearestIsland(x, z);
    const away = Math.hypot(x - island.x, z - island.z);
    sea.visible = !hide && y > -12;
    sea.position.set(x, 0, z);
    group.visible = sea.visible && away < (above ? HORIZON : UNDERWATER_ISLAND_RANGE);
    if (shown === island.key || !sea.visible) return;
    isle.value.set(island.x, island.z, island.seed);
    if (!group.visible) return;
    shown = island.key;
    for (const [mesh, make] of [
      [ground, terrain],
      [greenery, plants],
      ...(island.pond ? [[pond, pondSurface]] : []),
    ]) {
      mesh.geometry.dispose();
      mesh.geometry = make(island);
    }
    pond.visible = island.pond;
    group.position.set(island.x, 0, island.z);
  };
}
