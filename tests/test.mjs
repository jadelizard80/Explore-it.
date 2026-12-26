import "./behaviors.test.mjs";
import sharp from "sharp";
import { goalPenalty } from "../src/economy/wallet.js";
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
  // Use the largest net, so every species in this playthrough is catchable.
  await p.addInitScript(
    () =>
      (localStorage.aquaShop ??=
        '{"net":2,"money":37,"owned":["rifle"],"gun":"rifle","ammo":{"pistol":0,"rifle":9,"machineGun":0}}'),
  );
  await p.goto(server.resolvedUrls.local[0]);
  const wait = (ms) => p.waitForTimeout(ms),
    snap = (name) =>
      p.screenshot({
        path: (process.env.AQUA_SCREENSHOTS ?? "screenshots/") + name + ".jpg",
        quality: 92,
      });
  await wait(2300);
  await snap("dive");
  // Seabirds may catch a flying fish first, so wait for a hunt under water.
  await p.waitForFunction(
    () =>
      /^(?:(Moray eel|Octopus) ate (Reef Crab|Blue Crab|Emerald Crab|Caribbean Spiny Lobster|American Lobster)|Sailfish ate Pacific Sardine)$/.test(
        document.querySelector("#toast").textContent,
      ),
    null,
    { timeout: 35000 },
  );
  await snap("reef-hunt");
  await p.click("#book");
  await p.click('[data-id="66"]');
  await p.click("#teleport");
  await p.waitForSelector("#tag");
  await snap("stonefish-sand");
  await p.keyboard.down("w");
  // Read the message in the same frame. Venom replaces it a second later.
  const sting = await p.waitForFunction(
    () =>
      document.querySelector("#hp").textContent === "42" &&
      document.querySelector("#toast").textContent,
    null,
    { timeout: 10000 },
  );
  await p.keyboard.up("w");
  assert.match(await sting.jsonValue(), /Stonefish.*60 HP/);
  await wait(600);
  // Touching it does not hurt again. The venom may already have ticked.
  assert.match(await p.innerText("#hp"), /^(42|38|34)$/);
  assert.match(
    await p.innerText("#warning"),
    /Reef Stonefish sting · −4 HP\/s · \d s left/,
  );
  // Five ticks of venom, then healing resumes after a pause.
  for (const hp of ["22", "23"])
    await p.waitForFunction(
      (hp) => document.querySelector("#hp").textContent === hp,
      hp,
      { timeout: 10000 },
    );
  await p.reload();
  await p.waitForSelector("#action");
  await p.click("#book");
  for (const [id, name] of [
    [69, "Spotted Moray Eel"],
    [70, "Day Octopus"],
    [66, "Reef Stonefish"],
    [67, "Electric Eel"],
    [68, "Bluespotted Stingray"],
    [36, "White-spotted Pufferfish"],
    [42, "Red Lionfish"],
  ]) {
    // Another animal can swim into the net's path, so try again if it does.
    for (let attempt = 0; attempt < 4; attempt++) {
      await p.click('[data-id="' + id + '"]');
      await p.click("#teleport");
      await p.waitForSelector("#tag");
      await p.keyboard.press("Space");
      await p.waitForSelector("#examine", { timeout: 10000 });
      if ((await p.innerText("#examine h1")) === name) break;
      await p.click("#release");
      await p.click("#book");
    }
    assert.equal(await p.innerText("#examine h1"), name);
    await snap("hazard-" + id);
    await p.click("#release");
    await p.click("#book");
  }
  await p.click("#close");
  // The last catch became the player. Its health is not the diver's.
  await p.keyboard.press("j");
  assert.equal(await p.innerText("#hp"), "102");
  // This barracuda never loses interest, so it bites until the diver dies.
  await p.evaluate(async () => {
    const { balance } = await import("/src/config/balance.js");
    balance.hunters.loseInterest = 0;
  });
  await p.click("#book");
  await p.click('[data-id="24"]');
  await p.click("#teleport");
  await p.waitForSelector("#warning");
  assert.match(await p.innerText("#warning"), /Barracuda.*20 HP per bite/);
  // Read the warning together with the health, before the next charge starts.
  const bitten = await p.waitForFunction(
    () =>
      document.querySelector("#hp").textContent === "82" &&
      document.querySelector("#warning").textContent,
  );
  assert.match(await bitten.jsonValue(), /Circling/);
  // Nobody heals between the bites of an attack.
  const nextBite = p.evaluate(
    () =>
      new Promise((resolve) => {
        const hp = document.querySelector("#hp");
        new MutationObserver((_, observer) => {
          if (hp.textContent === "82") return;
          observer.disconnect();
          resolve([hp.textContent, document.querySelector("#warning").textContent]);
        }).observe(hp, { childList: true, characterData: true, subtree: true });
      }),
  );
  await snap("barracuda-80");
  const [health, warning] = await nextBite;
  assert.equal(health, "62");
  assert.match(warning, /Circling/);
  await p.click("#goal-net");
  const activeGoal = await p.innerText("#goal strong");
  const progress = () =>
    p.evaluate(() => ({
      wallet: JSON.parse(localStorage.aquaShop),
      journal: localStorage.aquaLog,
      goal: localStorage.aquaGoal,
      method: localStorage.aquaGoalMethod,
    }));
  const beforeDeath = await progress();
  await p.waitForFunction(
    () => Number(document.querySelector("#hp").textContent) <= 33,
    null,
    { timeout: 90000 },
  );
  await snap("low-health");
  await p.waitForFunction(() =>
    document.querySelector("#toast").textContent.includes("You died"),
  );
  assert.equal(await p.innerText("#hp"), "102");
  assert.match(
    await p.innerText("#toast"),
    /You died\s+You ran out of health after a bite from a great barracuda\./,
  );
  const afterDeath = await progress();
  const newGoal = await p.innerText("#goal strong");
  assert.notEqual(newGoal, activeGoal);
  assert.notEqual(afterDeath.goal, beforeDeath.goal);
  const penalty = goalPenalty(Number(beforeDeath.goal));
  assert.deepEqual(afterDeath, {
    ...beforeDeath,
    goal: afterDeath.goal,
    wallet: {
      ...beforeDeath.wallet,
      money: beforeDeath.wallet.money - penalty,
    },
  });
  const message = await p.innerText("#toast");
  assert.ok(
    message.includes("Goal failed · " + activeGoal + " · −$" + penalty),
  );
  assert.ok(message.includes("New goal · Catch " + newGoal));
  assert.equal(await p.innerText("#place"), "Azure Atoll");
  assert.equal(await p.isVisible("#warning"), false);
  assert.equal(await p.locator("#boat").count(), 0);
  await p.waitForFunction(
    () => document.querySelector("#depth").textContent === "6.2",
  );
  assert.deepEqual(
    await p.evaluate(async () =>
      (await import("/src/world/ocean.js")).camera.position.toArray(),
    ),
    [0, -6.2, 0],
  );
  await snap("death");
  // The journal stays closed during a goal, so close the goal first.
  await p.keyboard.press("j");
  assert.equal(await p.isVisible("dialog"), false);
  assert.match(await p.innerText("#toast"), /Close your goal/);
  await p.click("#goal-close");
  assert.equal(await p.isVisible("#goal"), false);
  await p.keyboard.down("w");
  await p.waitForFunction(() =>
    document.querySelector("#place").textContent.includes("C to dive"),
  );
  await p.keyboard.up("w");
  await snap("cave");
  await p.keyboard.down("c");
  await p.waitForFunction(
    () => document.querySelector("#place").textContent === "Reef cave",
  );
  await p.keyboard.up("c");
  await snap("shaft");
  await p.mouse.wheel(0, 1600);
  await p.waitForFunction(
    () => document.querySelector("#place").textContent === "Midnight Trench",
  );
  // Sample open water away from the HUD, using the median to ignore fish.
  async function waterBrightness() {
    const image = await p.screenshot({
      clip: { x: 100, y: 200, width: 400, height: 220 },
    });
    const blue = await sharp(image).extractChannel("blue").raw().toBuffer();
    return blue.sort()[Math.floor(blue.length / 2)];
  }
  const levels = [await waterBrightness()];
  for (const delta of [1500, 1500, 1500]) {
    const previous = Number(await p.innerText("#depth"));
    await p.mouse.wheel(0, delta);
    await p.waitForFunction(
      (d) => Number(document.querySelector("#depth").textContent) > d + 18,
      previous,
    );
    levels.push(await waterBrightness());
  }
  await p.mouse.wheel(0, 9000);
  await p.waitForFunction(
    () => document.querySelector("#depth").textContent === "100.0",
  );
  assert.equal(await p.innerText("#place"), "Mud plain");
  await snap("abyss");
  levels.push(await waterBrightness());
  console.log("Water brightness from trench to abyss", levels);
  assert.ok(
    levels.every((v, i) => !i || v < levels[i - 1]),
    "Water darkens throughout the descent",
  );
  // Look down at a gulper eel about 4 m below us, in the old fade range.
  await p.mouse.wheel(0, -1400);
  await p.waitForFunction(
    () => document.querySelector("#depth").textContent === "81.8",
  );
  await p.mouse.move(640, 460);
  await p.mouse.down();
  await p.mouse.move(640, 200);
  await p.mouse.up();
  await snap("gulper-angle");
  const solid = await p.evaluate(async () => {
    const { scene } = await import("/src/world/ocean.js");
    const fish = scene.children.filter(
      (a) => a.visible && a.userData.mat?.map?.image?.src?.endsWith("/65.webp"),
    );
    return (
      fish.length > 0 &&
      fish.every(
        ({ userData: { mat } }) =>
          !mat.transparent &&
          mat.opacity === 1 &&
          mat.depthWrite &&
          mat.alphaTest > 0,
      )
    );
  });
  assert.ok(
    solid,
    "Visible gulper eels must stay opaque near the habitat boundary",
  );
  await p.mouse.wheel(0, -9000);
  await p.waitForFunction(() =>
    document.querySelector("#place").textContent.includes("C to dive"),
  );
  await p.reload();
  await p.waitForFunction(
    () => document.querySelector("#depth").textContent === "6.2",
  );
  await p.keyboard.down("Shift");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => document.querySelector("#place").textContent === "Trench · C to dive",
  );
  await p.keyboard.up("w");
  await p.keyboard.up("Shift");
  await snap("trench-mouth");
  await p.keyboard.down("c");
  await p.waitForFunction(
    () => Number(document.querySelector("#depth").textContent) >= 9.8,
  );
  await p.keyboard.up("c");
  assert.equal(await p.innerText("#place"), "Reef trench");
  await p.mouse.move(970, 380);
  await p.mouse.down();
  await p.mouse.move(446, 380);
  await p.mouse.up();
  await snap("trench-length");
  const shade = () =>
    p.evaluate(async () => (await import("/src/world/ocean.js")).common.deep.value);
  const entryShade = await shade();
  // The water stays light blue down to 10 m, so there may be no shade yet.
  assert.ok(entryShade < 0.4, "Daylight remains at trench entry");
  await p.mouse.wheel(0, 600);
  await p.waitForFunction(
    () => document.querySelector("#place").textContent === "Trench · E to rise",
  );
  await p.waitForFunction(
    async () => (await import("/src/world/ocean.js")).common.deep.value > 0.8,
  );
  await p.mouse.wheel(0, -900);
  await p.waitForFunction(
    () => document.querySelector("#place").textContent === "Trench · C to dive",
  );
  await p.reload();
  await p.waitForFunction(
    () => document.querySelector("#depth").textContent === "6.2",
  );
  await p.mouse.wheel(0, 3000);
  await p.waitForFunction(
    () => document.querySelector("#depth").textContent === "7.3",
  );
  await p.keyboard.down("c");
  await wait(600);
  await p.keyboard.up("c");
  assert.equal(await p.innerText("#depth"), "7.3");
  await p.reload();
  await p.waitForFunction(
    () => document.querySelector("#depth").textContent === "6.2",
  );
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
  assert.equal(await p.locator("#entries .item").count(), 138);
  for (const [id, name] of [
    [24, "Great Barracuda"],
    [62, "Viperfish"],
  ]) {
    await p.click('[data-id="' + id + '"]');
    await p.click("#teleport");
    await p.waitForSelector("#warning");
    assert.match(await p.innerText("#warning"), /Fire net/);
    await p.keyboard.press("Space");
    await p.waitForSelector("#examine", { timeout: 10000 });
    assert.equal(await p.innerText("#examine h1"), name);
    assert.equal(await p.locator("#hp").textContent(), "102");
    await p.click("#release");
    await p.click("#book");
  }
  // Both sharks have a page of their own, and so have the whale shark and the
  // fish that rides on sharks.
  await p.fill("#searchFish", "Shark");
  assert.equal(await p.locator("#entries .item:visible").count(), 4);
  assert.ok(await p.locator('[data-id="109"]').isVisible());
  for (const [id, name, depth] of [
    ["shark", "Blacktip Reef Shark", "6.2"],
    ["Bluntnose Sixgill Shark", "Bluntnose Sixgill Shark", "58.0"],
  ]) {
    await p.fill("#searchFish", name);
    await p.click(`[data-id="${id}"]`);
    assert.equal(await p.innerText("#examine h1"), name);
    assert.match(await p.innerText("#examine"), /Too big to net/);
    await wait(400);
    await snap("journal-" + id.split(" ").pop().toLowerCase() + depth);
    await p.click("#teleport");
    await p.waitForFunction(
      (d) => document.querySelector("#depth").textContent === d,
      depth,
    );
    assert.match(await p.innerText("#toast"), new RegExp(name));
    await wait(400);
    await snap("visit-" + id.split(" ").pop().toLowerCase() + depth);
    await p.click("#book");
  }
  await p.fill("#searchFish", "");
  await p.click('[data-area="Abyss"]');
  assert.equal(await p.locator("#entries .item:visible").count(), 7);
  await p.click('[data-area="Deep trench"]');
  assert.equal(await p.locator("#entries .item:visible").count(), 25);
  await p.click('[data-id="64"]');
  await p.click("#teleport");
  await p.waitForSelector("#tag");
  assert.equal(await p.innerText("#depth"), "225.0");
  await snap("dragonfish");
  await p.keyboard.press("Space");
  await p.waitForSelector("#examine", { timeout: 10000 });
  assert.equal(await p.innerText("#examine h1"), "Black Dragonfish");
  await snap("dragonfish-close");
  await p.click("#release");
  await p.click("#book");
  await p.click('[data-area="Trench"]');
  await p.fill("#searchFish", "Latimeria");
  assert.equal(await p.locator("#entries .item:visible").count(), 1);
  await p.click('[data-id="46"]');
  await p.click("#teleport");
  await p.waitForSelector("#tag");
  assert.match(await p.innerText("#tag"), /Coelacanth/);
  await p.click("#book");
  await p.fill("#searchFish", "clown");
  await snap("search");
  // Another fish can swim into the net's path, so aim again if it does.
  for (let attempt = 0; attempt < 6; attempt++) {
    await p.click('[data-id="10"]');
    await p.click("#teleport");
    await p.waitForSelector("#tag");
    await p.waitForFunction(() =>
      document
        .querySelector("#tag")
        .textContent.includes("Ocellaris Clownfish"),
    );
    // An off-center click should catch the fish under the center dot.
    await p.mouse.click(230, 200);
    const hit = await p
      .waitForFunction(
        () =>
          document.querySelector("#action").textContent.includes("Retrieving"),
        null,
        { timeout: 6000 },
      )
      .catch(() => null);
    if (!hit) {
      await p.click("#book");
      continue;
    }
    await snap("net");
    await p.waitForSelector("#examine");
    await wait(600);
    if ((await p.innerText("#examine h1")) === "Ocellaris Clownfish") break;
    await p.click("#release");
    await p.click("#book");
  }
  assert.equal(await p.innerText("#examine h1"), "Ocellaris Clownfish");
  const wildFacts = await p.innerText("#examine table");
  assert.match(wildFacts, /Predators/);
  assert.match(wildFacts, /Adult size/);
  await snap("clownfish");
  await p.click("#save", { timeout: 5000 });
  await p.reload();
  await p.click("#book");
  await wait(650);
  assert.match(await p.innerText("dialog"), /Saved/);
  await snap("journal");
  await p.click('[data-id="10"]');
  assert.equal(await p.innerText("#teleport"), "Teleport to Ocellaris Clownfish");
  assert.equal(await p.innerText("#examine table"), wildFacts);
  assert.equal(await p.innerText("#examine h1"), "Ocellaris Clownfish");
  await p.click("#release");
  await p.click('[data-id="9"]');
  await p.click("#teleport");
  await p.waitForSelector("#tag");
  await p.keyboard.press("Space");
  await p.waitForSelector("#examine", { timeout: 10000 });
  assert.equal(await p.innerText("#examine h1"), "Reef Crab");
  await p.click("#release");
  await p.click("#book");
  for (const [id, name] of [
    [96, "Emerald Crab"],
    [3, "Psychedelic Frogfish"],
    [94, "Common Periwinkle"],
    [95, "Dog Whelk"],
    [93, "Sailfish"],
    [97, "Bottlenose Dolphin"],
    [92, "Common Prawn"],
    [58, "Caribbean Spiny Lobster"],
    [59, "Scarlet Skunk Cleaner Shrimp"],
    [71, "Common Starfish"],
    [72, "Common Brittle Star"],
    [73, "Black Brittle Star"],
    [74, "Hard Clam"],
    [75, "Manila Clam"],
    [76, "Blue Mussel"],
    [77, "Queen Scallop"],
    [78, "Acorn Barnacle"],
  ]) {
    // Another animal can swim into the net's path, and a lobster can dash
    // away from it, so aim again if that happens.
    for (let attempt = 0; attempt < 6; attempt++) {
      await p.click('[data-id="' + id + '"]');
      await p.click("#teleport");
      await p.waitForSelector("#tag");
      await p.keyboard.press("Space");
      const caught = await p
        .waitForSelector("#examine", { timeout: 6000 })
        .catch(() => null);
      if (!caught) {
        await p.click("#book");
        continue;
      }
      if ((await p.innerText("#examine h1")) === name) break;
      await p.click("#release");
      await p.click("#book");
    }
    assert.equal(await p.innerText("#examine h1"), name);
    await wait(700);
    await snap(id === 58 ? "lobster" : id === 59 ? "shrimp" : "star-" + id);
    await p.click("#save");
    await p.click("#book");
    assert.match(await p.innerText('[data-id="' + id + '"]'), /Saved/);
  }
  await p.click("#park");
  await wait(1000);
  await snap("park");
  await p.click("#leave-park");
  assert.equal(await p.innerText("#place"), "Azure Atoll");
  await p.click("#settings");
  await p.click("#trench");
  await wait(900);
  await snap("trench");
  await p.click("#day");
  await p.click("#day");
  await wait(500);
  await snap("night");
  await p.click("#settings");
  await p.click("#reef");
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
      const { scene, camera } = await import("/src/world/ocean.js");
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
      () => {
        // Let go of a fish that happens to swim into the net.
        document.querySelector("#examine:not([hidden]) #release")?.click();
        return (
          window.shotSamples.length > 0 &&
          !document.querySelector("#action").disabled
        );
      },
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

  // A fish may have swum into the last shot, so fire until one misses.
  let missed = false;
  for (let attempt = 0; attempt < 6 && !missed; attempt++) {
    if (attempt) await p.keyboard.press("Space");
    missed = await p
      .waitForFunction(
        () => {
          document.querySelector("#examine:not([hidden]) #release")?.click();
          return document.querySelector("#toast").textContent.includes("Miss");
        },
        null,
        { timeout: 6000 },
      )
      .then(() => true, () => false);
  }
  assert.ok(missed);
  await p.waitForFunction(() => !document.querySelector("#action").disabled);
  // Isolate open water so moving fish cannot obscure the sampled pixel.
  // The previous background repeated its shafts every 120 degrees.
  const lighting = await p.evaluate(async () => {
    const { T, scene, camera, renderer, ocean, common } =
      await import("/src/world/ocean.js");
    const sky = scene.children.find((o) => o.material?.uniforms?.viewScale);
    const sun = scene.children.find((o) => o.isDirectionalLight);
    const background = new T.Scene();
    background.add(sky.clone());
    const target = new T.WebGLRenderTarget(3, 3);
    const pixel = new Uint8Array(4);
    renderer.setRenderTarget(target);
    const samples = [];
    for (const x of [0, 5]) {
      camera.position.set(x, -6.2, -x);
      for (const turn of [0, 120, 240, 360]) {
        const yaw = T.MathUtils.degToRad(-45 + turn);
        camera.rotation.set(0.55, -yaw, 0, "YXZ");
        camera.updateMatrixWorld();
        ocean(12, 6.2, 10.5, false, 0, false, false);
        renderer.render(background, camera);
        renderer.readRenderTargetPixels(target, 1, 1, 1, 1, pixel);
        samples.push({
          brightness: pixel[0] + pixel[1] + pixel[2],
          direction: sun.position.clone().normalize().toArray(),
          error: sun.position
            .clone()
            .normalize()
            .distanceTo(common.waterSun.value),
        });
      }
    }
    renderer.setRenderTarget(null);
    target.dispose();
    return samples;
  });
  for (const sample of lighting) {
    assert.deepEqual(sample.direction, lighting[0].direction);
    assert.ok(sample.error < 1e-6);
  }
  for (const start of [0, 4]) {
    const [front, left, right, back] = lighting.slice(start, start + 4);
    assert.ok(
      front.brightness > Math.max(left.brightness, right.brightness) + 10,
    );
    assert.equal(front.brightness, back.brightness);
  }

  assert.deepEqual(errors, []);
  console.log(
    "Catch, save, reload, sanctuary, travel, respawn, miss and reload passed.",
  );
} finally {
  await browser.close();
  await server.close();
}
