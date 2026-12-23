import sharp from "sharp";
// Optional texture packing from the original, full-size PNGs. Runtime assets are already included.
const source = (id) => sharp("originals/" + id + ".png");
await source("reef").webp({ quality: 96 }).toFile("public/reef.webp");
await source("boat").webp({ quality: 95 }).toFile("public/boat.webp");
const rects = [
  [0, 0, 619, 313],
  [626, 0, 628, 310],
  [0, 316, 615, 314],
  [632, 311, 622, 335],
  [0, 635, 619, 275],
  [620, 680, 634, 175],
  [0, 915, 606, 339],
  [608, 925, 646, 305],
];
for (let [i, [left, top, width, height]] of rects.entries()) {
  await source("fish-atlas")
    .extract({ left, top, width, height })
    .webp({ quality: 96 })
    .toFile("public/" + i + ".webp");
}
await source("deep").webp({ quality: 95 }).toFile("public/deep.webp");
for (const [name, top, height] of [
  ["9", 0, 412],
  ["8", 412, 317],
  ["crab", 730, 524],
]) {
  await source("reef-wildlife")
    .extract({ left: 0, top, width: 1254, height })
    .webp({ quality: 96 })
    .toFile("public/" + name + ".webp");
}
for (const name of ["sand", "outcrops"])
  await source(name)
    .webp({ quality: 94 })
    .toFile("public/" + name + ".webp");
