// Play through goals, the shop and the guns in desktop Chrome.
import "./wallet.test.mjs";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { balance } from "../src/config/balance.js";
import { createWallet, dollars, goalPenalty, goalReward } from "../src/economy/wallet.js";
import { species } from "../src/data/catalog.js";
import { goalChoices } from "../src/gameplay/goals.js";

const { guns, nets } = balance;
const STONEFISH = 66, CLEANER_SHRIMP = 59, CLAM = 74;
const server = await createServer({
  server: { host: "127.0.0.1", port: 5180 },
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
  const url = server.resolvedUrls.local[0];
  const snap = (name) =>
    p.screenshot({
      path: (process.env.AQUA_SCREENSHOTS ?? "screenshots/") + name + ".jpg",
      quality: 92,
    });
  const money = () => p.innerText("#money");
  const toast = (text) =>
    p.waitForFunction(
      (s) => document.querySelector("#toast").textContent.includes(s),
      text,
      { timeout: 15000 },
    );
  async function start(cash, goal, net = 1, owned = [], method = "net") {
    await p.evaluate(
      ([cash, goal, net, owned, method]) => {
        localStorage.clear();
        localStorage.aquaShop = JSON.stringify({ money: cash, net, owned });
        localStorage.aquaGoal = String(goal);
        localStorage.aquaGoalMethod = method;
      },
      [cash, goal, net, owned, method],
    );
    await p.reload();
    await p.waitForFunction(() => document.querySelector("#depth").textContent);
  }
  async function track(id) {
    await p.click("#book");
    await p.click(`[data-id="${id}"]`);
    await p.click("#teleport");
    await p.waitForSelector("#tag");
  }
  // Pick a product on a shelf, then buy it at the counter.
  async function buy(picture, key) {
    await p.click(`[data-product="${picture}"]`);
    await p.click(`[data-buy="${key}"]`);
  }
  // Goals are random, so load the dice for one press of the button.
  async function pickGoal(id, method) {
    const aquaShop = await p.evaluate(() => localStorage.aquaShop);
    const choices = goalChoices(createWallet({ aquaShop }), method);
    const roll = (choices.indexOf(id) + 0.5) / choices.length;
    await p.evaluate(
      ([roll, method]) => {
        const { random } = Math;
        Math.random = () => roll;
        document.querySelector("#goal-" + method).click();
        Math.random = random;
      },
      [roll, method],
    );
  }
  // The journal stays closed during a goal, so find the animal first.
  async function aimRifle(method) {
    await p.evaluate(() => localStorage.removeItem("aquaGoal"));
    await p.reload();
    await p.keyboard.press("2");
    await track(STONEFISH);
    await pickGoal(STONEFISH, method);
    await p.keyboard.press("Space");
    await p.waitForFunction(() =>
      document.querySelector("#slot-gun").textContent.includes("Refill"),
    );
  }

  await p.goto(url);
  assert.equal(await money(), dollars(balance.startingMoney));
  assert.match(
    await p.innerText("#slot-net"),
    new RegExp(nets[0].range + " m"),
  );
  assert.match(await p.innerText("#slot-gun"), /Empty/);
  await p.keyboard.press("2");
  await toast("gun slot is empty");

  await p.click("#story");
  assert.match(await p.innerText("dialog"), /submarine[^]*survive[^]*on land/);
  await snap("story");
  await p.click("#dive");
  assert.equal(await p.isVisible("dialog"), false);
  await p.keyboard.press("i");
  assert.equal(await p.isVisible("#dive"), true);
  await p.click("#close");

  // The starting net cannot hold a stonefish, so it is not a goal either.
  await start(10, STONEFISH, 0);
  assert.equal(await p.isVisible("#goal"), false);
  await track(STONEFISH);
  assert.match(await p.innerText("#tag"), /needs a 20 meter long net to catch/);
  await p.keyboard.press("Space");
  await toast("Reef Stonefish needs a 20 meter long net to catch");
  assert.equal(await p.isVisible("#examine"), false);
  assert.equal(await money(), "$10");

  // Shark goals need a gun and show the reward for shooting.
  await start(10, "shark", 1, [], "gun");
  await p.click("#goal-gun");
  await toast("Buy a gun");
  assert.equal(await p.isVisible("#goal"), false);
  await start(10, "shark", 0, ["pistol"], "gun");
  assert.match(await p.innerText("#goal"), /Shoot[^]*Shark/);
  await snap("shark-goal");

  // Catching the goal pays in full. Switching costs the penalty.
  await start(10, null);
  await track(STONEFISH);
  await pickGoal(STONEFISH, "net");
  await p.keyboard.press("j");
  assert.equal(await p.isVisible("dialog"), false);
  await p.keyboard.press("Space");
  await p.waitForSelector("#examine", { timeout: 10000 });
  let cash = 10 + goalReward(STONEFISH);
  assert.equal(await p.textContent("#money"), dollars(cash));
  await p.click("#release");
  // Crustaceans and mollusks count too.
  for (const id of [CLEANER_SHRIMP, CLAM]) {
    await start(10, null);
    await track(id);
    await pickGoal(id, "net");
    assert.match(await p.innerText("#goal"), new RegExp("Catch[^]*" + species[id][0]));
    await p.keyboard.press("Space");
    await p.waitForSelector("#examine", { timeout: 10000 });
    assert.equal(await p.textContent("#money"), dollars(10 + goalReward(id)));
    await p.click("#release");
  }
  await start(10, STONEFISH);
  await p.click("#goal-net");
  cash = 10 - goalPenalty(STONEFISH);
  assert.equal(await money(), dollars(cash));
  // Closing costs the same and opens the journal again.
  await start(10, STONEFISH);
  await p.keyboard.press("j");
  await toast("Close your goal");
  await snap("goal-open");
  await p.click("#goal-close");
  assert.equal(await money(), dollars(10 - goalPenalty(STONEFISH)));
  assert.equal(await p.isVisible("#goal"), false);
  await p.click("#book");
  assert.equal(await p.isVisible("#searchFish"), true);
  await p.click("#close");
  await start(0, STONEFISH);
  await p.click("#goal-net");
  assert.equal(await money(), "$0");

  // Upgrade the net, then buy a rifle and some bullets.
  cash = 1000;
  await start(cash, STONEFISH);
  await p.keyboard.press("p");
  await p.waitForFunction(() => {
    const pictures = [...document.querySelectorAll(".product img")];
    return pictures.length === 9 && pictures.every((i) => i.naturalWidth);
  });
  await snap("shop");
  // Bullets stay locked until you own the gun, and money buys only once.
  await p.click('[data-product="ammo-rifle"]');
  assert.equal(await p.isDisabled('[data-buy="ammo:rifle"]'), true);
  await buy("net-2", "net:2");
  assert.equal(await p.isDisabled('[data-buy="net:2"]'), true);
  await buy("gun-rifle", "gun:rifle");
  assert.match(await p.innerText('[data-product="gun-rifle"]'), /In use/);
  const bought = 6;
  await p.click('[data-product="ammo-rifle"]');
  for (let i = 0; i < bought; i++) await p.click('[data-buy="ammo:rifle"]');
  await p.click("#close");
  cash -= nets[2].price + guns.rifle.price + bought * guns.rifle.ammoPrice;
  assert.equal(await money(), dollars(cash));
  assert.match(
    await p.innerText("#slot-net"),
    new RegExp(nets[2].range + " m"),
  );
  await p.keyboard.press("2");
  assert.match(await p.innerText("#action"), /Fire rifle/);

  // Choosing the gun gives up the net goal. Then ask for the stonefish.
  await p.click("#goal-gun");
  cash -= goalPenalty(STONEFISH);
  assert.equal(await money(), dollars(cash));
  assert.match(await p.innerText("#goal"), /Shoot/);

  // One rifle bullet kills a stonefish, for a share of the reward. Another
  // animal can swim into the line of fire, so aim again if that happens.
  let shots = 0;
  while (await p.isVisible("#goal")) {
    assert.ok(shots++ < bought, "The rifle never hit the goal");
    await aimRifle("gun");
  }
  await toast("Goal complete! · Shot Reef Stonefish");
  await snap("shot");
  cash += goalReward(STONEFISH, true);
  assert.equal(await money(), dollars(cash));
  const saved = await p.evaluate(() => JSON.parse(localStorage.aquaShop));
  assert.equal(saved.ammo.rifle, bought - shots);

  // A net goal stays open when its fish is shot. The gun does not count.
  await p.evaluate(() => {
    const shop = JSON.parse(localStorage.aquaShop);
    shop.ammo.rifle = 6;
    localStorage.aquaShop = JSON.stringify(shop);
  });
  for (let i = 0; i < 6; i++) {
    await aimRifle("net");
    if ((await p.innerText("#toast")).includes("Killed · Reef Stonefish"))
      break;
  }
  assert.match(await p.innerText("#toast"), /Killed · Reef Stonefish/);
  assert.match(await p.innerText("#goal"), /Catch[^]*Stonefish/);
  assert.equal(await money(), dollars(cash));

  // The machine gun starts and stops, then refills after a whole round.
  await p.keyboard.press("p");
  await buy("gun-machineGun", "gun:machineGun");
  await buy("ammo-machineGun", "ammo:machineGun");
  await p.click("#close");
  const bullets = () =>
    p.evaluate(() => JSON.parse(localStorage.aquaShop).ammo.machineGun);
  await p.mouse.click(300, 300);
  await p.waitForTimeout(700);
  await snap("machine-gun");
  await p.mouse.click(300, 300);
  const left = await bullets();
  assert.ok(left > 0 && left < guns.machineGun.ammoPack);
  await p.waitForTimeout(400);
  assert.equal(await bullets(), left);
  await p.keyboard.press("Space");
  await p.waitForFunction(
    () => document.querySelector("#slot-gun").textContent.includes("Refill"),
    null,
    { timeout: 20000 },
  );
  assert.equal(await bullets(), 0);

  // The day octopus sprays ink at a net, and the cloud clears in 4 seconds.
  await start(0, null, 2);
  const inkVisible = () =>
    p.evaluate(async () => {
      const { scene } = await import("/src/world/ocean.js");
      return scene.getObjectByName("Octopus ink").visible;
    });
  await track(70);
  assert.equal(await inkVisible(), false);
  await p.keyboard.press("Space");
  let sprayed = 0;
  const began = Date.now();
  while (Date.now() - began < 7000) {
    if (await p.isVisible("#release")) await p.click("#release");
    if (await inkVisible()) sprayed ||= Date.now();
    else if (sprayed && Date.now() - sprayed > 3500) break;
    await p.waitForTimeout(100);
  }
  assert.ok(sprayed);
  assert.equal(await inkVisible(), false);

  // A shark takes several bullets and can be killed.
  await p.reload();
  const shark = await p.evaluate(async () => {
    const reef = await import("/src/animals/reefLife.js");
    const { V } = await import("/src/world/ocean.js");
    const player = new V(0, -6.2, 0);
    reef.reefLife(0, 0.02, player, 0, false, false, 1000, []);
    const found = !!reef.activeShark();
    reef.killShark(1000);
    return [found, reef.activeShark()];
  });
  assert.deepEqual(shark, [true, null]);

  for (const [width, height] of [
    [1280, 760],
    [960, 600],
    [390, 780],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(300);
    if (!(await p.isVisible("#goal"))) await p.click("#goal-net");
    await snap("hud-" + width);
  }
  assert.deepEqual(errors, []);
  console.log("Goals, money, shop, nets and guns passed.");
} finally {
  await browser.close();
  await server.close();
}
