// Pack each original 3-by-4 PNG sheet into individually trimmed, transparent textures.
import sharp from "sharp";
import { writeFile } from "node:fs/promises";
const profiles = [];
for (let sheet = 0; sheet < 4; sheet++) {
  const src = process.argv[sheet + 2] || "originals/fish-" + sheet + ".png";
  const {
    data,
    info: { width, height },
  } = await sharp(src)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const seen = new Uint8Array(width * height);
  const groups = [];
  for (let k = 0; k < seen.length; k++) {
    if (seen[k] || data[4 * k + 3] < 110) continue;
    const pixels = [k];
    seen[k] = 1;
    let l = width,
      r = 0,
      t = height,
      b = 0;
    for (let a = 0; a < pixels.length; a++) {
      const p = pixels[a],
        x = p % width,
        y = Math.floor(p / width);
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.min(t, y);
      b = Math.max(b, y);
      for (const n of [p - 1, p + 1, p - width, p + width]) {
        if (
          n < 0 ||
          n >= seen.length ||
          seen[n] ||
          data[4 * n + 3] < 110 ||
          Math.abs((n % width) - x) > 1
        )
          continue;
        pixels.push(n);
        seen[n] = 1;
      }
    }
    if (pixels.length > width * height * 0.006)
      groups.push({ l, r, t, b, pixels });
  }
  groups.sort((a, b) => a.b + a.t - b.b - b.t);
  console.log(
    sheet,
    groups.length,
    groups.map((g) => [g.l, g.t, g.r, g.b]),
  );
  if (groups.length !== 12) throw new Error("Check atlas layout");
  for (let row = 0; row < 4; row++) {
    const ordered = groups
      .slice(row * 3, row * 3 + 3)
      .sort((a, b) => a.l + a.r - b.l - b.r);
    for (let col = 0; col < 3; col++) {
      const { l, r, t, b, pixels } = ordered[col],
        w = r - l + 5,
        h = b - t + 5;
      const buf = Buffer.alloc(w * h * 4);
      const heights = new Array(h).fill(0);
      for (const p of pixels) {
        const x = (p % width) - l + 2,
          y = Math.floor(p / width) - t + 2;
        heights[y]++;
        for (const n of [p, p - 1, p + 1, p - width, p + width]) {
          if (
            n < 0 ||
            n >= seen.length ||
            Math.abs((n % width) - (p % width)) > 1
          )
            continue;
          const offset =
            (Math.floor(n / width) - t + 2) * w + (n % width) - l + 2;
          data.copy(buf, 4 * offset, n * 4, n * 4 + 4);
        }
      }
      const mid =
        heights.reduce((sum, n, y) => sum + n * n * y, 0) /
        heights.reduce((sum, n) => sum + n * n, 0);
      const id = 10 + sheet * 12 + row * 3 + col;
      await sharp(buf, { raw: { width: w, height: h, channels: 4 } })
        .webp({ quality: 96 })
        .toFile("public/" + id + ".webp");
      profiles.push([+(1 - mid / h).toFixed(3), +(h / w).toFixed(3)]);
    }
  }
}
await writeFile("src/data/fishShapes.json", JSON.stringify(profiles) + "\n");
