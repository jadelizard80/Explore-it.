import { patchAt, spacing, coralColumns } from "./coral.js";
import * as T from "three";
import { avoidIsland, onIsland, surfaceHeight } from "./islands.js";
import { insideMeadow } from "./meadows.js";
import { insideForest } from "./kelpForests.js";
import { carve, rockWidth } from "./carvedRock.js";
import { FLOOR_Y, MUD_Y, restInDeep } from "./deepTrench.js";

export { rockWidth };

export const SAND_Y = -8.05,
  CEILING_Y = -12,
  MOUTH = 4;
// Room that the submarine needs above the sand. Every other margin follows
// from it, so a smaller body fits into smaller places.
const DIVER = 0.8;
const passage = (body) => MOUTH - 0.5625 * body;
export const PASSAGE = passage(DIVER);
const grid = 48,
  firstZ = -10;
export const TRENCH_HALF = 12;

// One stable, offset shaft per cell. Even at a cell boundary the old
// mouth is beyond both the floor's fade distance and sonar range.
export function caveAt(x, z) {
  const i = Math.round(x / grid),
    j = Math.round((z - firstZ) / grid);
  return {
    half: 0,
    x: i * grid + 2.5 * Math.sin(i * 54 + j * 23),
    z: firstZ + j * grid + 2.5 * Math.sin(i * 17 - j * 84),
  };
}

// The trenches run east-west halfway between the existing cave rows.
// Two ends can be in sight at once near the gap between trenches.
function trenchAt(i, z) {
  const row = firstZ - grid / 2;
  return {
    x: i * grid,
    z: row + grid * Math.round((z - row) / grid),
    half: TRENCH_HALF,
  };
}

export function nearbyOpenings(x, z) {
  const i = Math.floor(x / grid);
  return [caveAt(x, z), trenchAt(i, z), trenchAt(i + 1, z)];
}

function axisX(c, x) {
  return T.MathUtils.clamp(x, c.x - c.half, c.x + c.half);
}

export function axisDistance(c, x, z) {
  return Math.hypot(x - axisX(c, x), z - c.z);
}

export function nearestOpening(x, z) {
  const cave = caveAt(x, z),
    trench = trenchAt(Math.round(x / grid), z);
  return axisDistance(cave, x, z) < axisDistance(trench, x, z) ? cave : trench;
}

export function caveDistance(x, z) {
  return axisDistance(nearestOpening(x, z), x, z);
}

// Shared by the renderer, shelter-seeking animals and diver collision.
export const ledgeSpacing = 30;
export function ledgeAt(i, j) {
  const phase = i * 13.83 + j * 24.36;
  const x = i * ledgeSpacing - 1.21 + 0.86 * Math.sin(phase);
  let z = j * ledgeSpacing - 4.54 + 0.7 * Math.sin(phase * 3.14);
  const opening = nearestOpening(x, z);
  if (axisDistance(opening, x, z) < MOUTH + 1.6)
    z = opening.z + (z < opening.z ? -1 : 1) * (MOUTH + 1.6);
  return {
    x,
    z,
    angle: 1.1 * Math.sin(phase * 3.86),
    scale: 1 + 0.14 * Math.sin(phase * 2.14),
  };
}
export function localLedge(x, z) {
  return ledgeAt(
    Math.round((x + 1.21) / ledgeSpacing),
    Math.round((z + 4.54) / ledgeSpacing),
  );
}

// Smaller shelter beside each ledge. Use the same site for the rock mesh,
// diver collision and the prawns' escape route.
const prawnRocks = new Map();
export function prawnLedge(ledge) {
  const key = ledge.x + "," + ledge.z;
  if (prawnRocks.has(key)) return prawnRocks.get(key);
  let rock;
  for (const offset of [5.4, -5.4, 3.6, -3.6]) {
    const x = ledge.x + offset * Math.cos(ledge.angle);
    const z = ledge.z - offset * Math.sin(ledge.angle);
    const boulder = localBoulder(x, z);
    if (
      caveDistance(x, z) < MOUTH + 1.2 ||
      onIsland(x, z, 1) ||
      (boulder &&
        Math.hypot(x - boulder.x, z - boulder.z) < boulder.radius + 1.3)
    )
      continue;
    rock = { x, z, angle: ledge.angle, scale: 0.78 };
    break;
  }
  if (prawnRocks.size >= 64) prawnRocks.clear();
  prawnRocks.set(key, rock);
  return rock;
}

