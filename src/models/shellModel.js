import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MANILA, MUSSEL, SCALLOP } from "../data/bivalves.js";

// All shells of a species share their geometry and materials. The dive uses a
// light version, and the catch screen swaps in the detailed one.
const cache = new Map();
function parts(id, fine) {
  const key = id + (fine ? "f" : "");
  if (!cache.has(key)) cache.set(key, buildValves(id, fine));
  return cache.get(key);
}
const materials = new Map();
function material(id) {
  if (!materials.has(id))
    materials.set(
      id,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: id === MUSSEL ? 0.26 : 0.48,
        metalness: id === MUSSEL ? 0.22 : 0.03,
      }),
    );
  return materials.get(id);
}
const lining = new T.MeshStandardMaterial({
  color: 0xffcc94,
  side: T.DoubleSide,
});
// The unequal ribbed ears widen from the beak to the ends of the hinge.
function scallopEars(mat) {
  const ears = new T.Group();
  for (const side of [-1, 1]) {
    const g = new T.PlaneGeometry(1, 1, 32, 12);
    const { position, uv } = g.attributes;
    const colors = [];
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      const rib = Math.cos(v * 32 + 2 * u);
      const width = side > 0 ? 0.24 : 0.207;
      const x = u * (width - 0.046 * Math.sin(Math.PI * v));
      const depth = (side > 0 ? 0.128 : 0.094) * v;
      position.setXYZ(i, side * x, 0.012 + 0.004 * rib * u, -depth + 0.008 * u);
      const c = new T.Color(side > 0 ? 0xffdfca : 0xc76860);
      c.multiplyScalar(0.76 + 0.11 * rib + 0.08 * Math.sin(77 * u));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    ears.add(new T.Mesh(g, mat));
  }
  return ears;
}
const heightOf = (id) => (id === SCALLOP ? 0.11 : id === MUSSEL ? 0.145 : 0.19);
const hingeOf = (id) => (id === SCALLOP ? 0.39 : id === MUSSEL ? 0.49 : 0.37);

export function makeShell(id) {
  const height = heightOf(id),
    hinge = hingeOf(id);
  const mat = material(id);
  const group = new T.Group();
  const meshes = parts(id, false).map(({ inner }) => {
    const mesh = new T.Mesh(undefined, inner ? lining : mat);
    mesh.position.set(0, height * 0.86, hinge);
    group.add(mesh);
    return mesh;
  });
  // Only the scallop opens. Its upper valve and lining turn on the hinge.
  const lid = new T.Group();
  if (id === SCALLOP) {
    lid.position.copy(meshes[0].position);
    group.add(lid);
    for (const mesh of meshes.slice(0, 2)) {
      mesh.position.set(0, 0, 0);
      lid.add(mesh);
    }
    lid.add(scallopEars(mat));
  }
  let detail;
  function setFine(fine) {
    if (detail === fine) return;
    detail = fine;
    parts(id, fine).forEach(({ geometry }, i) => {
      meshes[i].geometry = geometry;
    });
  }
  setFine(false);
  Object.assign(group.userData, {
    mat,
    lid,
    setFine,
    speed: { value: 0 },
    phase: { value: 0 },
  });
  return group;
}

