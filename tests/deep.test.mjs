import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import {
  FLOOR_Y,
  MAX_DEPTH,
  MUD_DEPTH,
  MUD_Y,
  ROW,
  deepLimit,
  insideRock,
  lipAt,
  trenchMiddle,
  wallAt,
} from "../src/world/deepTrench.js";
import { moveDiver } from "../src/world/caves.js";
import { DUMBO, HUMPBACK, WHALE_SHARK, BARRELEYE, balance } from "../src/config/balance.js";
import { deepLife } from "../src/data/deepLife.js";
import { fieldFacts } from "../src/data/fieldFacts.js";
import {
  FIRST_NEW,
  additionalSpawns,
  deepOf,
  habitatDepth,
  isCatchable,
  isDeep,
  species,
  zones,
} from "../src/data/catalog.js";
import { population, rareShark } from "../src/gameplay/encounters.js";
import { moveFish } from "../src/animals/behaviors.js";
import { isGrounded, keepInTrench, moveOnMud, settleDeep, stayNear } from "../src/animals/deepLife.js";
import { risesAtNight } from "../src/animals/nightRise.js";
import { BITE, isPredator } from "../src/animals/predators.js";
import { hazards } from "../src/gameplay/hazards.js";
import { abilityOf, isFeared, speedsOf } from "../src/gameplay/forms.js";
import { bodyOf, moveAs, wayOf } from "../src/gameplay/formMoves.js";
import { maxHealth } from "../src/economy/wallet.js";

const idOf = (name) => species.findIndex(([n]) => n === name);
const reef = () =>
  population([
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ]);
const middleAt = (x, z = 0) => trenchMiddle(x, z);

test("Mud covers the bottom at 100 m and trenches go down to 250 m", () => {
  for (let x = -300; x <= 300; x += 17) {
    // Halfway between two trenches.
    const p = new Vector3(x, -90, middleAt(x) + ROW / 2);
    moveDiver(p, 0, -200, 0);
    assert.equal(p.y, -MUD_DEPTH);
    p.set(x, -90, middleAt(x));
    for (let n = 0; n < 200; n++) moveDiver(p, 0, -1, 0);
    assert.ok(Math.abs(p.y + MAX_DEPTH) < 1e-9, "depth " + p.y);
    for (let n = 0; n < 200; n++) moveDiver(p, 0, 1, 0);
    assert.ok(p.y > -MUD_DEPTH);
  }
});

test("Trenches stay open and never touch each other", () => {
  for (let x = -500; x < 500; x += 3)
    for (const side of [-1, 1]) {
      for (let y = FLOOR_Y; y <= MUD_Y; y += 2) assert.ok(wallAt(x, y, side) > 6);
      assert.ok(lipAt(x, side) < ROW / 3);
    }
});

test("Nobody can swim into the rock, whatever their size", () => {
  for (const body of [0.8, 0.06, 0.3, 1.6]) {
    const p = new Vector3(0, -130, middleAt(0));
    const step = new Vector3();
    for (let n = 0; n < 6000; n++) {
      if (n % 90 === 0) step.randomDirection().multiplyScalar(0.3);
      const before = p.clone();
      moveDiver(p, step.x, step.y, step.z, body);
      if (p.y > -90) step.y = -Math.abs(step.y);
      assert.ok(!insideRock(p.x, p.y, p.z), body + " at " + p.toArray());
      assert.ok(p.distanceTo(before) < 2.6, "No jumps: " + p.distanceTo(before));
    }
  }
});

test("Nets and bullets stop at the mud and the walls", () => {
  const down = new Vector3(0, -1, 0);
  const above = new Vector3(0, -95, middleAt(0) + ROW / 2);
  assert.ok(Math.abs(deepLimit(above, down, 30) - (-95 - MUD_Y)) < 0.02);
  assert.equal(deepLimit(new Vector3(0, -95, middleAt(0)), down, 30), 30);
  const inside = new Vector3(0, -170, middleAt(0));
  const hit = deepLimit(inside, new Vector3(0, 0, 1), 30);
  assert.ok(Math.abs(hit - wallAt(0, -170, 1)) < 0.02);
  assert.equal(deepLimit(new Vector3(0, -50, 0), down, 30), 30);
});