// The gap below a ledge's cap, and the two stones that carry it: middle, half
// width and half depth. See ledgeGeometry() in shelters.js.
const CAP = 0.265;
const supports = [
  [-0.68, -0.06, 0.36, 0.58],
  [0.66, -0.12, 0.38, 0.55],
];

// Sweep in the ledge's local coordinates so even a sprint hits the near
// side. Keep the tangential part of the step for sliding around the rock.
function avoidLedge(p, x, y, z, body) {
  const top = SAND_Y + 0.75 + 0.5375 * body;
  if (y >= top || y < SAND_Y) return p.set(x, y, z);
  const ledge = localLedge(x, z);
  const small = prawnLedge(ledge);
  const rock =
    small && Math.hypot(x - small.x, z - small.z) < 1.5 ? small : ledge;
  const c = Math.cos(rock.angle),
    s = Math.sin(rock.angle);
  const margin = 0.2625 * body;
  const w = 1.14 * rock.scale + margin,
    d = 0.81 * rock.scale + margin;
  const u = ((x - rock.x) * c - (z - rock.z) * s) / w;
  const v = ((x - rock.x) * s + (z - rock.z) * c) / d;
  if (p.y >= top) return p.set(x, u * u + v * v < 1 ? top : y, z);
  // Small animals fit through the gap below the cap, between its two stones.
  const low = SAND_Y + CAP - body;
  if (p.y <= low) {
    if (u * u + v * v < 1) y = Math.min(y, low);
    let a = (x - rock.x) * c - (z - rock.z) * s,
      b = (x - rock.x) * s + (z - rock.z) * c;
    for (const [side, depth, wide, long] of supports) {
      const m = (a - side * rock.scale) / (wide * rock.scale + body),
        n = (b - depth * rock.scale) / (long * rock.scale + body);
      const r = Math.hypot(m, n);
      if (r >= 1 || !r) continue;
      a = side * rock.scale + (m / r) * (wide * rock.scale + body);
      b = depth * rock.scale + (n / r) * (long * rock.scale + body);
    }
    return p.set(rock.x + a * c + b * s, y, rock.z - a * s + b * c);
  }
  const du = ((x - p.x) * c - (z - p.z) * s) / w;
  const dv = ((x - p.x) * s + (z - p.z) * c) / d;
  const a = du * du + dv * dv;
  const b = (u - du) * du + (v - dv) * dv;
  const det = b * b - a * ((u - du) ** 2 + (v - dv) ** 2 - 1);
  if (a > 0 && b < 0 && det > 0) {
    const hit = Math.max(0, (-b - Math.sqrt(det)) / a);
    if (hit < 1) {
      const nx = u - du * (1 - hit),
        nz = v - dv * (1 - hit);
      const push = 1 - u * nx - v * nz;
      x += push * (nx * w * c + nz * d * s);
      z += push * (nz * d * c - nx * w * s);
    }
  }
  p.set(x, y, z);
}

// Tall split boulders share one layout across rendering, navigation and cover.
// Allow 30 m of open water between the widest rocks, including their
// uneven surfaces (0.35 m per side) and up to 1 m of placement jitter.
export const boulderSpacing = 40;
export function boulderAt(i, j) {
  const seed = i * 43.29 + j * 17.15;
  const x = i * boulderSpacing - 8.6 + Math.sin(seed);
  const z = j * boulderSpacing - 10.4 + Math.sin(seed * 3.8);
  const radius = 3.02 + 0.53 * Math.sin(seed * 2.7);
  const height = 5.95 + 0.85 * Math.sin(seed * 6.1);
  const ledge = localLedge(x, z);
  if (
    onIsland(x, z, radius + 1.1) ||
    insideMeadow(x, z) > -radius ||
    caveDistance(x, z) < MOUTH + radius + 1.1 ||
    Math.hypot(ledge.x - x, ledge.z - z) < radius + 2
  )
    return null;
  return { x, z, radius, height, seed };
}
// Fish in a school repeatedly query the same few cells.
const nearbyRocks = new Map();
export function localBoulder(x, z) {
  const i = Math.round((x + 8.6) / boulderSpacing),
    j = Math.round((z + 10.4) / boulderSpacing);
  const key = i + "," + j;
  if (!nearbyRocks.has(key)) {
    if (nearbyRocks.size >= 32) nearbyRocks.clear();
    nearbyRocks.set(key, boulderAt(i, j));
  }
  return nearbyRocks.get(key);
}
// Follow the carved surface, so a small body can swim into the cracks.
const SMALL = 0.3;
const before = new T.Vector3(),
  normal = new T.Vector3();