// Each valve grows outwards from the hinge. Growth rings follow its
// outline, while the scallop's ribs radiate from the joint.
function buildValves(id, fine) {
  const scallop = id === SCALLOP,
    mussel = id === MUSSEL,
    manila = id === MANILA;
  const color = new T.Color(
    mussel ? 0x141f43 : scallop ? 0xb53532 : manila ? 0x643926 : 0x96837d,
  );
  const light = new T.Color(
    mussel ? 0x48669e : scallop ? 0xffe6d9 : manila ? 0xffdb95 : 0xffefd5,
  );
  const height = heightOf(id);
  const { sin, cos, PI, sqrt } = Math;
  // The scallop needs enough columns for its 19 ribs.
  const rows = fine ? (scallop ? 180 : 88) : 24,
    cols = scallop ? (fine ? 266 : 114) : fine ? 128 : 44;
  const valves = [];
  for (const side of [1, -1]) {
    const g = new T.PlaneGeometry(1, 1, cols, rows);
    const pos = g.attributes.position,
      colors = [];
    for (let j = 0; j <= rows; j++) {
      const u = j / rows;
      const r = 1 - (1 - u) ** 1.6;
      for (let k = 0; k <= cols; k++) {
        const v = k / cols;
        const angle = (v - 0.5) * (scallop ? 4.83 : PI);
        const rib = scallop ? -cos(38 * PI * v) : cos(86 * PI * v);
        const ring = sin((r * 28 + 1.3 * sin(8 * r)) * PI);
        if (scallop) {
          // Rays run from the beak to a rounded, gently fluted margin.
          const radius = 0.42 + 0.006 * rib + 0.002 * sin(127 * angle);
          const arc = 0.46 + radius * cos(angle);
          const dome =
            sqrt(4 * r * (1 - r)) * Math.pow(Math.max(0, sin(PI * v)), 0.46);
          const ridge = 0.0065 * rib + 0.0008 * cos(114 * PI * v) + 0.001 * ring;
          pos.setXYZ(
            j * (cols + 1) + k,
            r * radius * sin(angle),
            side * ((height + ridge) * dome + 0.004 * r),
            -r * arc,
          );
        } else {
          const arc = cos(angle);
          const edge = 1 + 0.008 * sin(12 * angle);
          const x =
            (mussel ? 0.25 : 0.49) *
            r *
            edge *
            sin(angle) *
            2 *
            arc *
            (mussel ? 0.52 + 0.51 * arc : 1);
          const z = -(mussel ? 0.99 : 0.78) * r * arc * cos(angle) * edge;
          const dome = sqrt(Math.max(0, 4 * r * (1 - r))) * arc;
          const ridge = manila ? 0.003 * rib : 0.002 * ring;
          const y = side * ((height + ridge) * dome + 0.006 * arc * r);
          pos.setXYZ(
            j * (cols + 1) + k,
            x + (mussel ? 0.09 * z * z : 0.035 * z),
            y,
            z,
          );
        }
        let tint = 0.5 + 0.085 * ring + 0.17 * sin(21 * r + angle);
        if (scallop) {
          // Broken rose bands and pale radial streaks like Aequipecten opercularis.
          const band = sin(
            35 * r + 0.54 * sin(7 * angle) + 0.27 * sin(21 * angle),
          );
          const spots =
            sin(67 * angle + 5 * sin(17 * r)) *
            cos(78 * r + 2 * sin(29 * angle));
          const rays =
            sin(12 * angle + 1.8 * sin(25 * r)) + 0.4 * cos(39 * angle);
          tint =
            0.11 +
            0.23 * r * r +
            0.155 * band +
            0.09 * spots +
            0.065 * rays +
            0.035 * rib +
            0.045 * ring +
            0.42 * v ** 3 +
            (side < 0 ? 0.32 : 0);
        }
        if (manila)
          tint =
            0.6 +
            0.13 * ring +
            0.1 * rib +
            0.31 * Math.tanh(4 * sin(19 * angle + 3 * sin(21 * r)));
        if (mussel)
          tint =
            0.34 +
            0.3 * sin(9 * angle + r * 5) +
            0.09 * ring +
            0.12 * cos(100 * r);
        const c = color.clone().lerp(light, T.MathUtils.clamp(tint, 0, 1));
        if (!scallop && r > 0.974)
          c.lerp(new T.Color(mussel ? 0x151527 : 0xffe9c4), 0.58);
        c.multiplyScalar(
          (side === 1 ? 1 : 0.66) * (0.95 + 0.05 * sin(971 * r + angle * 249)),
        );
        colors.push(c.r, c.g, c.b);
      }
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    valves.push({ geometry: g });
    // Inner nacre is visible when the scallop claps.
    if (scallop) {
      const inner = g.clone();
      const p = inner.attributes.position;
      for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.12);
      inner.computeVertexNormals();
      valves.push({ geometry: inner, inner: true });
    }
  }
  if (scallop) return valves;
  // Closed shells draw as a single mesh.
  return [{ geometry: mergeGeometries(valves.map((v) => v.geometry)) }];
}
