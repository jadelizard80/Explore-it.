import { isCrab, SARDINE, shellfish, species } from "../data/catalog.js";
import { hazards, MORAY, OCTOPUS } from "../gameplay/hazards.js";
import { isPredator } from "../animals/predators.js";
import { isBottomInvertebrate } from "../data/bivalves.js";
import * as T from "three";
import { skirtIsland } from "./islands.js";
import {
  boulderAt,
  boulderSpacing,
  localBoulder,
  localLedge,
  rockWidth,
  SAND_Y,
} from "./caves.js";
const { sin, cos, PI } = Math;
const { clamp } = T.MathUtils;
const smoothstep = (lo, hi, value) => T.MathUtils.smoothstep(value, lo, hi);
const slots = [0.35, 0.58, 0.24];

// Each split winds up the rock. Use the same centre line for the cut in
// the mesh and the route that a fish follows between its walls.
function angleAt(rock, k, t) {
  const a = rock.seed + k * 2.094;
  return (
    a +
    0.86 +
    0.18 * sin(8 * t + a) +
    0.052 * sin(31 * t + 2 * a) +
    0.36 * (t - 0.4) * cos(a)
  );
}
export function crackAt(rock, k) {
  const t = slots[k],
    a = angleAt(rock, k, t);
  const at = (r) =>
    new T.Vector3(
      rock.x + r * cos(a),
      SAND_Y + t * rock.height,
      rock.z + r * sin(a),
    );
  const width = rockWidth(rock, t);
  return { entrance: at(width + 1), inside: at(width - 1.12), angle: a };
}

// Use both the species length in cm and the individual model width in metres.
// Small variants of a large species must stay outside too, even in the sanctuary.
function canUseCrack(f) {
  const id = f.i;
  return (
    species[id] &&
    id !== SARDINE &&
    !isCrab(id) &&
    !shellfish(id) &&
    id !== MORAY &&
    id !== OCTOPUS &&
    !isBottomInvertebrate(id) &&
    !isPredator(id) &&
    !hazards[id] &&
    species[id][4] < 50 &&
    f.size <= 1
  );
}

export function hideInCrack(f, player, school, dt) {
  if (!canUseCrack(f)) return false;
  const p = f.position;
  f.crackRest = Math.max(0, (f.crackRest ?? 0) - dt);
  if (!f.crack) {
    if (f.arrival < 0.9 || f.crackRest || p.y < SAND_Y || p.y > -1)
      return false;
    const rock = localBoulder(p.x, p.z);
    if (!rock) return false;
    const dist = Math.hypot(p.x - rock.x, p.z - rock.z);
    if (dist > rock.radius + 4) return false;
    const scared = f.panic || p.distanceTo(player) < 5.5;
    let best = scared ? 3.5 : 1.5;
    for (let k = 0; k < slots.length; k++) {
      const spot = crackAt(rock, k);
      const d = p.distanceTo(spot.entrance);
      if (
        d > best ||
        school.some(
          (other) => other.crack?.inside.equals(spot.inside) && !other.meal,
        )
      )
        continue;
      best = d;
      f.crack = spot;
    }
    if (!f.crack) return false;
    f.crack.stage = "approach";
    f.crack.wait = 3 + Math.random() * 3;
    f.panic = f.wary = 0;
    f.returnTrip = f.passPoint = null;
  }
  const c = f.crack;
  if (c.stage === "hide") {
    f.speed = 0.025;
    c.wait -= dt;
    if (c.wait > 0) return true;
    c.stage = "leave";
  }
  const target = c.stage === "enter" ? c.inside : c.entrance;
  const delta = target.clone().sub(p);
  const turn = Math.atan2(delta.z, -delta.x) - f.heading;
  f.heading += clamp(Math.atan2(sin(turn), cos(turn)), -8 * dt, 8 * dt);
  f.incline = T.MathUtils.damp(
    f.incline,
    Math.atan2(delta.y, Math.hypot(delta.x, delta.z)),
    7,
    dt,
  );
  f.speed = c.stage === "leave" ? 0.92 : 2.45;
  const distance = delta.length(),
    step = Math.min(distance, f.speed * dt);
  if (distance > 0) p.addScaledVector(delta, step / distance);
  if (c.stage === "leave" && distance < 1) f.sheltered = false;
  if (step === distance) {
    if (c.stage === "approach") c.stage = "enter";
    else if (c.stage === "enter") {
      c.stage = "hide";
      f.sheltered = true;
    } else {
      f.crack = null;
      f.sheltered = false;
      f.crackRest = 12;
      f.decision = 0;
    }
  }
  return true;
}

