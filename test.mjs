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
  assert.equal(await p.locator("#entries .item").count(), 58);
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
  const box = await p.locator("#tag").boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + 78);
  assert.match(await p.innerText("#toast"), /Casting/);
  const strike = async () => {
    await p.waitForSelector("#action.strike", { timeout: 16000 });
    await p.keyboard.press("Space");
  };
  await strike();
  await p.waitForSelector("#fight", { timeout: 12000 });
  await snap("fight");
  for (let j = 0; j < 290; j++) {
    if (await p.isVisible("#examine")) break;
    const strain = parseInt((await p.innerText("#strain")).match(/\d+/)?.[0]);
    if (strain < 43) await p.mouse.down();
    if (strain > 67) await p.mouse.up();
    await wait(110);
  }
  await p.mouse.up();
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
  assert.match(await p.innerText("#toast"), /20.0 m/);
  await strike();
  await p.waitForSelector("#fight");
  await p.keyboard.down("Space");
  await p.waitForSelector("#fight", { state: "hidden", timeout: 15000 });
  await p.keyboard.up("Space");
  assert.match(await p.innerText("#toast"), /Line snapped/);
  assert.deepEqual(errors, []);
  console.log(
    "Catch, save, reload, sanctuary, travel, boat cast and line snap passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
