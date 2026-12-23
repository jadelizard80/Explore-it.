import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5179 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.on("console", (m) => {
    if (m.type() === "error" || m.text().includes("INVALID_OPERATION")) errors.push(m.text());
    if (["error", "warning"].includes(m.type()))
      console.log(m.text().slice(0, 1200));
  });
  await p.goto(server.resolvedUrls.local[0]);
  const wait = (ms) => p.waitForTimeout(ms),
    snap = (name) =>
      p.screenshot({ path: "screenshots/" + name + ".jpg", quality: 92 });
  await wait(2300);
  await snap("dive");
  await p.mouse.click(640, 380);
  await p.waitForSelector("#fight", { timeout: 12000 });
  await snap("fight");
  for (let j = 0; j < 140; j++) {
    if (await p.isVisible("#examine")) break;
    const strain = parseInt((await p.innerText("#strain")).match(/\d+/)?.[0]);
    if (strain < 43) await p.mouse.down();
    if (strain > 67) await p.mouse.up();
    await wait(110);
  }
  await p.mouse.up();
  await wait(600);
  await snap("catch");
  await p.click("#save", { timeout: 5000 });
  await p.reload();
  await p.click("#book");
  await wait(650);
  assert.match(await p.innerText("dialog"), /Saved/);
  await snap("journal");
  await p.click("#park");
  await wait(1000);
  await snap("park");
  await p.click("#boat");
  await p.click("#boat");
  await wait(800);
  await snap("surface");
  await p.click("#settings");
  await p.click("#trench");
  await wait(900);
  await snap("trench");
  await p.click("#day");
  await p.click("#day");
  await wait(500);
  await snap("night");
  await p.click("#boat");
  await p.click("#action");
  await p.waitForSelector("#fight");
  await p.mouse.down();
  await p.waitForSelector("#fight", { state: "hidden", timeout: 15000 });
  await p.mouse.up();
  assert.match(await p.innerText("#toast"), /Line snapped/);
  assert.deepEqual(errors, []);
  console.log(
    "Catch, save, reload, sanctuary, travel, boat cast and line snap passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
