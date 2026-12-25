// Play with fingers on phone and tablet screens.
import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright";

const server = await createServer({
  server: { host: "127.0.0.1", port: 5186 },
});
await server.listen();
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const CLOWNFISH = 10, BARRACUDA = 24;
async function play(name, width, height) {
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
  });
  const p = await context.newPage();
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await p.addInitScript(
    () =>
      (localStorage.aquaShop ??=
        '{"net":2,"money":1000,"owned":["machineGun"],"gun":"machineGun","ammo":{"machineGun":100}}'),
  );
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForFunction(() => document.querySelector("#depth").textContent);
  const snap = (view) =>
    p.screenshot({
      path: (process.env.AQUA_SCREENSHOTS ?? "screenshots/") + `touch-${name}-${view}.jpg`,
      quality: 90,
    });
  // Buttons are large enough for a finger, on the screen and apart.
  async function checkLayout(view) {
    const problems = await p.evaluate(() => {
      const list = [
        ...document.querySelectorAll("#hud button, #money, #goal, #health, #isle, #warning"),
      ]
        .filter((el) => el.checkVisibility() && el.id !== "goal-close")
        .map((el) => [el, el.getBoundingClientRect()]);
      const label = (el) => el.id || el.dataset.swim;
      const found = [];
      list.forEach(([a, r], i) => {
        if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight)
          found.push(label(a) + " leaves the screen");
        if (a.tagName === "BUTTON" && Math.min(r.width, r.height) < 44)
          found.push(label(a) + " is too small");
        for (const [b, q] of list.slice(i + 1))
          if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1)
            found.push(label(a) + " covers " + label(b));
      });
      return found;
    });
    assert.deepEqual(problems, [], name + ", " + view);
  }
  const cdp = await context.newCDPSession(p);
  // The fingers on the screen now. Leaving one out lifts it.
  const touch = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const center = async (selector, id) => {
    const b = await p.locator(selector).boundingBox();
    return { x: b.x + b.width / 2, y: b.y + b.height / 2, id };
  };
  const pace = (test) =>
    p.waitForFunction(
      ([least, most]) => {
        const speed = parseFloat(document.querySelector("#pace").textContent) || 0;
        return speed >= least && speed <= most;
      },
      test,
      { timeout: 5000 },
    );
  const heading = () => p.evaluate(() => document.querySelector("#tape").style.transform);
  const tap = (selector) => p.locator(selector).tap();
  async function visit(id) {
    await tap("#book");
    await tap(`[data-id="${id}"]`);
    await tap("#teleport");
  }

  await checkLayout("start");
  await snap("start");
  // Hold Swim, slide to Fast swim, and look around with another finger.
  const swim = await center("#swim", 1),
    fast = await center("#swim-fast", 1);
  await touch("touchStart", swim);
  await pace([2, 3]);
  await touch("touchMove", fast);
  await pace([9, 11]);
  const before = await heading();
  const look = { x: width / 2, y: height / 2, id: 2 };
  await touch("touchStart", fast, look);
  await touch("touchMove", fast, { ...look, x: look.x + 30 });
  await touch("touchMove", fast, { ...look, x: look.x + 60 });
  await p.waitForFunction(
    (before) => document.querySelector("#tape").style.transform !== before,
    before,
  );
  // Lifting the look finger neither stops the swim nor fires the net.
  await touch("touchMove", fast);
  await p.waitForTimeout(300);
  await pace([9, 11]);
  assert.match(await p.innerText("#action"), /Fire net/);
  await touch("touchEnd");
  await pace([0, 0.3]);

  const depth = async () => Number(await p.innerText("#depth"));
  const start = await depth();
  await touch("touchStart", await center('[data-swim="up"]', 3));
  await p.waitForTimeout(500);
  await touch("touchEnd");
  const high = await depth();
  assert.ok(high < start - 0.5);
  await touch("touchStart", await center('[data-swim="down"]', 3));
  await p.waitForTimeout(500);
  await touch("touchEnd");
  assert.ok((await depth()) > high + 0.5);

  await tap("#goal-net");
  await checkLayout("goal");
  await tap("#goal-close");
  await tap("#slot-gun");
  assert.match(await p.innerText("#action"), /Fire machine gun/);
  await checkLayout("gun");
  await tap("#slot-net");

  // Catch a fish with the large button and become it.
  for (let attempt = 0; attempt < 6; attempt++) {
    await visit(CLOWNFISH);
    await p.waitForSelector("#tag");
    await tap("#action");
    const caught = await p.waitForSelector("#release", { timeout: 6000 }).catch(() => null);
    if (!caught) continue;
    if (/ecome/.test(await p.innerText("#release"))) break;
    await tap("#release");
  }
  await tap("#release");
  assert.equal(await p.isVisible("#switch-back"), true);
  await checkLayout("animal");
  await snap("animal");
  await tap("#switch-back");

  // Settings hold what the small screen leaves out, and explain the buttons.
  await tap("#settings");
  assert.match(await p.innerText("dialog"), /Hold to swim fast/);
  await tap("#option-morph");
  assert.equal(await p.getAttribute("#option-morph", "aria-pressed"), "false");
  await snap("settings");
  await tap("#close");

  await visit(BARRACUDA);
  await p.waitForSelector("#warning");
  await checkLayout("danger");
  await snap("danger");
  await tap("#book");
  await tap("#park");
  await checkLayout("sanctuary");
  await snap("sanctuary");
  await tap("#leave-park");

  // Every page stays inside the screen.
  for (const button of ["#shop", "#book", "#settings"]) {
    await tap(button);
    const box = await p.locator("dialog").boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height);
    assert.ok(await p.evaluate(() => {
      const { scrollWidth, clientWidth } = document.querySelector("dialog");
      return scrollWidth <= clientWidth;
    }), button + " scrolls sideways");
    await tap("#close");
  }
  assert.deepEqual(errors, []);
  await context.close();
}
try {
  await Promise.all([play("phone", 390, 780), play("small", 360, 640)]);
  await Promise.all([play("sideways", 844, 390), play("tablet", 820, 1180)]);
  console.log("Touch screens passed.");
} finally {
  await browser.close();
  await server.close();
}