export function skirtRock(f) {
  const p = f.position;
  if (p.y < SAND_Y || (f.crack && canUseCrack(f))) return;
  // The fish pivots around its midpoint. Reserve half its length in every
  // direction so a turn or a charge cannot put its head through the rock.
  const reach = f.size * 0.5;
  skirtIsland(p, reach);
  if (p.y > -1) return;
  const below = p.y - SAND_Y - reach;
  if (
    !(f.i === MORAY && f.refuge) &&
    below < 0.85 &&
    !isCrab(f.i) &&
    !shellfish(f.i) &&
    f.i !== OCTOPUS
  ) {
    const ledge = localLedge(p.x, p.z);
    pushOutside(f, ledge, 1.25 * ledge.scale + reach);
  }
  const rock = localBoulder(p.x, p.z);
  if (!rock || below > rock.height + 0.09) return;
  // Include the irregular ridges on the surface, ignoring all cutouts.
  const width = rockWidth(rock, (below - 0.09) / rock.height);
  pushOutside(f, rock, width + reach + 0.35);
}

function pushOutside(f, rock, edge) {
  const p = f.position;
  const dx = p.x - rock.x,
    dz = p.z - rock.z;
  if (dx * dx + dz * dz >= edge * edge) return;
  const a = Math.atan2(dz, dx);
  p.x = rock.x + edge * cos(a);
  p.z = rock.z + edge * sin(a);
  if (f.goal && !f.alert && !f.prey && !f.refuge) {
    const side = sin(f.heading + a) > 0 ? 1 : -1;
    f.goal.set(
      p.x + 2 * cos(a) - side * 4 * sin(a),
      p.y,
      p.z + 2 * sin(a) + side * 4 * cos(a),
    );
    f.decision = 3;
  }
}

