import * as T from "three";

const { sin, cos } = Math;
function skin() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const gold = ctx.createRadialGradient(230, 256, 10, 256, 256, 260);
  gold.addColorStop(0, "#987044");
  gold.addColorStop(0.86, "#cba85e");
  gold.addColorStop(1, "#f3db9c");
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, 512, 512);
  let seed = 68;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 20000; i++) {
    ctx.fillStyle = i % 2 ? "#532f1215" : "#ffefce20";
    ctx.fillRect(random() * 512, random() * 512, 2, 2);
  }
  const spots = [];
  for (let i = 0; i < 135; i++) {
    const x = random() * 512,
      y = random() * 512,
      r = 3 + random() * 9;
    if (
      Math.hypot(x - 256, y - 256) > 229 ||
      spots.some(([a, b, s]) => Math.hypot(a - x, b - y) < r + s + 9)
    )
      continue;
    spots.push([x, y, r]);
    const blue = ctx.createRadialGradient(x, y, 0, x, y, r);
    blue.addColorStop(0, "#63efff");
    blue.addColorStop(0.66, "#079cf4");
    blue.addColorStop(0.9, "#144b86");
    blue.addColorStop(1, "#13374000");
    ctx.fillStyle = blue;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function stingray() {
  const root = new T.Group();
  const mat = new T.MeshStandardMaterial({ map: skin() });
  const gold = new T.MeshStandardMaterial({ color: 0xbe9958 });
  const black = new T.MeshStandardMaterial({
    color: 0x172328,
    roughness: 0.28,
  });
  function mesh(geometry, material) {
    const part = new T.Mesh(geometry, material);
    root.add(part);
    return part;
  }
  // Keep the central spine rigid. A wave travels down both flexible margins.
  const disc = new T.SphereGeometry(1, 64, 36);
  const { position, uv } = disc.attributes;
  const rest = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    const width = 0.34 * (1 - 0.13 * x - 0.32 * x * x);
    const h =
      y *
      (y > 0
        ? 0.014 + 0.052 * Math.exp(-9 * z * z - 2 * (x + 0.22) ** 2)
        : 0.026);
    position.setXYZ(i, 0.27 * x, h, width * z);
    uv.setXY(i, 0.5 + x * 0.5, 0.5 + z * 0.5);
    rest.push([h, z * z, x * 2.85]);
  }
  disc.clearGroups();
  const half = disc.index.count / 2;
  disc.addGroup(0, half, 0);
  disc.addGroup(half, half, 1);
  mesh(disc, [mat, new T.MeshStandardMaterial({ color: 0xffebcb })]);
  function oval(material, x, y, z, w, h, d) {
    const part = mesh(new T.SphereGeometry(1, 18, 12), material);
    part.position.set(x, y, z);
    part.scale.set(w, h, d);
  }
  for (const side of [-1, 1]) {
    oval(gold, -0.155, 0.039, side * 0.047, 0.041, 0.023, 0.022);
    oval(black, -0.166, 0.054, side * 0.049, 0.015, 0.009, 0.012);
    oval(black, -0.107, 0.051, side * 0.054, 0.018, 0.004, 0.009);
  }
  // Each ring follows the preceding ring's heading with a small delay.
  const segments = 30;
  const angles = new Float32Array(segments + 1);
  const tail = new T.CylinderGeometry(1, 1, 1, 10, segments, true);
  const points = tail.attributes.position;
  const rings = points.array.slice();
  mesh(tail, gold);
  const phase = { value: 0 },
    speed = { value: 3 };
  let previous;
  function animate(dt, heading) {
    const beat = phase.value;
    const strength = 0.059 + 0.022 * sin(beat * 0.27);
    for (let i = 0; i < rest.length; i++) {
      const [h, flex, delay] = rest[i];
      position.setY(i, h + flex * (strength * sin(beat - delay) - 0.009));
    }
    position.needsUpdate = true;
    disc.computeVertexNormals();
    const turn = heading - (previous ?? heading);
    previous = heading;
    let x = 0.155,
      z = 0;
    for (let j = 0; j <= segments; j++) {
      const u = j / segments;
      angles[j] =
        j && Math.abs(turn) < 0.3
          ? T.MathUtils.damp(angles[j] - turn, angles[j - 1], 20, dt)
          : 0;
      const angle = angles[j] + 0.12 * u * sin(0.58 * beat - 4 * u);
      const radius = 0.023 * (1 - u) ** 2 + 0.002;
      if (j) {
        x += (0.595 / segments) * cos(angle);
        z -= (0.595 / segments) * sin(angle);
      }
      for (let i = j * 11; i < (j + 1) * 11; i++) {
        const lateral = rings[3 * i] * radius;
        points.setXYZ(
          i,
          x + lateral * sin(angle),
          -0.038 * u +
            0.012 * sin(beat * 0.45 - 4 * u) * u -
            rings[3 * i + 2] * radius,
          z + lateral * cos(angle),
        );
      }
    }
    points.needsUpdate = true;
    tail.computeVertexNormals();
  }
  root.userData = { mat, phase, speed, animate };
  return root;
}
