import {
  Mesh,
  MathUtils,
  Matrix4,
  Quaternion,
  Raycaster,
  Vector3,
} from "three";
import { balance } from "../config/balance.js";
import {
  BARNACLE,
  HARD_CLAM,
  MANILA,
  MUSSEL,
  clamFloor,
  clearSand,
} from "../data/bivalves.js";
import {
  SAND_Y,
  boulderAt,
  boulderSpacing,
  ledgeAt,
  ledgeSpacing,
} from "../world/caves.js";
import { rockPoint } from "../world/boulders.js";
import { FIRST_STAR, isStar, stars } from "./stars.js";
import { feed, feedingAt, seabedStar, starfishRoute } from "./feeding.js";
import { ledgeGeometry } from "../world/shelters.js";

const { seabed } = balance;
const { sin, cos, PI } = Math;
const up = new Vector3(0, 1, 0);
const fract = (n) => n - Math.floor(n);
const hash = (i, j, k = 0) =>
  fract(sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453);

// One clam cluster per grid cell. Step outwards until the sand is clear of
// caves, trenches, coral and rocks.
export function clusterAt(i, j) {
  const x = i * seabed.clamSpacing - 4.4,
    z = j * seabed.clamSpacing - 6.2;
  for (let k = 0; k < 90; k++) {
    const r = 0.62 * Math.sqrt(k),
      a = k * 2.4 + hash(i, j) * 6;
    const site = { x: x + r * cos(a), z: z + r * sin(a), i, j };
    if (clamSpots(site).length === seabed.clamsPerCluster) return site;
  }
  return null;
}
function clamSpots({ x, z, i, j }) {
  const spots = [];
  const count = seabed.clamsPerCluster;
  // Pack them closely in a loose ring, with wider rings for larger clusters.
  for (let k = 0; k < count; k++) {
    const ring = Math.floor(k / 6);
    const a = (k / Math.min(count, 6)) * 2 * PI + hash(i, j, k + 1) * 0.5;
    const r = 0.52 + 0.55 * ring + 0.12 * hash(i, j, k + 20);
    const position = new Vector3(x + r * cos(a), clamFloor, z + r * sin(a));
    if (clearSand(position.x, position.z)) spots.push({ position });
  }
  return spots;
}

// Turn a surface point into a pose. Mussels stand on their pointed end and
// barnacles sit flat against the rock.
function attach(f, point, normal, twist) {
  if (f.i === BARNACLE)
    return {
      position: point,
      quaternion: new Quaternion().setFromUnitVectors(up, normal),
    };
  const side = new Vector3()
    .crossVectors(normal, Math.abs(normal.y) > 0.9 ? new Vector3(1, 0, 0) : up)
    .normalize()
    .applyAxisAngle(normal, twist);
  const out = normal.clone().addScaledVector(side, 0.55).normalize();
  const x = new Vector3().crossVectors(out, side).normalize();
  const y = new Vector3().crossVectors(x, out).normalize();
  // The model's shell grows along its negative z axis.
  const basis = new Matrix4().makeBasis(x, y, out.clone().negate());
  return {
    normal,
    position: point.clone().addScaledVector(out, 0.4 * f.size),
    quaternion: new Quaternion().setFromRotationMatrix(basis),
  };
}

export function boulderSpots(rock, members) {
  return members.map((f, k) => {
    // Three patches, halfway between the cracks where fish hide.
    const patch = k % 3,
      n = Math.floor(k / 3);
    const a =
      rock.seed + patch * 2.094 + 1.9 + (n % 2 ? 0.065 : -0.065) + 0.02 * n;
    const t = 0.15 + 0.052 * Math.floor(n / 2) + 0.012 * (n % 2);
    const at = (a, t) => new Vector3(...rockPoint(rock, a, t));
    const point = at(a, t);
    const normal = at(a, t + 0.01)
      .sub(at(a, t - 0.01))
      .cross(at(a + 0.01, t).sub(at(a - 0.01, t)))
      .normalize();
    return attach(f, point, normal, k * 1.7);
  });
}

// The three stars share the sand in front of every ledge, one of each.
function starSpot(rock, n) {
  const [x, , z] = stars[n].spawn;
  const home = ledgeAt(0, 0);
  const offset = new Vector3(x - home.x, 0, z - home.z);
  const position = new Vector3();
  for (let turn = 0; turn < 12; turn++) {
    position.set(rock.x, seabedStar, rock.z).add(offset);
    if (clearSand(position.x, position.z)) break;
    offset.applyAxisAngle(up, PI / 6);
  }
  return { position };
}
let ledge;
const cast = new Raycaster();
export function ledgeSpots(rock, members) {
  ledge ??= new Mesh(ledgeGeometry());
  let mussels = 0,
    barnacles = 0;
  const base = new Vector3(rock.x, SAND_Y + 0.009, rock.z);
  return members.map((f, k) => {
    if (isStar(f.i)) return starSpot(rock, f.i - FIRST_STAR);
    const mussel = f.i === MUSSEL;
    const n = mussel ? mussels++ : barnacles++;
    const top = !mussel && n % 3 > 0;
    // Mussels line one edge of the cap. Barnacles spread over it.
    const a = mussel ? PI / 2 + 0.7 - 0.36 * n : n * 2.4 + 0.5;
    const from = top
      ? new Vector3((0.3 + 0.09 * n) * cos(a), 3, 0.42 * sin(a))
      : new Vector3(3 * cos(a), 0.57, 3 * sin(a));
    const direction = top
      ? up.clone().negate()
      : new Vector3(0, 0.55, 0).sub(from).normalize();
    cast.set(from, direction);
    const hit = cast.intersectObject(ledge)[0];
    const normal = hit.face.normal.clone();
    if (normal.dot(direction) > 0) normal.negate();
    const point = hit.point.multiply(new Vector3(rock.scale, 0.92, rock.scale));
    point.applyAxisAngle(up, rock.angle).add(base);
    normal.applyAxisAngle(up, rock.angle);
    return attach(f, point, normal, k * 1.7);
  });
}