function slideOnRock(p, rock, body) {
  const top = SAND_Y + rock.height;
  // How far a point is from the surface, measured outwards from the middle.
  const outside = (x, y, z) => {
    const d = Math.hypot(x - rock.x, z - rock.z);
    if (y >= top) return Math.max(d, y - top);
    const t = Math.max(0, (y - SAND_Y) / rock.height);
    let a = Math.atan2(z - rock.z, x - rock.x);
    if (a < 0) a += 2 * Math.PI;
    return d - carve(rock, a, t)[0];
  };
  const e = 0.01;
  for (let k = 0; k < 5; k++) {
    const gap = outside(p.x, p.y, p.z);
    if (gap > 8 * body) return;
    normal
      .set(
        outside(p.x + e, p.y, p.z) - gap,
        outside(p.x, p.y + e, p.z) - gap,
        outside(p.x, p.y, p.z + e) - gap,
      )
      .divideScalar(e);
    const steep = normal.length() || 1;
    const push = body - gap / steep;
    if (push <= 0.05 * body) return;
    p.addScaledVector(normal, Math.min(push, 2 * body) / steep);
    p.y = Math.max(p.y, SAND_Y + body);
  }
  // Both walls of a narrow crack push back. Stay where there was room.
  if (outside(p.x, p.y, p.z) < 0.3 * body) p.copy(before);
}
function avoidBoulder(startY, p, body) {
  if (p.y < SAND_Y) return;
  const rock = localBoulder(p.x, p.z);
  if (!rock) return;
  if (body < SMALL) return slideOnRock(p, rock, body);
  const margin = 0.6875 * body;
  const dx = p.x - rock.x,
    dz = p.z - rock.z;
  const distance = Math.hypot(dx, dz);
  if (distance > rock.radius + margin) return;
  // The narrow slits fit small fish only. Slide along the curved face or
  // land on the crown when descending, even on a large mouse-wheel step.
  const edge = T.MathUtils.clamp((distance - margin) / rock.radius, 0, 1);
  const top = SAND_Y + 0.32 + rock.height * Math.cbrt(1 - edge ** (1 / 0.36));
  if (p.y >= top) return;
  if (startY >= top || distance < 0.001) {
    p.y = top;
    return;
  }
  const r = rockWidth(rock, (p.y - SAND_Y - 0.32) / rock.height) + margin;
  p.x = rock.x + (dx * r) / distance;
  p.z = rock.z + (dz * r) / distance;
}
export function hasCoral(patch) {
  return (
    caveDistance(patch.x, patch.z) > MOUTH + patch.width * 0.5 &&
    !onIsland(patch.x, patch.z, patch.width * 0.5) &&
    insideMeadow(patch.x, patch.z) < -patch.width * 0.5 &&
    insideForest(patch.x, patch.z) < -patch.width * 0.5
  );
}

const coralCache = new Map();
function localCoral(px, pz) {
  // All branches of a patch lie within its six-metre grid cell.
  const x = Math.floor(px / spacing),
    z = Math.floor(pz / spacing);
  const key = x + "," + z;
  if (!coralCache.has(key)) {
    if (coralCache.size >= 32) coralCache.clear();
    const patch = patchAt(x, z);
    coralCache.set(key, hasCoral(patch) ? coralColumns(patch, SAND_Y) : []);
  }
  return coralCache.get(key);
}
export function nearCoral(x, z, margin) {
  return localCoral(x, z).some(
    (col) => Math.hypot(x - col.x, z - col.z) < col.radius + margin,
  );
}
// The columns already include the room that the submarine needs.
function avoidCoral(p, startY, body) {
  const spare = 0.25 * (DIVER - Math.min(body, DIVER));
  if (p.y < SAND_Y || p.y > SAND_Y + 2.2) return;
  const columns = localCoral(p.x, p.z);
  for (const col of columns) {
    const top = col.top - spare,
      radius = col.radius - spare;
    if (p.y >= top) continue;
    const dx = p.x - col.x,
      dz = p.z - col.z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= radius ** 2) continue;
    if (startY >= top) {
      p.y = top;
    } else {
      const d = Math.sqrt(d2);
      p.x = col.x + radius * (d ? dx / d : 1);
      p.z = col.z + radius * (d ? dz / d : 0);
    }
  }
}

