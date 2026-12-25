// Plants around the diver, in square tiles that are reused as the diver moves.
// Tiles with plants are packed together, so bare sand costs nothing to draw.
export const TILE = 4, // Metres.
  REACH = 5; // Tiles in each direction, past the end of the haze.
const SIDE = 2 * REACH + 1;
const fract = (n) => n - Math.floor(n);
export const hash = (x, z, k) =>
  fract(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453);

// Shared with animals attached to a particular plant.
export function plantAt(i, j, row, a, b, height, vary) {
  const x = (i + (a + hash(i * row + a, j * row + b, 1)) / row) * TILE;
  const z = (j + (b + hash(i * row + a, j * row + b, 2)) / row) * TILE;
  const h = height(x, z);
  if (!h) return null;
  return [
    x,
    z,
    h * (1 - vary + 2 * vary * hash(x, z, 3)),
    6.28 * hash(x, z, 4),
  ];
}

export const plantRoom = (row) => SIDE * SIDE * row * row * 4;
// "row" is the number of plants along one side of a tile. "inside" gives the
// distance to the edge of the area, and "height" is 0 where nothing grows.
export function plantTiles(geometry, place, { row, inside, height, vary }) {
  const cache = new Map();
  function tile(i, j) {
    const key = i + "," + j;
    if (cache.has(key)) return cache.get(key);
    const data = [];
    // Skip whole tiles that are clearly outside the area.
    if (inside((i + 0.5) * TILE, (j + 0.5) * TILE) > -TILE)
      for (let a = 0; a < row; a++)
        for (let b = 0; b < row; b++) {
          const plant = plantAt(i, j, row, a, b, height, vary);
          if (plant) data.push(...plant);
        }
    if (cache.size > 3 * SIDE * SIDE) cache.delete(cache.keys().next().value);
    cache.set(key, data);
    return data;
  }
  let shown;
  return ({ x, z }) => {
    const ci = Math.floor(x / TILE),
      cj = Math.floor(z / TILE);
    if (shown === ci + "," + cj) return;
    shown = ci + "," + cj;
    let n = 0;
    for (let i = ci - REACH; i <= ci + REACH; i++)
      for (let j = cj - REACH; j <= cj + REACH; j++) {
        const data = tile(i, j);
        place.array.set(data, n);
        n += data.length;
      }
    geometry.instanceCount = n / 4;
    place.clearUpdateRanges();
    place.addUpdateRange(0, n);
    place.needsUpdate = true;
  };
}