// Each group of animals moves on to the next site once its old one is far
// behind, so a small pool covers the whole seabed.
const kinds = {
  clams: {
    groups: 4,
    spacing: seabed.clamSpacing,
    at: clusterAt,
    spots: clamSpots,
    species: () =>
      Array.from({ length: seabed.clamsPerCluster }, (_, k) =>
        k % 2 ? MANILA : HARD_CLAM,
      ),
  },
  ledge: {
    groups: 2,
    spacing: ledgeSpacing,
    at: ledgeAt,
    spots: ledgeSpots,
    species: () => [
      ...rockSpecies(seabed.ledge),
      ...stars.map((_, n) => FIRST_STAR + n),
    ],
  },
  boulder: {
    groups: 2,
    spacing: boulderSpacing,
    at: boulderAt,
    spots: boulderSpots,
    species: () => rockSpecies(seabed.boulder),
  },
};
function rockSpecies({ mussels, barnacles }) {
  return [...Array(mussels).fill(MUSSEL), ...Array(barnacles).fill(BARNACLE)];
}
const sizes = { [MUSSEL]: 0.3, [BARNACLE]: 0.19, [HARD_CLAM]: 0.38 };

// Add the animals to a new population. The first mussel and barnacle are the
// journal's own specimens, on the ledge beside the starting point.
export function colonize(list, create) {
  const journal = [MUSSEL, BARNACLE, ...stars.map((_, n) => FIRST_STAR + n)];
  list.colonies = [];
  for (const [kind, { groups, species }] of Object.entries(kinds)) {
    for (let g = 0; g < groups; g++) {
      const members = species().map((id, member) => {
        const size = isStar(id)
          ? stars[id - FIRST_STAR].spawn[3]
          : (sizes[id] ?? 0.34) * (0.86 + 0.28 * hash(g, member, id));
        let f;
        if (kind === "ledge" && journal.includes(id)) {
          journal.splice(journal.indexOf(id), 1);
          f = list[id];
          f.size = size;
        } else {
          f = create([0, clamFloor, 0, size], id);
          list.push(f);
        }
        f.colony = { kind, member };
        return f;
      });
      list.colonies.push({
        kind,
        members,
        site: null,
        mussels: members.filter((f) => f.i === MUSSEL),
        hunter: members.find((f) => f.i === FIRST_STAR),
      });
    }
  }
}

function nearestSites(kind, player) {
  const { spacing, at, groups } = kinds[kind];
  const i = Math.round(player.x / spacing),
    j = Math.round(player.z / spacing);
  const sites = [];
  for (let a = i - 2; a <= i + 2; a++)
    for (let b = j - 2; b <= j + 2; b++) {
      const site = at(a, b);
      if (site)
        sites.push({
          ...site,
          key: a + "," + b,
          distance: Math.hypot(site.x - player.x, site.z - player.z),
        });
    }
  return sites.sort((a, b) => a.distance - b.distance).slice(0, groups);
}

// Returns the starfish that finished a mussel on this frame.
export function settle(list, player, dt = 0) {
  let fed = null;
  const cell = Math.round(player.x / 3) + "," + Math.round(player.z / 3);
  if (list.colonyCell !== cell) {
    list.colonyCell = cell;
    for (const kind in kinds) {
      const groups = list.colonies.filter((g) => g.kind === kind);
      const sites = nearestSites(kind, player);
      const free = groups.filter(
        (g) => !sites.some((s) => s.key === g.site?.key),
      );
      for (const site of sites)
        if (!groups.some((g) => g.site?.key === site.key))
          moveGroup(free.shift(), site);
    }
  }
  for (const group of list.colonies) {
    const { kind, members, site } = group;
    const height = player.y - SAND_Y;
    const distance = site
      ? Math.hypot(site.x - player.x, height, site.z - player.z)
      : Infinity;
    // Ledges shrink into the haze from 11 to 16 m. Shrink with them.
    const onLedge = kind === "ledge";
    const fade =
      1 - MathUtils.smoothstep(distance, onLedge ? 11 : 14, onLedge ? 16 : 19);
    for (const f of members) {
      f.fade = fade;
      f.absent = fade < 0.1;
      if (!onLedge || !site || f.meal || isStar(f.i)) continue;
      f.position.set(
        site.x + (f.home.x - site.x) * fade,
        SAND_Y + (f.home.y - SAND_Y) * fade,
        site.z + (f.home.z - site.z) * fade,
      );
    }
    if (!group.hunter || !site) continue;
    const state = feedingAt(site.key);
    if (feed(state, dt, group.hunter, group.mussels, group.routes))
      fed = group.hunter;
    for (const k of state.eaten.keys())
      if (group.mussels[k]) group.mussels[k].absent = true;
  }
  return fed;
}
function moveGroup(group, site) {
  group.site = site;
  const spots = kinds[group.kind].spots(site, group.members);
  group.members.forEach((f, k) => {
    f.home.copy(spots[k].position);
    f.position.copy(f.home);
    f.pose = spots[k].quaternion;
    f.meal = null;
    f.hp = undefined;
    f.trail = 0;
    // The hunting starfish turns to climb. Brittle stars creep on the sand.
    if (f === group.hunter) f.pose = new Quaternion();
  });
  if (group.hunter)
    group.routes = group.mussels.map((mussel) =>
      starfishRoute(
        group.hunter.home,
        mussel.home,
        spots[group.members.indexOf(mussel)].normal,
      ),
    );
}
