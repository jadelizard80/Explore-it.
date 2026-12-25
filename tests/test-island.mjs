// Surface, drive onto an island, then catch and shoot birds in desktop Chrome.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { GOLDEN_KOI, HORSESHOE_CRAB } from "../src/config/balance.js";
import { BLUE_CRAB, FIRST_BIRD, FROG, species } from "../src/data/catalog.js";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5182 },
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
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.addInitScript(() => {
    localStorage.aquaShop ??=
      '{"money":0,"net":2,"owned":["rifle"],"gun":"rifle","ammo":{"rifle":20}}';
  });
  await p.goto(server.resolvedUrls.local[0]);
  const place = (text) =>
    p.waitForFunction(
      (s) => document.querySelector("#place").textContent.includes(s),
      text,
      { timeout: 20000 },
    );
  const snap = (name) =>
    p.screenshot({
      path: (process.env.AQUA_SCREENSHOTS ?? "screenshots/") + name + ".jpg",
      quality: 92,
    });
  await p.waitForFunction(() => document.querySelector("#depth").textContent);
  assert.match(await p.innerText("#isle"), /Island \d+ m/);

  // Rise to the surface and dive again.
  await p.keyboard.down("e");
  await place("Open sea");
  await p.keyboard.up("e");
  assert.equal(await p.innerText("#depth"), "0.0");
  await snap("surface");
  await p.keyboard.down("c");
  await place("Azure Atoll");
  await p.keyboard.up("c");

  // Looking down and swimming forward dives too, and so does scrolling.
  await p.keyboard.down("e");
  await place("Open sea");
  await p.keyboard.up("e");
  await p.mouse.move(640, 500);
  await p.mouse.down();
  await p.mouse.move(640, 330, { steps: 6 });
  await p.mouse.up();
  await p.waitForTimeout(500);
  assert.equal(await p.innerText("#depth"), "0.0");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => Number(document.querySelector("#depth").textContent) > 2,
  );
  await p.keyboard.up("w");
  await p.keyboard.down("e");
  await place("Open sea");
  await p.keyboard.up("e");
  await p.mouse.wheel(0, 120);
  // The diver may have drifted over a cave, which has its own label.
  await p.waitForFunction(
    () => !document.querySelector("#place").textContent.includes("Open sea"),
    null,
    { timeout: 20000 },
  );

  // Drive off the beach and back on.
  await p.click("#settings");
  // Every control has its own line, and the tips open by topic.
  assert.match(await p.innerText("dialog"), /Swim fast[^]*Fire the net or gun[^]*Shop/);
  await p.click("summary >> text=Danger and health");
  assert.equal(await p.isVisible("text=Do not touch a stonefish"), true);
  await snap("settings");
  await p.click("#island");
  await place("Island");
  await snap("island");
  await p.keyboard.down("s");
  await place("Open sea");
  await p.waitForTimeout(2500);
  await p.keyboard.up("s");
  await p.keyboard.down("w");
  await place("Island");
  await p.keyboard.up("w");

  // Other birds can fly through the shot, so aim again when that happens.
  async function track(id) {
    await p.click("#book");
    await p.click(`[data-id="${id}"]`);
    await p.click("#teleport");
    await p.waitForSelector("#tag");
  }
  const found = new Set();
  for (const id of [
    FIRST_BIRD,
    FIRST_BIRD + 5,
    GOLDEN_KOI,
    FROG,
    HORSESHOE_CRAB,
    BLUE_CRAB,
  ]) {
    const name = species[id][0];
    let caught;
    // An earlier shot may have caught this one, and then the journal shows it.
    if (found.has(name)) continue;
    for (let k = 0; k < 6 && caught !== name; k++) {
      await track(id);
      await p.keyboard.press("Space");
      await p.waitForSelector("#examine", { timeout: 10000 });
      caught = await p.innerText("#examine h1");
      found.add(caught);
      if (caught === name) await snap("shore-" + id);
      await p.click("#release");
    }
    assert.equal(caught, name);
  }
  // One rifle bullet kills a common turnstone.
  await p.keyboard.press("2");
  let shot = false;
  for (let k = 0; k < 6 && !shot; k++) {
    await track(FIRST_BIRD + 1);
    await p.waitForFunction(
      () => !document.querySelector("#slot-gun").textContent.includes("Refill"),
    );
    await p.keyboard.press("Space");
    await p.waitForTimeout(200);
    shot = (await p.innerText("#toast")).includes("Killed · Ruddy Turnstone");
  }
  assert.ok(shot);
  assert.deepEqual(errors, []);
  console.log(
    "Surface, island, pond, crab and birds passed.",
    [...found].join(", "),
  );
} finally {
  await browser.close();
  await server.close();
}