// "body" is the room around the eyes, in metres. It is smaller while the player
// is a small animal.
export function moveDiver(p, dx, dy, dz, body = DIVER) {
  // Subdivide fast horizontal motion so a sprint cannot skip a narrow branch.
  let steps = 1;
  if (p.y >= SAND_Y + body) {
    const small = body < SMALL;
    const distance = Math.hypot(dx, small ? dy : 0, dz);
    const longest = small ? Math.max(0.02, 0.3 * body) : 0.15;
    while (distance / steps > longest) steps *= 2;
  }
  for (let i = 0; i < steps; i++)
    moveStep(p, dx / steps, dy / steps, dz / steps, body);
}
// Under a ledge or inside a crack, where nothing big can follow. Returns the
// name of the place, or null.
export function underCover(p, body) {
  if (body >= SMALL || p.y < SAND_Y) return null;
  const ledge = localLedge(p.x, p.z),
    small = prawnLedge(ledge);
  if (p.y <= SAND_Y + CAP)
    for (const rock of [ledge, small])
      if (rock && Math.hypot(p.x - rock.x, p.z - rock.z) < 0.62 * rock.scale)
        return "Under a rock";
  const rock = localBoulder(p.x, p.z);
  const t = rock && (p.y - SAND_Y) / rock.height;
  return rock &&
    t < 0.85 &&
    Math.hypot(p.x - rock.x, p.z - rock.z) < rockWidth(rock, t) - 0.45
    ? "In a crack"
    : null;
}
function moveStep(p, dx, dy, dz, body) {
  before.copy(p);
  const startY = p.y;
  const top = SAND_Y + body,
    bottom = CEILING_Y - body,
    PASSAGE = passage(body);
  let x = p.x + dx,
    z = p.z + dz;
  const ceiling = surfaceHeight(x, z);
  // Afloat or on land, the submarine follows the ground until it dives.
  const surfaced = dy >= 0 && p.y > surfaceHeight(p.x, p.z) - 0.01;
  let y = surfaced ? ceiling : T.MathUtils.clamp(p.y + dy, FLOOR_Y + body, ceiling);
  // Resolve horizontal motion first so a diver can slide along the wall
  // without being snapped to either end of the shaft.
  if (p.y < top && p.y > bottom) {
    const c = nearestOpening(p.x, p.z);
    const center = axisX(c, x);
    const d = axisDistance(c, x, z);
    if (d > PASSAGE) {
      x = center + ((x - center) * PASSAGE) / d;
      z = c.z + ((z - c.z) * PASSAGE) / d;
    }
  } else if (caveDistance(x, z) > PASSAGE) {
    y = p.y >= top ? Math.max(top, y) : Math.min(bottom, y);
  }
  if (y < MUD_Y + body) return restInDeep(p.set(x, y, z), startY, body);
  avoidLedge(p, x, y, z, body);
  avoidBoulder(startY, p, body);
  avoidCoral(p, startY, body);
  avoidIsland(p, SAND_Y, 0.6875 * body);
}

