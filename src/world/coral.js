import { Vector3 } from "three";
// Fixed grid in world space. Recycle the outer rows only beyond the fog.
export const spacing = 6;
function hash(x, z, seed) {
  const n = Math.sin(x * 153.48 + z * 71.17 + seed * 93.6) * 43758.5453;
  return n - Math.floor(n);
}
export function patchAt(x, z) {
  const width = 1.6 + hash(x, z, 1) * 1.76;
  return {
    x: spacing * (x + 0.4 + 0.2 * hash(x, z, 2)),
    z: spacing * (z + 0.32 + 0.36 * hash(x, z, 3)),
    width,
    angle: (hash(x, z, 4) - 0.5) * 0.76,
    atlas: Math.floor(hash(x, z, 5) * 4),
  };
}

export const coralShape = {
  center: 0.242,
  height: 0.665,
  flank: new Vector3(0.07, -0.072, -0.065),
  scale: 0.72,
};
export function coralBend(u, v) {
  return 0.13 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) + 0.06 * (1 - v);
}

// Top of each band in the four outcrops.webp silhouettes, measured from
// the top of the image. Low branches should not block open water above.
const tops = [
  [19, 12, 3, 2, 10, 9, 10, 14, 29, 37],
  [33, 20, 12, 5, 4, 6, 6, 11, 18, 35],
  [25, 13, 11, 3, 3, 8, 7, 7, 14, 35],
  [35, 18, 10, 2, 1, 1, 1, 5, 5, 16],
];

export function coralColumns(patch, sandY) {
  const { width, angle, atlas } = patch;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const columns = [];
  for (const side of [false, true]) {
    const scale = side ? coralShape.scale : 1;
    const top = tops[(atlas + Number(side)) % 4];
    for (let i = 0; i < top.length; i++) {
      const u = (i + 0.5) / top.length;
      const along = (u - 0.5) * scale;
      const bend = coralBend(u, 0.65) * scale;
      const x = side ? coralShape.flank.x + bend : along;
      const z = side ? coralShape.flank.z - along : bend;
      const height =
        coralShape.center +
        (side ? coralShape.flank.y : 0) +
        (0.5 - top[i] / 100) * coralShape.height * scale;
      columns.push({
        x: patch.x + width * (x * c + z * s),
        z: patch.z + width * (z * c - x * s),
        top: sandY + 0.01 + width * height + 0.21,
        radius: 0.2 + width * scale * 0.094,
      });
    }
  }
  return columns;
}

// Interpolate the visible crest, without the diver's collision padding.
export function coralCrest(patch, u, sandY, out) {
  const heights = tops[patch.atlas];
  const sample = Math.max(
    0,
    Math.min(heights.length - 1, u * heights.length - 0.5),
  );
  const i = Math.min(heights.length - 2, Math.floor(sample));
  const v =
    1 - (heights[i] + (heights[i + 1] - heights[i]) * (sample - i)) / 100;
  const x = u - 0.5,
    z = coralBend(u, v);
  const c = Math.cos(patch.angle),
    s = Math.sin(patch.angle);
  return out.set(
    patch.x + patch.width * (x * c + z * s),
    sandY +
      0.01 +
      patch.width * (coralShape.center + (v - 0.5) * coralShape.height),
    patch.z + patch.width * (z * c - x * s),
  );
}
