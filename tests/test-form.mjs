// Right-click animals to become them, in desktop Chrome.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";
import { balance } from "../src/config/balance.js";
import { DOLPHIN, species } from "../src/data/catalog.js";
import { maxHealth } from "../src/economy/wallet.js";
import { BARRACUDA } from "../src/animals/predators.js";
import { LIONFISH, OCTOPUS } from "../src/gameplay/hazards.js";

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
    await p.keyboard.press("q");
    await toast("You are the diver again");
    assert.equal(await text("#hp"), "100");
    assert.equal(await text("#max-hp"), "100");
    assert.equal(await p.isVisible("#ability"), false);
    assert.match(await text("#scan"), /Sonar/);
  }

  // A right click on nothing does not fire the net.
  await p.mouse.click(640, 40, { button: "right" });
  assert.match(await text("#action"), /Fire net/);

  // The dart is faster than a normal swim, and needs a moment to recover.
  await become(4);
  assert.match(await text("#ability"), /Dart/);
  assert.match(await text("#scan"), /Switch back/);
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
  await back();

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
    () => document.querySelector("#max-hp").textContent === "100",
  );

  await become(LIONFISH);
  await p.keyboard.press("f");
  await toast("Venom");
  await back();
  assert.deepEqual(errors, []);
  console.log("Forms, abilities and switching back passed.");
} finally {
  await browser.close();
  await server.close();
}
