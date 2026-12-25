// Shape of a shared burrow. The sand mesh and the animals both use it, so
// nobody passes through a wall. Distances run outwards along the digging lane.
// The lane points down the mound side; the tunnel slopes the other way.
export const LANE = Math.atan2(0.17, 0.44); // Heading of a shrimp facing out.
export const SQUASH = 0.87; // Openings are narrower across the lane.
// The pile starts where the shrimp's claws end and grows away from the burrow.
// "pile" goes from 0 to 1.
const PILE = 0.7;
export function moundOf(pile) {
  const growth = Math.cbrt(pile);
  return { x: PILE + 0.26 * growth, long: 0.26 * growth, high: 0.155 * growth, wide: 0.215 * growth };
}

// Radius, height, backwards shift and colour of each ring, from the bottom up.
export const rings = [
  [0, -0.55, 0.62, 0x06090b],
  [0.15, -0.5, 0.56, 0x090e11],
  [0.15, -0.28, 0.27, 0x0e1113],
  [0.15, -0.11, 0.075, 0x1d1b1b],
  [0.153, -0.02, 0, 0x37302a],
  [0.158, 0.018, 0, 0x40372b],
  [0.19, 0.066, 0, 0x67756f],
  [0.23, 0.073, 0, 0x9cc0be],
  [0.33, 0.024, 0, 0x7fabae],
  [0.45, 0.001, 0, 0x729ca5],
];
// The shrimp's traffic wears the rim down where its lane crosses it. The angle
// is measured from the lane.
export function wornRim(angle) {
  const off = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  const u = Math.min(1, Math.max(0, (off - 0.75) / 0.45));
  return 0.2 + 0.8 * u * u * (3 - 2 * u);
}

function track(points) {
  const at = [0];
  for (let i = 1; i < points.length; i++)
    at.push(
      at[i - 1] +
        Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    );
  return { points, at };
}
const flat = [3, 0];
// Floor of the tunnel, over the worn lip and down to the sand.
export const laneFloor = track([
  ...rings.slice(1).map(([r, y, shift]) => [r - shift, y > 0 ? y * wornRim(0) : y]),
  flat,
]);
// Gobies slip over the full rim and drop straight in.
export const rimFloor = track([
  [0.02, -0.5],
  [0.06, -0.09],
  ...rings.slice(5).map(([r, y]) => [r, y]),
  flat,
]);

function pointAt({ points, at }, s) {
  let i = 1;
  while (i < at.length - 1 && s > at[i]) i++;
  const u = (s - at[i - 1]) / (at[i] - at[i - 1]);
  const [a, b] = [points[i - 1], points[i]];
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
}
function heightAt({ points }, x) {
  let i = 1;
  while (i < points.length - 1 && x > points[i][0]) i++;
  const [a, b] = [points[i - 1], points[i]];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
}
// Height of the sand along the lane, with the pile on top.
export function sandAt(x, pile = 0) {
  const { x: middle, long, high } = moundOf(pile);
  const r = long ? (x - middle) / long : 1;
  return heightAt(laneFloor, x) + (r * r < 1 ? high * (1 - r * r) : 0);
}
// Distance along a floor at which it reaches x.
export function reaches(floor, x) {
  const i = floor.points.findIndex((p) => p[0] >= x);
  const [a, b] = [floor.points[i - 1], floor.points[i]];
  return floor.at[i - 1] +
    ((x - a[0]) / (b[0] - a[0])) * (floor.at[i] - floor.at[i - 1]);
}

// Lay a stiff body on a floor. "belly" lists its underside as [forward, down]
// from the animal's origin. It tips over the lip like a seesaw, then rises
// until no part of it is below the floor.
export function restOn(floor, s, belly, stance) {
  const [x0, y0] = pointAt(floor, s - stance),
    [x1, y1] = pointAt(floor, s + stance);
  const incline = Math.atan2(y1 - y0, x1 - x0);
  const c = Math.cos(incline),
    n = Math.sin(incline);
  const x = (x0 + x1) / 2;
  let y = -Infinity;
  for (const [ahead, down] of belly)
    y = Math.max(
      y,
      heightAt(floor, x + ahead * c + down * n) - ahead * n + down * c,
    );
  return { x, y, incline };
}
