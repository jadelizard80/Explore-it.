// Open both production builds from a subfolder, as the real sites serve them.
// Run "npm run build" and "npm run build:crazygames" first.
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webp": "image/webp",
};
const folders = { "/pages/": "dist", "/crazy/13/": "dist-crazygames" };
const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const base = Object.keys(folders).find((b) => path.startsWith(b));
  try {
    if (!base) throw new Error("Outside the game folder");
    const file = normalize(path.slice(base.length) || "index.html");
    const body = await readFile(join(folders[base], file));
    response.writeHead(200, { "content-type": types[extname(file)] ?? "" });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const origin = "http://127.0.0.1:" + server.address().port;

// Stands in for the real SDK, so the test needs no network.
const fakeSdk = `
  window.calls = [];
  const items = { aquaShop: '{"money":42}' };
  let ready = false, listener;
  const settings = { muteAudio: false };
  const check = () => { if (!ready) throw new Error("not initialized"); };
  window.CrazyGames = { SDK: {
    async init() { await new Promise((r) => setTimeout(r, 200)); ready = true; },
    get environment() { return ready ? "local" : "uninitialized"; },
    data: {
      getItem(k) { check(); return items[k] ?? null; },
      setItem(k, v) { check(); items[k] = v; },
      removeItem(k) { check(); delete items[k]; },
    },
    game: {
      settings,
      gameplayStart() { check(); calls.push("start"); },
      gameplayStop() { check(); calls.push("stop"); },
      addSettingsChangeListener(f) { check(); listener = f; },
    },
  } };
  window.items = items;
  window.setMute = (value) => { settings.muteAudio = value; listener(settings); };`;

const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
async function open(path, sdk) {
  const p = await browser.newPage({ viewport: { width: 907, height: 510 } });
  p.setDefaultTimeout(90000);
  const problems = [],
    outside = [];
  p.on("pageerror", (error) => problems.push(error.message));
  p.on("response", (r) => r.status() >= 400 && problems.push(r.url()));
  p.on("request", (r) => {
    if (/^http/.test(r.url()) && !r.url().startsWith(origin))
      outside.push(r.url());
  });
  await p.route("https://sdk.crazygames.com/**", (route) =>
    sdk
      ? route.fulfill({ contentType: "text/javascript", body: sdk })
      : route.abort(),
  );
  // Remember the audio context, to see whether it is really silent.
  await p.addInitScript(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        window.testAudio = this;
      }
    };
  });
  await p.goto(origin + path, { waitUntil: "networkidle" });
  await p.waitForFunction(() => document.querySelector("#depth").textContent);
  return { p, problems, outside };
}
const journalImages = async (p) => {
  await p.click("#book");
  await p.waitForFunction(() => {
    const images = [...document.querySelectorAll("dialog .item img")];
    return images.length > 90 && images.every((i) => i.naturalWidth);
  });
};
const audioState = (p, state) =>
  p.waitForFunction((s) => window.testAudio?.state === s, state);
try {
  {
    const { p, problems, outside } = await open("/pages/");
    await journalImages(p);
    assert.deepEqual(problems, []);
    assert.deepEqual(outside, [], "The website loads nothing from other sites");
    await p.close();
  }
  {
    const { p, problems } = await open("/crazy/13/", fakeSdk);
    assert.equal(await p.innerText("#money"), "$42");
    await p.waitForFunction(() => calls.join() === "start");
    await journalImages(p);
    await p.waitForFunction(() => calls.join() === "start,stop");
    await p.click("#close");
    await p.waitForFunction(() => calls.join() === "start,stop,start");
    await p.click("#goal-net");
    await p.waitForFunction(() => items.aquaGoal && items.aquaGoalMethod);
    assert.equal(await p.evaluate(() => localStorage.length), 0);

    await p.click("#sound");
    await audioState(p, "running");
    await p.evaluate(() => setMute(true));
    await audioState(p, "suspended");
    await p.evaluate(() => setMute(false));
    await audioState(p, "running");
    assert.deepEqual(problems, []);
    await p.close();
  }
  {
    // An ad blocker or a network error can stop the SDK from loading.
    const { p, problems } = await open("/crazy/13/", null);
    await p.click("#goal-net");
    await p.waitForFunction(() => localStorage.aquaGoal);
    assert.deepEqual(problems, []);
    await p.close();
  }
  console.log("Both builds work from a subfolder");
} finally {
  await browser.close();
  server.close();
}