test("22 new species, a barreleye and a dumbo octopus live from 100 to 250 m", () => {
  assert.equal(deepLife.length, 24);
  assert.equal(species[BARRELEYE][0], "Barreleye");
  assert.equal(species[DUMBO][0], "Dumbo Octopus");
  deepLife.forEach(({ entry, depth, plain }) => {
    const id = species.indexOf(entry);
    assert.equal(zones[id], "Deep trench");
    assert.equal(habitatDepth(id), depth);
    assert.ok(depth >= MUD_DEPTH && depth <= MAX_DEPTH);
    assert.equal(!!plain, depth === MUD_DEPTH);
    assert.equal(fieldFacts[entry[1]].length, 3);
    assert.ok(!risesAtNight(id) && isCatchable(id));
  });
  assert.equal(habitatDepth(idOf("Black Dragonfish")), 225);
  assert.equal(zones[idOf("Black Dragonfish")], "Deep trench");
});

test("Deep animals stay near a diver in the trench and out of the rock", () => {
  const school = reef().filter((f) => isDeep(f.i));
  const player = new Vector3(0, -170, middleAt(0));
  settleDeep(school, player);
  const dt = 1 / 20;
  for (let n = 0; n < 20 * 90; n++) {
    // Swim along the trench for a while, then wait.
    if (n < 900) {
      player.x += 5 * dt;
      player.z = middleAt(player.x, player.z);
    }
    for (const f of school) {
      stayNear(f, player);
      if (isGrounded(f.i)) moveOnMud(f, dt, player, false);
      else {
        moveFish(f, dt, player, Math.PI / 2, n < 900 ? 5 : 0, false);
        keepInTrench(f);
      }
      const { x, y, z } = f.position;
      assert.ok([x, y, z, f.heading].every(Number.isFinite));
      assert.ok(!insideRock(x, y, z), species[f.i][0] + " at " + [x, y, z]);
      assert.ok(Math.abs(x - player.x) < 30 && Math.abs(z - player.z) < 42);
      const usual = -habitatDepth(f.i);
      if (isGrounded(f.i)) assert.ok(Math.abs(y - usual) < 1.5, species[f.i][0] + " " + y);
      else assert.ok(y < -100 && y > -251 && Math.abs(y - usual) < 21.5);
    }
  }
});

test("Every deep animal can be played, and crawlers stay out of the trench", () => {
  const school = reef();
  deepLife.forEach(({ ground, plain, kind }, k) => {
    const id = 112 + k,
      f = school[id];
    assert.ok(abilityOf(f).name && speedsOf(f).swim > 0 && bodyOf(f) > 0);
    assert.equal(wayOf(f), ground && kind !== "fish" ? "crawl" : "swim");
    if (!plain || kind === "fish") return;
    const p = new Vector3(0, -100, middleAt(0) + lipAt(0, 1) + 6);
    for (let n = 0; n < 400; n++) moveAs("crawl", p, new Vector3(0, 0, -0.1), 0.05, bodyOf(f));
    assert.ok(p.y > MUD_Y, "Still on the plain at " + p.y);
    // It starts lower than its eyes need, and still walks. The diver that it
    // turns back into stays on the plain too.
    p.y = MUD_Y + 0.4;
    const { z } = p;
    for (let n = 0; n < 60; n++) moveAs("crawl", p, new Vector3(0, 0, 0.05), 0.05, bodyOf(f));
    assert.ok(p.z > z + 2.9);
    const { z: here } = p;
    p.y = MUD_Y + 0.06;
    moveDiver(p, 0, 0, 0);
    assert.ok(p.y === -100 && p.z === here);
    assert.ok(deepOf(id).plain);
  });
  assert.equal(abilityOf(school[WHALE_SHARK]).kind, "dart");
});

test("Whale sharks are peaceful and as tough as whales", () => {
  const school = reef();
  const f = school[WHALE_SHARK];
  assert.equal(maxHealth(f), maxHealth(school[HUMPBACK]));
  assert.equal(maxHealth(f), 240);
  assert.ok(!isPredator(WHALE_SHARK) && !BITE[WHALE_SHARK] && !hazards[WHALE_SHARK]);
  assert.ok(isFeared(f) && !isCatchable(WHALE_SHARK));
  assert.ok(f.girth > 0.5 && f.absent);
  assert.ok(balance.whaleSharks.size < balance.whales.size);
});

test("Sharks do not follow the diver into the deep trench", () => {
  const schedule = { next: 0, active: null };
  assert.equal(rareShark(schedule, 10, new Vector3(0, -180, middleAt(0)), 0), null);
  assert.ok(rareShark(schedule, 10, new Vector3(0, -90, 0), 0).sixgill);
});