// Build a faceted rock lining with flared lips on both sides of the shelf.
function lining(half) {
  const vertices = [],
    indices = [],
    path = [];
  // Two semicircles connected by evenly tessellated straight walls.
  for (const sign of [1, -1]) {
    for (let i = 0; i < 32; i++) {
      const a = (i / 32 - 0.5) * Math.PI;
      path.push([sign * half, sign * Math.cos(a), sign * Math.sin(a)]);
    }
    for (let x = half; x > -half; x--) path.push([sign * x, 0, sign]);
  }
  const count = path.length;
  const rings = [
    [SAND_Y, 4.85],
    [SAND_Y + 0.23, 4.21],
    [SAND_Y, MOUTH],
    [-8.6, 4.2],
    [-9, 4.05],
    [-9.8, 4.42],
    [-10.2, 4.1],
    [-10.7, 4.3],
    [-11.3, 4.04],
    [CEILING_Y, MOUTH],
    [CEILING_Y - 0.2, 4.3],
    [CEILING_Y, 4.9],
  ];
  rings.forEach(([y, r], row) => {
    for (let i = 0; i < count; i++) {
      const [offset, dx, dz] = path[i];
      const a = (i * Math.PI * 2) / count;
      const rough =
        r === MOUTH
          ? 0
          : Math.sin(i * 47 + row * 15) * 0.15 + Math.sin(7 * a) * 0.1;
      const radius = r + rough;
      vertices.push(offset + radius * dx, y + rough * 0.68, radius * dz);
      if (!row) continue;
      const k = row * count + i,
        n = row * count + ((i + 1) % count);
      indices.push(k, n, k - count, n, n - count, k - count);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  return geometry;
}

// Each opening stores its center in xy and half the straight length in z.
export const openingShader = `
uniform vec3 openings[3];
float openingDistance(vec2 point) {
  float d=1e6;
  for(int i=0;i<3;i++) {
    vec2 delta=point-openings[i].xy;
    delta.x=max(0.,abs(delta.x)-openings[i].z);
    d=min(d,length(delta));
  }
  return d;
}`;

export function createCaves(scene, common, water, sand, openings, denCenters) {
  const material = new T.ShaderMaterial({
    uniforms: { ...common, sand: { value: sand } },
    side: T.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    vertexShader: `
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:
      water +
      `
      uniform sampler2D sand;
      varying vec3 world;
      void main(){
        float d=distance(cameraPosition,world);
        if(d>15.) discard;
        vec3 n=normalize(cross(dFdx(world),dFdy(world)));
        vec2 uv=world.xz*.42+world.y*vec2(.17,.44);
        vec3 rock=texture2D(sand,uv).rgb;
        float sun=smoothstep(-11.8,-7.8,world.y);
        float facet=.6+.4*dot(n,waterSun);
        vec3 color=rock*mix(vec3(.05,.16,.27),vec3(.39,.69,.75),sun)*facet;
        color+=vec3(.01,.28,.31)*sun*rippleLight(world);
        color+=vec3(.0,.33,.36)*smoothstep(.72,.9,rock.g)*(1.-sun);
        vec3 lit=mix(color,waterHaze(vec3(.01,.46,.64)),smoothstep(10.,15.,d));
        vec3 dim=vec3(.005,.051,.145)+rock*vec3(.014,.065,.108)*facet;
        gl_FragColor=vec4(mix(lit,dim,deep)*light,1.-smoothstep(10.,15.,d));
      }`,
  });
  const group = new T.Group();
  const trench = lining(TRENCH_HALF);
  const walls = [lining(0), trench, trench].map(
    (geo) => new T.Mesh(geo, material),
  );
  group.add(...walls);
  // Both faces and the sand shader use the same cutouts.
  const shelf = new T.PlaneGeometry(100, 100);
  const depthOnly = new T.ShaderMaterial({
    colorWrite: false,
    uniforms: { openings, denCenters: { value: denCenters } },
    vertexShader: `varying vec2 hit;
    void main(){
      vec4 world=modelMatrix*vec4(position,1.);
      hit=world.xz;
      gl_Position=projectionMatrix*viewMatrix*world;
    }`,
    fragmentShader:
      openingShader +
      `
    uniform vec2 denCenters[9];
    varying vec2 hit;
    void main(){
      for(int i=0;i<9;i++){
        vec2 delta = hit - denCenters[i];
        if(dot(delta,delta)<.0256) discard;
      }
      if(openingDistance(hit)<${MOUTH.toFixed(2)}) discard;
      gl_FragColor=vec4(0.);
    }`,
  });
  const faces = [SAND_Y, CEILING_Y].map((y) => {
    const face = new T.Mesh(shelf, depthOnly);
    face.rotation.x = ((y === SAND_Y ? -1 : 1) * Math.PI) / 2;
    face.position.y = y;
    face.renderOrder = -998;
    group.add(face);
    return face;
  });
  scene.add(group);
  return (player, hide) => {
    group.visible = !hide;
    if (hide) return;
    nearbyOpenings(player.x, player.z).forEach((c, i) => {
      openings.value[i].set(c.x, c.z, c.half);
      walls[i].position.set(c.x, 0, c.z);
      walls[i].visible = axisDistance(c, player.x, player.z) < 20;
    });
    for (const face of faces) {
      face.position.x = player.x;
      face.position.z = player.z;
    }
  };
}