// Radius, height above the sand and crack depth of the carved surface.
function carve(rock, a, t) {
  let split = 0;
  for (let k = 0; k < slots.length; k++) {
    const delta = a - angleAt(rock, k, t);
    const gap = Math.abs(Math.atan2(sin(delta), cos(delta)));
    const open = 1 - smoothstep(0.1, 0.45, Math.abs(t - slots[k]));
    split = Math.max(
      split,
      (1 - smoothstep(0.105, 0.216, gap)) * (0.065 + 0.935 * open),
    );
  }
  const q = rock.seed + a * 3;
  const rough =
    0.15 * sin(q + t * 4) +
    0.085 * cos(7 * a - 8 * t) +
    0.07 * sin(13 * a + t * 32) +
    0.044 * sin(37 * a + 45 * t);
  const r = Math.max(
    0,
    rockWidth(rock, t) + (rough - 1.85 * split) * (1 - smoothstep(0.78, 1, t)),
  );
  const y = t * rock.height + 0.085 * sin(a * 5 + 7 * t) * sin(t * PI);
  return [r, y, split];
}
// World position on a boulder, for animals that live on it.
export function rockPoint(rock, a, t) {
  // The mesh uses angles from 0 to a full turn.
  const [r, y] = carve(rock, a - 2 * PI * Math.floor(a / (2 * PI)), t);
  return [rock.x + r * cos(a), SAND_Y + y, rock.z + r * sin(a)];
}
function carvedRock(rock) {
  const vertices = [],
    indices = [],
    shade = [];
  const rows = 34,
    cols = 108;
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    for (let i = 0; i < cols; i++) {
      const a = (2 * PI * i) / cols;
      const [r, y, split] = carve(rock, a, t);
      vertices.push(r * cos(a), y - (j === 0 ? 0.28 : 0), r * sin(a));
      shade.push((1 - 0.91 * split) * (0.56 + 0.44 * smoothstep(0, 0.24, t)));
      if (!j) continue;
      const n = j * cols + i,
        m = j * cols + ((i + 1) % cols);
      indices.push(n - cols, n, m, m, m - cols, n - cols);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute("shade", new T.Float32BufferAttribute(shade, 1));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function createBoulders(scene, sand, common, water) {
  const group = new T.Group();
  scene.add(group);
  const material = new T.ShaderMaterial({
    transparent: true,
    uniforms: { ...common, sand: { value: sand } },
    vertexShader: `attribute float shade;varying float ao; varying vec3 world,n;
      void main(){ao=shade;n=normal;world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:
      water +
      `
    uniform sampler2D sand; varying float ao; varying vec3 world,n;
    float gritHash(vec2 p){
      vec3 seed=fract(p.xyx*vec3(.1031,.103,.0973));
      seed+=dot(seed,seed.yzx+33.33);
      return fract((seed.x+seed.y)*seed.z);
    }
    float stoneNoise(vec2 p){
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(gritHash(i),gritHash(i+vec2(1.,0.)),f.x),
        mix(gritHash(i+vec2(0.,1.)),gritHash(i+1.),f.x),f.y);
    }
    void main(){
      vec3 normal=normalize(n+.28*normalize(cross(dFdx(world),dFdy(world))));
      vec2 uv=vec2(world.x-world.z*.73,world.y+.21*world.x-.13*world.z);
      float grit=texture2D(sand,uv*.37).r;
      float mineral=texture2D(sand,uv*.12+grit*.04).r;
      float grain=stoneNoise(uv*5.)*.52+stoneNoise(uv*13.)*.28+stoneNoise(uv*41.)*.2;
      float strata=uv.y*2.7+grain*.42+sin(uv.x*3.)*.09;
      float beds=sin(strata*6.28);
      float veins=1.-smoothstep(0.,.085,abs(fract(strata)-.5));
      float sun=clamp(dot(normal,waterSun),0.,1.);
      vec3 rock=mix(vec3(.12,.22,.26),vec3(.53,.51,.39),smoothstep(.54,1.04,mineral+.09*beds+.46*(grain-.5)));
      rock=mix(rock,vec3(.36,.45,.21),smoothstep(.57,.9,normal.y+.33*(mineral-.5)));
      rock*= (.15+grit)*(.48+.72*sun)*ao*(.45+grain)*(1.-.29*veins);
      rock+=vec3(.12,.30,.27)*rippleLight(world)*ao*(.3+sun);
      float d=distance(cameraPosition,world);
      vec3 fog=mix(waterHaze(vec3(.014,.38,.62)),vec3(.008,.09,.2),deep);
      gl_FragColor=vec4(mix(rock*light,fog*light,1.-exp(-.003*d*d)),1.-smoothstep(15.,23.,d));
    }`,
  });
  const shadowMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 v;varying float fade;void main(){v=uv;vec4 p=modelViewMatrix*vec4(position,1.);fade=1.-smoothstep(10.,19.,length(p.xyz));gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 v;varying float fade;void main(){gl_FragColor=vec4(.005,.052,.076,.78*fade*(1.-smoothstep(.25,.5,length(v-.5))));}`,
  });
  const shadowGeo = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
  const active = new Map();
  let last;
  function update(camera, hide) {
    group.visible = !hide && camera.position.y > SAND_Y;
    if (!group.visible) return;
    const x = Math.round((camera.position.x + 8.6) / boulderSpacing),
      z = Math.round((camera.position.z + 10.4) / boulderSpacing);
    const key = x + "," + z;
    if (key === last) return;
    last = key;
    const keep = new Set();
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = z - 1; j <= z + 1; j++) {
        const id = i + "," + j,
          r = boulderAt(i, j);
        if (!r) continue;
        keep.add(id);
        if (active.has(id)) continue;
        const mesh = new T.Mesh(carvedRock(r), material);
        mesh.position.set(r.x, SAND_Y, r.z);
        mesh.renderOrder = -5;
        const shade = new T.Mesh(shadowGeo, shadowMat);
        shade.scale.setScalar(r.radius * 3.1);
        shade.position.y = 0.015;
        mesh.add(shade);
        group.add(mesh);
        active.set(id, mesh);
      }
    for (const [id, mesh] of active)
      if (!keep.has(id)) {
        group.remove(mesh);
        mesh.geometry.dispose();
        active.delete(id);
      }
  }
  const cast = new T.Raycaster();
  function netLimit(origin, dir, range) {
    if (!group.visible) return range;
    cast.set(origin, dir);
    cast.far = range;
    return cast.intersectObjects(group.children, false)[0]?.distance ?? range;
  }
  return { update, netLimit };
}
