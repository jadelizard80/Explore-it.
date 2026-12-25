// Make public/shark.webp, the shark's skin without its painted side fin.
// The game adds a modeled pair instead. Run "node scripts/shark-skin.mjs"
// after changing public/9.webp.
import sharp from "sharp";
const { data, info } = await sharp("public/9.webp")
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });
const { width, height } = info;
const at = (x, y) => 4 * (y * width + x);
const lowest = (x) => {
  let y = height - 1;
  while (y && data[at(x, y) + 3] < 128) y--;
  return y;
};
// Outline of the painted fin, slightly enlarged. The belly behind it, moved
// forward by "shift" pixels, covers the place where the fin lay.
const outline = [
  [303, 300], [318, 284], [336, 275], [372, 273], [404, 284], [484, 296],
  [478, 312], [472, 330], [505, 408], [440, 392], [338, 322], [306, 306],
];
const shift = 186;
const start = 296, end = 512;
const front = lowest(start), back = lowest(end);
const belly = (x) =>
  front + ((back - front) * (x - start)) / (end - start) +
  5 * Math.sin((Math.PI * (x - start)) / (end - start));
function distance(x, y) {
  let inside = false, nearest = Infinity;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[i], [bx, by] = outline[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
      inside = !inside;
    const u = Math.max(0, Math.min(1,
      ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
    nearest = Math.min(nearest, Math.hypot(x - ax - u * (bx - ax), y - ay - u * (by - ay)));
  }
  return inside ? nearest : -nearest;
}
const skin = Buffer.from(data);
for (let x = start; x < end; x++) {
  // The tip of the fin itself reaches up to pixel 500.
  const column = Math.max(x + shift, end);
  const edge = belly(x), source = lowest(column);
  for (let y = 260; y < height; y++) {
    const i = at(x, y);
    const cover = Math.max(0, Math.min(1, (distance(x, y) + 11) / 11));
    // Keep a safe distance from the soft edge of the source.
    const from = at(column, Math.min(source - 3, Math.round(source - 0.62 * (edge - y))));
    for (let k = 0; k < 3; k++)
      skin[i + k] = data[i + k] + (data[from + k] - data[i + k]) * (y > edge - 2 ? 1 : cover);
    skin[i + 3] = 255 * Math.max(0, Math.min(1, edge - y + 0.5));
  }
}
await sharp(skin, { raw: { width, height, channels: 4 } })
  .webp({ quality: 96 })
  .toFile("public/shark.webp");
