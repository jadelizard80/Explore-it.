import "./behaviors.test.mjs";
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
    if (m.type() === "error" || m.text().includes("INVALID_OPERATION"))
      errors.push(m.text());
    if (["error", "warning"].includes(m.type()))
      console.log(m.text().slice(0, 1200));
  });
  await p.goto(server.resolvedUrls.local[0]);
  const wait = (ms) => p.waitForTimeout(ms),
    snap = (name) =>
      p.screenshot({
        path: (process.env.AQUA_SCREENSHOTS ?? "screenshots/") + name + ".jpg",
        quality: 92,
      });
  await wait(2300);
  await snap("dive");
  assert.equal(await p.isVisible("#warning"), false);
  await p.keyboard.down("w");
  await p.waitForTimeout(1250);
  await p.keyboard.up("w");
  await snap("swimming");
  assert.equal(await p.isVisible("#warning"), false);
  await p.mouse.move(640, 380);
  await p.mouse.down();
  await p.mouse.move(970, 380);
  await p.mouse.up();
  await p.keyboard.down("Shift");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => document.querySelector("#pace").textContent === "10.0 m/s",
  );
  await p.evaluate(async () => {
    for (let i = 0; i < 48; i++) await new Promise(requestAnimationFrame);
  });
  await p.keyboard.up("w");
  await p.keyboard.up("Shift");
  await snap("shoal");
  await p.click("#book");
  assert.equal(await p.locator("#entries .item").count(), 60);
  await p.locator("#area").selectOption("Trench");
  await p.fill("#searchFish", "Latimeria");
  assert.equal(await p.locator("#entries .item:visible").count(), 1);
  await p.click('[data-id="46"]');
  await p.waitForSelector("#tag");
  assert.match(await p.innerText("#tag"), /Coelacanth/);
  await p.click("#book");
  await p.fill("#searchFish", "clown");
  await snap("search");
  await p.click('[data-id="10"]');
  await p.waitForSelector("#tag");
  await p.waitForFunction(() =>
    document.querySelector("#tag").textContent.includes("Ocellaris Clownfish"),
  );
  // An off-center click should catch the fish under the center dot.
  await p.mouse.click(230, 200);
  await p.waitForFunction(
    () => document.querySelector("#action").textContent.includes("Retrieving"),
    null,
    { timeout: 10000 },
  );
  await snap("net");
  await p.waitForSelector("#examine");
  await wait(600);
  assert.equal(await p.innerText("#examine h1"), "Ocellaris Clownfish");
  await snap("clownfish");
  await p.click("#save", { timeout: 5000 });
  await p.reload();
  await p.click("#book");
  await wait(650);
  assert.match(await p.innerText("dialog"), /Saved/);
  await snap("journal");
  await p.click('[data-id="10"]');
  assert.equal(await p.innerText("#examine h1"), "Ocellaris Clownfish");
  await p.click("#release");
  await p.click('[data-id="9"]');
  await p.waitForSelector("#tag");
  await p.keyboard.press("Space");
  await p.waitForSelector("#examine", { timeout: 10000 });
  assert.equal(await p.innerText("#examine h1"), "Reef Crab");
  await p.click("#release");
  await p.click("#book");
  for (const [id, name] of [
    [58, "Caribbean Spiny Lobster"],
    [59, "Scarlet Skunk Cleaner Shrimp"],
  ]) {
    await p.click('[data-id="' + id + '"]');
    await p.waitForSelector("#tag");
    await p.keyboard.press("Space");
    await p.waitForSelector("#examine", { timeout: 10000 });
    assert.equal(await p.innerText("#examine h1"), name);
    await wait(700);
    await snap(id === 58 ? "lobster" : "shrimp");
    await p.click("#save");
    await p.click("#book");
    assert.match(await p.innerText('[data-id="' + id + '"]'), /Saved/);
  }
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
  assert.match(await p.innerText("#action"), /Fire net/);
  await p.mouse.move(640, 170);
  await p.mouse.down();
  await p.mouse.move(640, 530);
  await p.mouse.up();
  await p.evaluate(() => new Promise(requestAnimationFrame));
  // Mouse position must never steer the net away from the center dot.
  const aim = await p.locator("#aim").boundingBox();
  const cx = aim.x + aim.width / 2,
    cy = aim.y + aim.height / 2;
  for (const [x, y] of [
    [310, 115],
    [950, 134],
    [640, 380],
  ]) {
    await p.evaluate(async () => {
      const { scene, camera } = await import("/ocean.js");
      const net = scene.getObjectByName("Catch net");
      window.shotSamples = [];
      function sample() {
        if (
          net.visible &&
          document.querySelector("#action").textContent.includes("Net away")
        ) {
          const point = net.position.clone().project(camera);
          window.shotSamples.push([
            ((1 + point.x) * innerWidth) / 2,
            ((1 - point.y) * innerHeight) / 2,
          ]);
        }
        if (!window.shotSamples.length || net.visible)
          requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    if (x === 640) await p.keyboard.press("Space");
    else await p.mouse.click(x, y);
    await p.waitForFunction(
      () =>
        window.shotSamples.length > 0 &&
        !document.querySelector("#action").disabled,
      null,
      { timeout: 20000 },
    );
    const samples = await p.evaluate(() => window.shotSamples);
    assert.ok(samples.length > 3);
    for (const [px, py] of samples)
      assert.ok(Math.hypot(px - cx, py - cy) < 0.5, "Net drifted from aim");
    console.log(
      "Verified centered shot for input at",
      x,
      y,
      "over",
      samples.length,
      "frames",
    );
  }

  await p.waitForFunction(() =>
    document.querySelector("#toast").textContent.includes("Miss"),
  );
  await p.waitForFunction(() => !document.querySelector("#action").disabled);
  assert.deepEqual(errors, []);
  console.log(
    "Catch, save, reload, sanctuary, travel, boat sight, miss and reload passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
