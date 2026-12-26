// Right-click animals to become them, in desktop Chrome.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { PISTOL, balance } from "../src/config/balance.js";
import { DOLPHIN, FIRST_BIRD, FROG, species } from "../src/data/catalog.js";
import { MUSSEL } from "../src/data/bivalves.js";
import { maxHealth } from "../src/economy/wallet.js";
import { BARRACUDA } from "../src/animals/predators.js";
import { nameOf } from "../src/data/sharks.js";
import { LIONFISH, OCTOPUS, STONEFISH } from "../src/gameplay/hazards.js";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5184 },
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
    localStorage.aquaShop ??= '{"money":0,"net":2,"owned":[]}';
    localStorage.aquaShopOff ??= '{"money":7,"net":2,"owned":["pistol"],"gun":"pistol"}';
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForFunction(() => document.querySelector("#depth").textContent);
  const text = (id) => p.innerText(id);
  const toast = (part) =>
    p.waitForFunction(
      (s) => document.querySelector("#toast").textContent.includes(s),
      part,
      { timeout: 10000 },
    );
  // The journal puts the animal in view, and the sonar tag shows where.
  async function become(id) {
    for (let tries = 0; ; tries++) {
      await p.click("#book");
      await p.click(`[data-id="${id}"]`);
      await p.click("#teleport");
      await p.waitForSelector("#tag");
      const at = await p.evaluate(() => {
        const { left, top } = document.querySelector("#tag").style;
        return [
          (parseFloat(left) / 100) * innerWidth,
          (parseFloat(top) / 100) * innerHeight,
        ];
      });
      await p.mouse.click(...at, { button: "right" });
      const name = species[id][0];
      if ((await text("#place")).startsWith(name + " · ")) break;
      assert.ok(tries < 5, "Could not become " + name);
    }
    assert.equal(await text("#max-hp"), String(maxHealth({ i: id })));
    await p.waitForTimeout(700);
    await p.screenshot({
      path: (process.env.AQUA_SCREENSHOTS ?? "screenshots/") + `form-${id}.jpg`,
      quality: 92,
    });
  }
  async function back() {
    await p.keyboard.press("j");
    await toast("You are the diver again");
    assert.equal(await text("#hp"), "102");
    assert.equal(await text("#max-hp"), "102");
    assert.equal(await p.isVisible("#ability"), false);
    assert.equal(await p.isVisible("#switch-back"), false);
  }

  assert.equal(await p.getAttribute("#morph", "aria-pressed"), "true");
  await p.click("#morph");
  await p.reload();
  await p.waitForFunction(() => document.querySelector("#depth").textContent);
  assert.equal(await p.getAttribute("#morph", "aria-pressed"), "false");
  await p.mouse.click(640, 380, { button: "right" });
  await toast("Turn Morph on");
  await p.click("#morph");

  // A right click on nothing does not fire the net.
  await p.mouse.click(640, 40, { button: "right" });
  assert.match(await text("#action"), /Fire net/);

  // The dart is faster than a normal swim, and needs a moment to recover.
  await become(4);
  assert.match(await text("#ability"), /Dart/);
  assert.equal(await p.isVisible("#switch-back"), true);
  // Q is still sonar.
  await p.keyboard.press("q");
  await toast("Sonar active");
  assert.equal(await p.isVisible("#ability"), true);
  await p.keyboard.press("f");
  await p.waitForFunction(
    () => parseFloat(document.querySelector("#pace").textContent) > 8,
  );
  assert.equal(await p.isDisabled("#ability"), true);
  // The net still works.
  await p.keyboard.press("Space");
  await p.waitForFunction(() =>
    /Net away|Retrieving|Reloading/.test(
      document.querySelector("#action").textContent,
    ),
  );
  await p.waitForFunction(() => {
    document.querySelector("#examine:not([hidden]) #release")?.click();
    return /Fire net/.test(document.querySelector("#action").textContent);
  });
  // A fish stays below the surface.
  await p.keyboard.down("e");
  await p.waitForFunction(
    () => Number(document.querySelector("#depth").textContent) <= 0.4,
  );
  await p.waitForTimeout(500);
  assert.equal(await text("#depth"), "0.4");
  await p.keyboard.up("e");
  await back();

  await become(OCTOPUS);
  await p.keyboard.press("f");
  await toast("Predators lose you for " + balance.forms.hideTime + " s");
  // Morph off is another account, with its own money, gear and journal.
  await p.click("#morph");
  await toast("Morph off account · $7");
  assert.equal(await text("#money"), "$7");
  assert.match(await text("#slot-gun"), /Pistol/);
  assert.equal(await text("#max-hp"), "102");
  assert.equal(await p.isVisible("#ability"), false);
  await p.click("#morph");
  await toast("Morph on account · $0");
  assert.match(await text("#slot-gun"), /Empty/);
  // From the settings page, turning Morph off also ends the form.
  await become(4);
  await p.click("#settings");
  await p.evaluate(() => document.querySelector("#option-morph").click());
  await p.click("#close");
  assert.equal(await p.isVisible("#switch-back"), false);
  assert.equal(await text("#money"), "$7");
  await p.reload();
  await p.waitForFunction(() => document.querySelector("#depth").textContent);
  assert.equal(await text("#money"), "$7");
  await p.click("#morph");
  assert.equal(await text("#money"), "$0");

  await become(BARRACUDA);
  await p.keyboard.press("f");
  await p.waitForFunction(() =>
    /ate|HP|Nothing to bite/.test(document.querySelector("#toast").textContent),
  );
  await back();

  await become(DOLPHIN);
  // Travelling somewhere else also ends the form.
  await p.click("#settings");
  await p.click("#trench");
  await p.waitForFunction(
    () => document.querySelector("#max-hp").textContent === "102",
  );

  await become(LIONFISH);
  await p.keyboard.press("f");
  await toast("Venom");
  await back();

  // Catching an animal turns the player into it, saved or not.
  for (const [button, id] of [
    ["#release", LIONFISH],
    ["#save", STONEFISH],
  ]) {
    await p.click("#book");
    await p.click(`[data-id="${id}"]`);
    await p.click("#teleport");
    await p.waitForSelector("#tag");
    await p.keyboard.press("Space");
    await p.waitForSelector("#examine", { timeout: 10000 });
    const name = await text("#examine h1");
    assert.match(await text(button), /ecome it/);
    await p.click(button);
    assert.ok((await text("#place")).startsWith(name + " · "));
    await toast("Now you are: " + name);
    await back();
    // Without a form, J opens the journal again.
    await p.keyboard.press("j");
    assert.equal(await p.isVisible("#searchFish"), true);
    if (button === "#save")
      assert.match(await text("#entries"), new RegExp(name + "[^]*?Saved"));
    await p.click("#close");
  }
  // The journal turns the player into any animal, caught or not.
  const fromJournal = async (id) => {
    await p.click("#book");
    await p.click(`[data-become="${id}"]`);
    await toast("Now you are: " + species[id][0]);
    assert.ok((await text("#place")).startsWith(species[id][0] + " · "));
    assert.equal(await text("#max-hp"), String(maxHealth({ i: id })));
  };
  // Sharks too, although no net holds them.
  for (const id of ["shark", "Bluntnose Sixgill Shark"]) {
    await p.click("#book");
    await p.click(`[data-become="${id}"]`);
    await toast("Now you are: " + nameOf(id));
    assert.match(await text("#ability"), /Bite/);
    await back();
  }
  await fromJournal(PISTOL);
  await p.keyboard.down("w");
  await p.waitForTimeout(700);
  await p.keyboard.up("w");
  await p.keyboard.down("c");
  await p.waitForFunction(() => /In the nest/.test(document.querySelector("#place").textContent));
  await p.waitForTimeout(600);
  await p.keyboard.up("c");
  await p.screenshot({
    path: (process.env.AQUA_SCREENSHOTS ?? "screenshots/") + "form-nest.jpg",
    quality: 92,
  });
  await back();
  assert.ok(Number(await text("#depth")) < 7.3, "The diver is above the sand");
  await fromJournal(FIRST_BIRD);
  await p.keyboard.down("w");
  await p.waitForTimeout(700);
  await p.keyboard.up("w");
  assert.equal(await text("#depth"), "0.0");
  // Straight from one animal to the next, also from the detail page.
  await fromJournal(FROG);
  await p.click("#book");
  await p.click(`[data-id="${MUSSEL}"]`);
  await p.click("#become");
  await toast("Now you are: " + species[MUSSEL][0]);
  await back();
  await p.click("#morph");
  await p.click("#book");
  assert.equal(await p.locator("[data-become]").count(), 0);
  await p.click(`[data-id="${OCTOPUS}"]`);
  assert.equal(await p.locator("#become").count(), 0);
  await p.click("#teleport");
  await p.waitForSelector("#tag");
  await p.keyboard.press("Space");
  await p.waitForSelector("#examine", { timeout: 10000 });
  assert.equal(await text("#release"), "Release");
  assert.equal(await text("#save"), "Save to sanctuary");
  await p.click("#save");
  await toast("Saved to sanctuary");
  assert.equal(await p.isVisible("#switch-back"), false);
  const [on, off] = await p.evaluate(() =>
    ["aquaLog", "aquaLogOff"].map((key) => Object.keys(JSON.parse(localStorage[key]))),
  );
  assert.ok(on.includes(String(STONEFISH)) && !on.includes(String(OCTOPUS)));
  assert.deepEqual(off, [String(OCTOPUS)]);
  assert.deepEqual(errors, []);
  console.log("Forms, abilities and switching back passed.");
} finally {
  await browser.close();
  await server.close();
}
