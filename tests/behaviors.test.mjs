import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3, PerspectiveCamera, Frustum, Matrix4 } from "three";
import { createSwimmer, moveFish, observePass } from "../src/animals/behaviors.js";

test("A sprint spooks a nearby fish that tolerates a slow approach", () => {
  const fish = createSwimmer([0, 0, -3, 1], 2),
    player = new Vector3();
  moveFish(fish, 0.02, player, 0, 2.3, false);
  assert.equal(fish.panic, 0);
  moveFish(fish, 0.02, player, 0, 8, false);
  assert.ok(fish.panic > 0);
});
test("A long swim replenishes distant waters only after leaving the fish behind", () => {
  const fish = createSwimmer([0, 0, -4, 1], 0),
    player = new Vector3();
  let encounters = 0;
  for (let i = 0; i < 600; i++) {
    player.z -= 0.16;
    const previous = fish.position.clone();
    moveFish(fish, 0.02, player, 0, 8, false);
    if (fish.arrival < 0.04 && fish.position.z < player.z - 8) {
      assert.ok(previous.distanceTo(player) > 48);
      encounters++;
    }
  }
  assert.ok(encounters >= 1);
});
test("Net sweeps across fish and crabs, misses off-axis and stops at 20 m", () => {
  const p = new Vector3(),
    ray = new Vector3(0, 0, -1);
  for (const i of [0, 9]) {
    const f = createSwimmer([0, 0, -4, 1], i);
    assert.equal(hitDistance(p, ray, 2, 3, f), Infinity);
    assert.equal(hitDistance(p, ray, 3, 5, f), 4);
    f.position.x = 1;
    assert.equal(hitDistance(p, ray, 3, 5, f), Infinity);
    f.position.set(0, 0, -20.01);
    assert.equal(hitDistance(p, ray, 19, 20, f), Infinity);
  }
});
import {
  forage,
  patrols,
  patrol,
  population,
  schoolSizes,
  schoolSlot,
  swimInSchool,
} from "../src/gameplay/encounters.js";
test("Swimming forward unlocks distinct individuals and full sardine schools", () => {
  const reef = population(Array.from({ length: 10 }, () => [0, -6, -5, 1]));
  const count = (meters) =>
    reef.filter((f) => !f.unlock || f.unlock <= meters).length;
  assert.ok(count(0) < count(14) && count(14) < count(40));
  const total = schoolSizes.reduce((sum, n) => sum + n, 0);
  assert.equal(schoolSizes.length, 3);
  assert.ok(schoolSizes.every((n) => n >= 10 && n <= 100));
  assert.ok(total >= 120);
  assert.equal(count(40), 48 + total);
  assert.equal(reef.filter((f) => f.i === 8).length, total);
  assert.equal(reef.filter((f) => f.leader === 8).length, schoolSizes[0] - 1);
  assert.equal(reef.filter((f) => f.i === 7).length, 3);
  const sardines = reef.filter((f) => f.leader === 8);
  const leader = reef[8];
  for (let frame = 0; frame < 120; frame++) {
    leader.position.x -= 0.014;
    for (const f of sardines)
      swimInSchool(f, leader, frame / 60, 1 / 60, new Vector3(), 0, false);
  }
  const reach = 2 + 1.3 * Math.cbrt(schoolSizes[0]);
  assert.ok(
    sardines.every((f) => f.position.distanceTo(leader.position) < reach),
  );
  // Even the largest school keeps its fish apart and off the sand.
  const slots = Array.from({ length: 99 }, (_, k) => schoolSlot(k + 1, 100));
  assert.ok(slots.every((s) => Math.abs(s.y) < 1.3 && s.length() < 7));
  const gaps = slots.map((s) =>
    Math.min(...slots.filter((o) => o !== s).map((o) => o.distanceTo(s))),
  );
  assert.ok(gaps.reduce((sum, g) => sum + g, 0) / gaps.length > 0.25);
});
test("A shark warns before catching a stationary diver, and follows a diver sprinting away", () => {
  for (const escape of [false, true]) {
    const shark = { ...patrols()[0], hostile: true };
    const player = new Vector3(0, -6, -7);
    let warned = false,
      hit = false;
    for (let frame = 0; frame < 360; frame++) {
      if (escape && warned) player.z += 10 / 60;
      hit = patrol(shark, player, 1 / 60);
      if (hit) {
        assert.ok(warned);
        break;
      }
      if (shark.alert) warned = true;
    }
    assert.ok(warned);
    assert.equal(hit, !escape);
    if (escape) assert.ok(shark.alert && shark.position.distanceTo(player) > 20);
  }
});
import { scheduleShark, rareShark, provokeShark, crawl } from "../src/gameplay/encounters.js";
import { patchAt } from "../src/world/terrain.js";
import { moveDiver, caveAt, PASSAGE, hasCoral } from "../src/world/caves.js";
import { coralColumns } from "../src/world/coral.js";

test("The reef blocks large scroll jumps from both sides", () => {
  const p = new Vector3(0, -6.2, 0);
  moveDiver(p, 0, -50, 0);
  assert.ok(Math.abs(p.y + 7.25) < 1e-9);
  moveDiver(p, 0, -0.1, 0);
  assert.ok(Math.abs(p.y + 7.25) < 1e-9);
  p.y = -31;
  moveDiver(p, 0, 50, 0);
  assert.equal(p.y, -12.8);
});

test("Caves allow round trips and keep swimmers inside the rock walls", () => {
  for (const { x, z } of [caveAt(0, 0), caveAt(-50, 90), caveAt(100, -100)]) {
    const p = new Vector3(x, -6, z);
    moveDiver(p, 0, -4, 0);
    assert.equal(p.y, -10);
    moveDiver(p, 5, 0, 0);
    assert.ok(Math.abs(p.x - x - PASSAGE) < 1e-9);
    moveDiver(p, 0, -21, 0);
    assert.equal(p.y, -31);
    moveDiver(p, x - p.x, 0, 0);
    moveDiver(p, 0, 25, 0);
    assert.equal(p.y, -6);
  }
});
test("Trenches allow lengthwise swimming, block side walls and round off at both ends", () => {
  for (const sign of [-1, 1]) {
    const p = new Vector3(-sign * 12, -6, -34);
    moveDiver(p, 0, -4, 0);
    assert.equal(p.y, -10);
    moveDiver(p, sign * 24, 0, 0);
    assert.equal(p.x, sign * 12);
    moveDiver(p, sign * 10, 0, 0);
    assert.ok(Math.abs(Math.abs(p.x) - 12 - PASSAGE) < 1e-9);
    moveDiver(p, -sign * 10, 0, 10);
    assert.ok(Math.abs(p.z + 34 - PASSAGE) < 1e-9);
    moveDiver(p, 0, -10, 0);
    assert.equal(p.y, -20);
    moveDiver(p, 0, 14, -2);
    assert.equal(p.y, -6);
    p.set(16 * sign, -6, -34);
    moveDiver(p, 0, -20, 0);
    assert.ok(p.y > -8);
  }
});
test("The mud stops the diver at 100 m and the diver can still rise", () => {
  const p = new Vector3(0, -6.2, -10);
  moveDiver(p, 0, -130, 0);
  assert.equal(p.y, -100);
  moveDiver(p, 0, -0.3, 0);
  assert.equal(p.y, -100);
  moveDiver(p, 0, 3, 0);
  assert.equal(p.y, -97);
});
test("Sharks skip the first 145 m and leave a long gap between patrols", () => {
  const schedule = scheduleShark(),
    p = new Vector3(0, -6, 0);
  for (let m = 0; m < 145; m++)
    assert.equal(rareShark(schedule, m, p, 0), null);
  const start = schedule.next;
  const shark = rareShark(schedule, start, p, 0);
  assert.ok(shark);
  // It stays however long the dive is, until the diver leaves it far behind.
  for (let m = 1; m < 50; m++)
    assert.equal(rareShark(schedule, start + 10 * m, p, 0), shark);
  p.z = shark.position.z + 59;
  assert.equal(rareShark(schedule, start + 500, p, 0), shark);
  p.z += 2;
  assert.equal(rareShark(schedule, start + 500, p, 0), null);
  assert.ok(schedule.next >= start + 745);
});
test("Crabs stay on the sand, and revisiting a grid cell preserves the same coral", () => {
  const p = new Vector3(),
    c = createSwimmer([0, -7.88, -4, 1], 9);
  const first = patchAt(0, -1);
  for (let m = 0; m < 100; m++) {
    p.z = -m;
    crawl(c, 0.1, p, 0);
    patchAt(0, -m);
    assert.equal(c.position.y, -7.88);
  }
  assert.deepEqual(patchAt(0, -1), first);
});

import { inRange, hitDistance } from "../src/gameplay/line.js";
test("Fishing reaches 20 m in three dimensions and rejects longer shots", () => {
  const p = new Vector3(3, -6, 12);
  assert.ok(inRange(p, new Vector3(3, -6, -8)));
  assert.ok(inRange(p, new Vector3(15, -22, 12)));
  assert.ok(!inRange(p, new Vector3(3, -6, -8.01)));
});

import {
  species,
  zones,
  additionalSpawns,
  habitatDepth,
  FIRST_NEW,
  CRAB,
  LOBSTER,
  SHRIMP,
  PRAWN,
} from "../src/data/catalog.js";
import { existsSync } from "node:fs";
import shapesData from "../src/data/fishShapes.json" with { type: "json" };
test("All additions have a unique catch record, image and real movement profile", () => {
  assert.equal(species.length, 136);
  assert.equal(species[HORSESHOE_CRAB][1], "Limulus polyphemus");
  assert.equal(species[CRAB][0], "Reef Crab");
  assert.equal(new Set(species.map((s) => s[1])).size, species.length);
  assert.equal(shapesData.length, LOBSTER - FIRST_NEW);
  const positions = [
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ];
  const wild = population(positions),
    park = population(positions, true);
  assert.deepEqual(
    wild.map((f) => f.i),
    park.map((f) => f.i),
  );
  for (let i = FIRST_NEW; i < species.length; i++) {
    const f = wild[i];
    assert.equal(f.i, i);
    assert.ok(existsSync("public/" + i + ".webp"));
    assert.ok(zones[i]);
    // Birds join an island when they are first seen.
    if (!isAshore(i)) assert.ok(Math.abs(park[i].position.y + 6.2) < 2);
    if (i === MUSSEL || i === BARNACLE || i === URCHIN) assert.equal(f.cruise, 0);
    else assert.ok(f.cruise > 0 && f.power > 0 && f.turn > 0);
    f.position.set(0, 0, -5);
    assert.ok(
      Number.isFinite(
        hitDistance(new Vector3(), new Vector3(0, 0, -1), 4, 6, f),
      ),
    );
  }
});

test("Lobsters walk on sand and shrimp hover above it in the reef and sanctuary", () => {
  for (const park of [true, false]) {
    const reef = population(
      [
        ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
        ...additionalSpawns(),
      ],
      park,
    );
    for (const i of [LOBSTER, AMERICAN_LOBSTER, SHRIMP]) {
      const group = reef.filter((f) => f.i === i);
      assert.equal(group.length, 6);
      for (const f of group) {
        const start = f.position.clone();
        let far = 0;
        for (let n = 0; n < 400; n++) {
          forage(f, 0.025, new Vector3(0, -6, 0), 0, n * 0.025, i, park);
          far = Math.max(far, f.position.distanceTo(start));
        }
        assert.ok(far > 0.01);
        if (i !== SHRIMP) assert.equal(f.position.y, -7.88);
        else assert.ok(f.position.y > -7.6);
      }
    }
  }
});

import {
  BARRACUDA,
  VIPERFISH,
  MAX_HP,
  BITE,
  pursue,
  delayPredator,
} from "../src/animals/predators.js";
test("Predators hit once per charge and retreat before attacking again", () => {
  for (const [id, damage] of [
    ["shark", 40],
    [BARRACUDA, 20],
    [VIPERFISH, 11],
  ]) {
    assert.equal(BITE[id], damage);
    const f =
      id === "shark" ? patrols()[0] : createSwimmer([0, -5, -5, 1.5], id);
    f.position.set(0, -5, -5);
    const player = new Vector3(0, -5, 0);
    let hp = MAX_HP,
      farthest = 0,
      lastHit = -100;
    for (let i = 0; i < 800 && hp > 0; i++) {
      const action = pursue(f, player, 0.06, id === "shark", () => 1);
      if (action === "hit") {
        assert.ok(i - lastHit > 30);
        if (hp < MAX_HP) assert.ok(farthest > 5);
        lastHit = i;
        farthest = 0;
        hp = Math.max(0, hp - BITE[id]);
      }
      if (action === "retreat")
        farthest = Math.max(farthest, f.position.distanceTo(player));
    }
    assert.equal(hp, 0);
    player.z = 40;
    // Only a shark keeps coming.
    const shark = id === "shark";
    assert.equal(!!pursue(f, player, 0.05, shark), shark);
    assert.equal(!!f.alert, shark);
  }
});
test("Fast open-water fish burst away earlier than reef fish", () => {
  for (const id of [23, 33]) {
    const fish = createSwimmer([0, -4, -3.5, 1], id);
    const player = new Vector3(0, -4, 0);
    for (let i = 0; i < 45; i++) moveFish(fish, 1 / 60, player, 0, 0, false);
    assert.ok(fish.speed > 7);
    assert.ok(fish.position.distanceTo(player) > 5);
  }
});

test("Natural predator encounters are spaced out and never duplicated", () => {
  const fish = population([
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ]);
  for (const id of [BARRACUDA, VIPERFISH]) {
    assert.equal(fish.filter((f) => f.i === id).length, 1);
    const f = fish[id];
    assert.ok(
      (id === VIPERFISH && f.unlock === 0) ||
        (f.unlock >= 60 && f.unlock <= 110),
    );
    delayPredator(f, 80);
    assert.ok(f.unlock >= 255 && f.unlock <= 335);
  }
});

test("A predator crossing the moving net between frames is caught", () => {
  const player = new Vector3(),
    ray = new Vector3(0, 0, -1);
  for (const id of [BARRACUDA, VIPERFISH]) {
    const fish = createSwimmer([0, 0, -2.8, 1.7], id);
    fish.heading = 0;
    const start = new Vector3(0, 0, -3.2);
    assert.equal(hitDistance(player, ray, 3, 4, fish), Infinity);
    assert.ok(Number.isFinite(hitDistance(player, ray, 3, 4, fish, start)));
    start.x = fish.position.x = 2;
    assert.equal(hitDistance(player, ray, 3, 4, fish, start), Infinity);
  }
});

import {
  contactDamage,
  restOnSand,
  sandHeight,
  STONEFISH,
  PUFFER,
  LIONFISH,
  EEL,
  RAY,
} from "../src/gameplay/hazards.js";
test("All five contact fish are catchable and hurt only once per approach", () => {
  const fish = population([
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ]);
  for (const [id, damage] of [
    [STONEFISH, 60],
    [PUFFER, 7],
    [LIONFISH, 20],
    [EEL, 30],
    [RAY, 10],
  ]) {
    const f = fish[id],
      player = f.position.clone();
    assert.equal(fish.filter((f) => f.i === id).length, 1);
    assert.equal(contactDamage(f, player), damage);
    assert.equal(contactDamage(f, player), 0);
    player.z += 5;
    assert.equal(contactDamage(f, player), 0);
    assert.ok(
      Number.isFinite(hitDistance(player, new Vector3(0, 0, -1), 0, 10, f)),
    );
    player.z -= 5;
    assert.equal(contactDamage(f, player), damage);
  }
  assert.ok(fish[PUFFER].unlock >= 45 && fish[PUFFER].unlock <= 95);
  const stone = fish[STONEFISH],
    start = stone.position.clone();
  assert.equal(start.y, sandHeight);
  for (let i = 0; i < 100; i++)
    restOnSand(stone, new Vector3(0, -7.25, -i / 10), 0);
  assert.deepEqual(stone.position, start);
  assert.equal(contactDamage(stone, new Vector3()), 0);
  assert.equal(contactDamage(stone, new Vector3(start.x, -7.25, start.z)), 60);
});

import { hunt, digest, moveMoray } from "../src/gameplay/hunting.js";
import { MORAY, OCTOPUS } from "../src/gameplay/hazards.js";
test("Morays and octopuses approach both shellfish and stop feeding between meals", () => {
  for (const id of [MORAY, OCTOPUS])
    for (const kind of [CRAB, BLUE_CRAB, LOBSTER, AMERICAN_LOBSTER]) {
      const predator = createSwimmer([3, -7.65, -4, 1.6], id);
      const prey = createSwimmer([0, -7.88, -4, 1], kind);
      const shrimp = createSwimmer([2, -7.5, -4, 0.5], SHRIMP);
      prey.available = shrimp.available = true;
      predator.hunger = 0;
      for (let n = 0; n < 240 && !prey.meal; n++)
        hunt(predator, [shrimp, prey], 1 / 60);
      assert.ok(prey.meal);
      assert.ok(prey.meal.mouth.distanceTo(prey.position) < 0.35);
      assert.ok(!shrimp.meal);
      assert.equal(hunt(predator, [prey], 1), false);
      assert.equal(digest(prey, 12), false);
      assert.equal(digest(prey, 12), true);
      assert.equal(prey.meal, null);
    }
});
test("A shark can hunt small fish but skips protected animals and crabs", () => {
  const shark = patrols()[0];
  shark.size = 3.4;
  shark.hunger = 0;
  const fish = createSwimmer([-3, -5.8, -13, 0.9], 2);
  const crab = createSwimmer([0, -7.88, -13, 1], CRAB);
  crab.available = true;
  assert.equal(hunt(shark, [fish, crab], 0.05, true), false);
  fish.available = true;
  for (let n = 0; n < 160 && !fish.meal; n++)
    hunt(shark, [crab, fish], 0.02, true);
  assert.equal(fish.meal.by, "Blacktip Reef Shark");
  assert.ok(!crab.meal);
});

test("Stingray glides near the sand and banks without abrupt turns", () => {
  const ray = createSwimmer([0, -7.2, -4, 1.95], RAY);
  const player = new Vector3();
  let maxTurn = 0,
    travel = 0;
  for (let i = 0; i < 3000; i++) {
    const heading = ray.heading;
    moveFish(ray, 0.02, player, 0, 0, true);
    const turn = Math.abs(ray.heading - heading) / 0.02;
    maxTurn = Math.max(turn, maxTurn);
    assert.ok(turn < 0.57);
    assert.ok(ray.position.y > -7.5 && ray.position.y < -7.1);
    travel = Math.max(travel, ray.position.distanceTo(ray.home));
    assert.ok(ray.speed > 0.28);
  }
  assert.ok(travel > 6);
  assert.ok(maxTurn > 0.15);
});

import { isCrab } from "../src/data/catalog.js";
import { openSand } from "../src/animals/crabWalk.js";
import { coastDistance } from "../src/world/islands.js";
import { ledgeAt, takeCover } from "../src/world/shelters.js";
import { caveDistance, MOUTH } from "../src/world/caves.js";
test("Rock shelters stay off cave and trench entrances", () => {
  assert.ok(ledgeAt(0, 0));
  for (let i = -12; i <= 12; i++)
    for (let j = -12; j <= 12; j++) {
      const rock = ledgeAt(i, j);
      if (rock) assert.ok(caveDistance(rock.x, rock.z) > MOUTH + rock.scale);
    }
});
test("Crustaceans retreat, evade hunters under a ledge, then emerge", () => {
  for (const kind of [CRAB, BLUE_CRAB, LOBSTER, AMERICAN_LOBSTER, SHRIMP]) {
    const f = createSwimmer(
      [0.1, kind === SHRIMP ? -7 : -7.88, -4.35, 1],
      kind,
    );
    const diver = new Vector3(0, -7, -3);
    f.available = true;
    if (isLobster(kind)) {
      // Lobsters go in when they are calm, not to escape.
      assert.ok(!takeCover(f, 0.02, diver, false));
      f.cover = true;
    }
    assert.ok(takeCover(f, 0.02, diver, false));
    assert.ok(!f.sheltered);
    for (let i = 0; i < 95; i++) takeCover(f, 0.02, diver, false);
    assert.ok(f.sheltered);
    const hunter = createSwimmer([-2, -7.8, -4.35, 1.6], MORAY);
    hunter.hunger = 0;
    hunter.prey = f;
    hunter.pursuit = 5;
    assert.equal(hunt(hunter, [f], 0.02), false);
    assert.equal(hunter.prey, null);
    // Crabs and lobsters stay under the rock for longer than shrimp.
    const steps = kind === SHRIMP ? 410 : 3400;
    if (kind !== SHRIMP) {
      for (let i = 0; i < 400; i++) takeCover(f, 0.02, diver, false);
      assert.ok(f.sheltered);
    }
    if (isLobster(kind) || isCrab(kind)) {
      for (let i = 0; i < steps; i++) takeCover(f, 0.02, diver, false);
      assert.ok(f.sheltered);
      diver.x += 20;
    }
    for (let i = 0; i < steps && f.refuge; i++)
      takeCover(f, 0.02, diver, false);
    assert.ok(!f.sheltered && !f.refuge);
    assert.ok(f.position.distanceTo(f.home) < 0.01);
  }
});

import { pebbleAt, pebbleSpacing } from "../src/world/shelters.js";
import { ledgeSpacing, prawnLedge, SAND_Y } from "../src/world/caves.js";
test("Large ledges and tiny stones use separate 30 m and 5 m grids", () => {
  assert.equal(ledgeSpacing, 30);
  assert.equal(pebbleSpacing, 5);
  let count = 0;
  for (let i = -8; i <= 8; i++)
    for (let j = -8; j <= 8; j++) {
      const pebble = pebbleAt(i, j);
      if (!pebble) continue;
      count++;
      assert.ok(pebble.scale <= 0.12);
      assert.ok(caveDistance(pebble.x, pebble.z) > MOUTH + 0.25);
    }
  assert.ok(count > 200);
});
test("Coral blocks a sprint and a downward dive but leaves water above open", () => {
  const patch = patchAt(0, -1);
  assert.ok(hasCoral(patch));
  const columns = coralColumns(patch, SAND_Y);
  const front = columns[4];
  const p = new Vector3(front.x, -7.25, front.z + 2);
  moveDiver(p, 0, 0, -4);
  assert.ok(Math.abs(p.z - front.z - front.radius) < 1e-6);
  p.set(front.x, -5, front.z);
  moveDiver(p, 0, -50, 0);
  assert.ok(p.y >= front.top && p.y < -5);
  moveDiver(p, 0, 2, 0);
  moveDiver(p, 0, 0, -2);
  assert.ok(Math.abs(p.z - front.z + 2) < 1e-6);
});

test("Coral leaves the starting cave and trench accessible", () => {
  for (const z of [-10, -34]) {
    const p = new Vector3(0, -6.2, 0);
    moveDiver(p, 0, 0, z);
    assert.ok(Math.hypot(p.x, p.z - z) < 1e-6);
    moveDiver(p, 0, -10, 0);
    assert.ok(p.y < SAND_Y);
  }
});

test("Ledges stop sprints and downward dives but allow sliding and passing above", () => {
  for (const r of [ledgeAt(0, 0), ledgeAt(-2, 3), ledgeAt(1, -1)]) {
    const axis = new Vector3(Math.sin(r.angle), 0, Math.cos(r.angle));
    const center = new Vector3(r.x, SAND_Y + 0.8, r.z);
    const p = center.clone().addScaledVector(axis, 2);
    moveDiver(p, -4 * axis.x, 0, -4 * axis.z);
    assert.ok(p.clone().sub(center).dot(axis) > 0.8);
    const side = new Vector3(axis.z, 0, -axis.x);
    const step = side.clone().multiplyScalar(0.3).addScaledVector(axis, -0.3);
    moveDiver(p, step.x, 0, step.z);
    assert.ok(p.clone().sub(center).dot(side) > 0.25);
    p.set(r.x, -6, r.z);
    moveDiver(p, 0, -60, 0);
    assert.ok(p.y > SAND_Y + 1);
    moveDiver(p, 0, 1, 0);
    moveDiver(p, 4, 0, 0);
    assert.equal(p.x, r.x + 4);
    moveDiver(p, 0, -10, 0);
    // The third ledge has an open trench four metres east of it.
    if (caveDistance(p.x, p.z) < PASSAGE) assert.ok(p.y < SAND_Y);
    else assert.ok(Math.abs(p.y - center.y) < 1e-8);
  }
});

import { burrow, canBurrow } from "../src/animals/burrowing.js";
test("Sand burrowers settle, hide from hunters and return to their original height", () => {
  const diver = new Vector3(0, -7, 0);
  for (const id of [
    CRAB,
    BLUE_CRAB,
    LOBSTER,
    AMERICAN_LOBSTER,
    STONEFISH,
    OCTOPUS,
    RAY,
  ]) {
    const f = createSwimmer([1, id === RAY ? -7.2 : sandHeight, -4, 1], id);
    f.available = true;
    f.digDelay = 0;
    const start = f.position.clone();
    for (let n = 0; n < 100; n++) assert.ok(burrow(f, 0.02, diver));
    assert.ok(f.buried);
    assert.equal(f.position.y, sandHeight);
    if (id === CRAB || id === BLUE_CRAB || isLobster(id)) {
      const hunter = createSwimmer([2, -7.6, -4, 1], MORAY);
      hunter.hunger = 0;
      assert.equal(hunt(hunter, [f], 0.02), false);
    }
    if (id === STONEFISH) {
      const swimmer = new Vector3(1, -7.25, -4);
      assert.equal(contactDamage(f, swimmer), 60);
      assert.equal(contactDamage(f, swimmer), 0);
    }
    // Lobsters wait for the diver to leave.
    const later = diver.clone();
    if (isLobster(id)) later.x += 20;
    for (let n = 0; n < 1000 && f.dig; n++) burrow(f, 0.02, later);
    assert.ok(!f.buried && !f.dig);
    assert.ok(f.position.equals(start));
  }
});
test("Shrimp use ledges only, and no animal digs into an open cave", () => {
  const diver = new Vector3(0, -7, -4);
  for (const id of [SHRIMP, EEL, MORAY]) {
    const f = createSwimmer([1, -7.8, -4, 1], id);
    assert.equal(canBurrow(id), false);
    assert.equal(burrow(f, 30, diver, true), false);
  }
  const crab = createSwimmer([0, -7.88, -10, 1], CRAB);
  assert.equal(burrow(crab, 30, diver, true), false);
});

import { Group } from "three";
import { sandCover } from "../src/animals/burrowing.js";
test("Buried eyes appear in pairs and clear when the animal surfaces", () => {
  for (const id of [
    CRAB,
    BLUE_CRAB,
    LOBSTER,
    AMERICAN_LOBSTER,
    STONEFISH,
    OCTOPUS,
    RAY,
  ]) {
    const scene = new Group(),
      animal = new Group();
    animal.userData.speed = { value: 1 };
    const paint = sandCover(scene, animal, id, null, {}, "");
    const f = createSwimmer([1, sandHeight, -4, 1], id);
    f.dig = { depth: 1 };
    paint(f, true);
    const eyes = scene.children.find((part) => part.isGroup);
    assert.ok(eyes.visible);
    assert.equal(eyes.children.length, 2);
    for (const eye of eyes.children)
      assert.ok(eye.position.y + eyes.position.y > SAND_Y);
    f.dig = null;
    paint(f, false);
    assert.ok(!eyes.visible);
  }
});

test("A startled fish darts, then changes course without swimming back at the diver", () => {
  const player = new Vector3(0, -5, 0);
  for (const pos of [
    [0, -5, -1],
    [0, -4, 0],
    [1, -5, 0],
  ]) {
    const f = createSwimmer([...pos, 1], 2);
    let changes = 0;
    for (let frame = 0; frame < 255; frame++) {
      const before = f.position.clone(),
        goal = f.goal.clone();
      moveFish(f, 1 / 60, player, 0, 0, false);
      const movement = f.position.clone().sub(before);
      assert.ok(movement.dot(before.sub(player)) >= -1e-8);
      if (frame === 30) assert.ok(f.speed > 3);
      if (frame > 100 && !goal.equals(f.goal)) changes++;
    }
    assert.ok(!f.panic && f.wary > 0 && changes > 0);
    assert.ok(f.speed < 1);
    assert.ok(f.position.distanceTo(player) > 3);
  }
});
test("Fish turn away again if the diver cuts across their escape", () => {
  const player = new Vector3(0, -5, 0);
  const f = createSwimmer([0, -5, -1, 1], 2);
  for (let i = 0; i < 25; i++) moveFish(f, 0.02, player, 0, 0, false);
  player.copy(f.goal).sub(f.position).normalize().add(f.position);
  for (let i = 0; i < 75; i++) {
    const d = f.position.distanceTo(player);
    moveFish(f, 0.02, player, 0, 0, false);
    assert.ok(f.position.distanceTo(player) >= d - 1e-8);
  }
  assert.ok(f.position.distanceTo(player) > 2);
});

import { PlaneGeometry } from "three";
import { sealSkin, roundHead } from "../src/models/fishSkin.js";
test("Mirrored fish skins close at cutouts while keeping a solid body", () => {
  const skin = new PlaneGeometry(1, 0.5, 8, 6);
  const p = skin.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.1);
  const pixels = new Uint8Array(16 * 12 * 4).fill(255);
  // An off-centre transparent texel inside the second column and row.
  pixels[(3 * 16 + 3) * 4 + 3] = 0;
  sealSkin(skin, pixels, 16, 12);
  for (const i of [10, 11, 19, 20]) assert.equal(p.getZ(i), 0);
  for (let i = 0; i < p.count; i++) {
    const x = i % 9,
      y = Math.floor(i / 9);
    if (x === 0 || x === 8 || y === 0 || y === 6) assert.equal(p.getZ(i), 0);
  }
  assert.ok(p.getZ(31) > 0.09);
  skin.dispose();
});

test("Rounded snouts meet with continuous shading and retain cheek width", () => {
  const mesh = new PlaneGeometry(1, 0.5, 48, 24);
  const { position, normal } = mesh.attributes;
  for (let i = 0; i < position.count; i++) position.setZ(i, 0.09);
  const pixels = new Uint8Array(192 * 96 * 4).fill(255);
  for (let y = 0; y < 96; y++)
    for (let x = 0; x < 8; x++) pixels[(192 * y + x) * 4 + 3] = 0;
  sealSkin(mesh, pixels, 192, 96);
  roundHead(mesh, pixels, 192, 96);
  const nose = 12 * 49;
  assert.equal(position.getZ(nose), 0);
  assert.equal(normal.getZ(nose), 0);
  assert.ok(normal.getX(nose) < -0.99);
  assert.ok(
    position.getZ(nose + 1) > position.getX(nose + 1) - position.getX(nose),
  );
  for (let i = nose; i < nose + 16; i++) {
    assert.ok(position.getX(i) < position.getX(i + 1));
    assert.ok(position.getZ(i) <= position.getZ(i + 1));
  }
  assert.ok(Math.abs(position.getZ(nose + 16) - 0.09) < 1e-6);
  mesh.dispose();
});

import { SHARK, journalEntry, journalIds, nameOf, sharks } from "../src/data/sharks.js";
import { fieldFacts } from "../src/data/fieldFacts.js";
test("Every journal species has a diet, predator entry and adult size", () => {
  assert.equal(Object.keys(fieldFacts).length, journalIds.length);
  for (const { name, latin } of journalIds.map(journalEntry)) {
    const facts = fieldFacts[latin];
    assert.equal(facts?.length, 3, name);
    assert.ok(
      facts.every((value) => value.trim().length > 0),
      name,
    );
  }
});

function diveView(player = new Vector3(0, -6, 0)) {
  const camera = new PerspectiveCamera(58, 1.6, 0.025, 110);
  camera.position.copy(player);
  camera.updateMatrixWorld();
  return new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
}
test("A crossing rolls once at 30 percent, never once per frame", () => {
  const view = diveView();
  let rolls = 0,
    returns = 0;
  for (let n = 0; n < 100; n++) {
    const fish = createSwimmer([0, -6, -4, 1], 0);
    const roll = () => {
      rolls++;
      return n / 100;
    };
    for (let frame = 0; frame < 130; frame++) {
      const before = fish.position.clone();
      fish.position.x -= 0.05;
      observePass(fish, before, view, roll);
    }
    if (fish.returnTrip) returns++;
  }
  assert.equal(rolls, 100);
  assert.equal(returns, 30);
});
test("A fish swims out of view and remains reachable by following it", () => {
  const diver = new Vector3(0, -6, 0);
  const view = diveView(diver);
  const f = createSwimmer([0, -6, -3, 1], 0);
  f.goal.set(-12, -6, -3);
  f.decision = 22;
  for (let step = 0; step < 400; step++) {
    const before = f.position.clone();
    moveFish(f, 0.02, diver, 0, 0, false);
    observePass(f, before, view, () => 0.9);
    assert.ok(f.position.distanceTo(before) < 0.03);
  }
  assert.ok(!view.containsPoint(f.position));
  assert.ok(!f.returnTrip);
  diver.x = f.position.x;
  assert.ok(diveView(diver).containsPoint(f.position));
  assert.equal(f.arrival, 1);
});
test("A returning fish swims back through the remembered view without teleporting", () => {
  const diver = new Vector3(0, -6, 0);
  const view = diveView(diver);
  const f = createSwimmer([0, -6, -4, 1], 2);
  f.goal.set(-12, -6, -4);
  f.decision = 22;
  let left = false,
    reentered = false;
  for (let step = 0; step < 1200; step++) {
    const before = f.position.clone();
    moveFish(f, 0.02, diver, 0, 0, false);
    observePass(f, before, view, () => 0.1);
    if (f.returnTrip) left = true;
    if (left && view.containsPoint(f.position)) {
      reentered = true;
      break;
    }
    assert.ok(f.position.distanceTo(before) < 0.03);
  }
  assert.ok(left && reentered);
});

test("Barracudas swing around the diver before biting from a new direction", () => {
  for (const dt of [1 / 60, 0.04, 0.08]) {
    const f = createSwimmer([0, -5, -5, 1.75], BARRACUDA);
    const player = new Vector3(0, -5, 0);
    let first,
      arc = 0,
      hits = 0;
    for (let i = 0; i < 8 / dt; i++) {
      const before = f.position.clone().sub(player);
      const action = pursue(f, player, dt, false, () => 1);
      const after = f.position.clone().sub(player);
      assert.ok(after.distanceTo(before) <= dt * 6.4 + 0.001);
      if (action === "retreat") {
        arc += Math.atan2(
          before.x * after.z - before.z * after.x,
          before.dot(after),
        );
      }
      if (action === "hit") {
        hits++;
        if (first) {
          assert.ok(Math.abs(arc) > Math.PI * 0.8);
          assert.ok(first.angleTo(after) > Math.PI / 2);
          break;
        }
        first = after;
      }
    }
    assert.equal(hits, 2);
    player.z += 30;
    assert.equal(pursue(f, player, dt), null);
    assert.equal(f.retreat, null);
  }
});

import { boulderAt, rockWidth } from "../src/world/caves.js";
import { crackAt, createBoulders, hideInCrack, skirtRock } from "../src/world/boulders.js";
test("Giant boulders vary in size, leave cave entrances clear and block the diver", () => {
  const heights = new Set();
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++) {
      const rock = boulderAt(x, z);
      if (!rock) continue;
      heights.add(rock.height);
      assert.ok(rock.height >= 5.1 && rock.height <= 6.8);
      assert.ok(caveDistance(rock.x, rock.z) > MOUTH + rock.radius + 1);
    }
  assert.ok(heights.size > 30);
  const r = boulderAt(0, 0),
    p = new Vector3(r.x, -6, r.z + 5);
  for (let i = 0; i < 15; i++) moveDiver(p, 0, 0, -0.7);
  assert.ok(p.z > r.z + rockWidth(r, (p.y - SAND_Y) / r.height));
  p.set(r.x, -1, r.z);
  moveDiver(p, 0, -30, 0);
  assert.ok(p.y > SAND_Y + r.height);
});
test("Fish swim through real cracks, avoid sharks inside, then leave cover", () => {
  const scene = new Group(),
    b = createBoulders(scene, null, {}, "");
  const rock = boulderAt(0, 0),
    diver = new Vector3(0, -6, 0);
  b.update({ position: diver }, false);
  scene.updateMatrixWorld();
  for (let k = 0; k < 3; k++) {
    const spot = crackAt(rock, k);
    const dir = spot.inside.clone().sub(spot.entrance).normalize();
    const limit = b.netLimit(spot.entrance, dir, 10);
    assert.ok(limit > spot.inside.distanceTo(spot.entrance) && limit < 4);
    const f = createSwimmer([...spot.entrance.toArray(), 0.68], 0);
    f.available = true;
    const school = [f];
    for (let i = 0; i < 60; i++) hideInCrack(f, diver, school, 0.02);
    assert.ok(f.sheltered && f.position.distanceTo(spot.inside) < 0.01);
    const shark = patrols()[0];
    shark.hunger = 0;
    shark.position.copy(spot.entrance);
    assert.equal(hunt(shark, school, 0.02, true), false);
    const other = createSwimmer([...spot.entrance.toArray(), 0.6], 2);
    assert.equal(hideInCrack(other, diver, school, 0.02), false);
    for (let i = 0; i < 460; i++) hideInCrack(f, diver, school, 0.02);
    assert.ok(!f.sheltered && !f.crack);
    assert.ok(f.position.distanceTo(spot.entrance) < 0.01);
  }
});

test("Giant rocks leave at least 30 metres of open water between their edges", () => {
  let pairs = 0;
  for (let i = -12; i <= 12; i++)
    for (let j = -12; j <= 12; j++) {
      const a = boulderAt(i, j);
      if (!a) continue;
      for (const [x, z] of [
        [i + 1, j],
        [i, j + 1],
      ]) {
        const b = boulderAt(x, z);
        if (!b) continue;
        const gap =
          Math.hypot(a.x - b.x, a.z - b.z) - a.radius - b.radius - 0.7;
        assert.ok(gap >= 30);
        pairs++;
      }
    }
  assert.ok(pairs > 100);
});

import { stars, FIRST_STAR, creep } from "../src/animals/stars.js";
test("Starfish creep 3 cm per minute while both brittle stars row faster on the sand", () => {
  const paths = stars.map(({ spawn }, index) => {
    const f = createSwimmer(spawn, FIRST_STAR + index);
    let length = 0;
    const previous = f.position.clone();
    for (let frame = 0; frame < 1800; frame++) {
      creep(f, 1 / 30);
      assert.equal(f.position.y, SAND_Y + 0.01);
      assert.ok(caveDistance(f.position.x, f.position.z) > MOUTH + 0.5);
      length += previous.distanceTo(f.position);
      previous.copy(f.position);
    }
    return length;
  });
  assert.ok(Math.abs(paths[0] - 0.03) < 0.0001);
  assert.ok(paths[1] > 2 && paths[2] > paths[1]);
});

import { goalFish, pickGoal } from "../src/gameplay/goals.js";
test("Fish goals pick a different catchable fish and exclude invertebrates", () => {
  assert.equal(goalFish.filter((id) => !isBird(id)).length, 93);
  assert.equal(goalFish.length, 93 + birds.length);
  for (const id of [
    CRAB,
    LOBSTER,
    SHRIMP,
    PISTOL,
    TIGER_PISTOL,
    OCTOPUS,
    FIRST_STAR,
    FIRST_STAR + 1,
    FIRST_STAR + 2,
  ])
    assert.ok(!goalFish.includes(id));
  for (const id of goalFish) {
    const next = pickGoal(id);
    assert.notEqual(next, id);
    assert.ok(goalFish.includes(next));
    assert.ok(Number.isFinite(habitatDepth(id)));
  }
});

import { SARDINE } from "../src/data/catalog.js";
test("Sardines, threats and large fish stay outside rock cracks even when startled", () => {
  const rock = boulderAt(0, 0),
    ledge = ledgeAt(0, 0);
  const spot = crackAt(rock, 0);
  const swimmers = [
    SARDINE,
    BARRACUDA,
    VIPERFISH,
    PUFFER,
    LIONFISH,
    STONEFISH,
    EEL,
    RAY,
    MORAY,
    23,
  ].map((id) => createSwimmer([...spot.entrance.toArray(), 0.45], id));
  swimmers.push(createSwimmer([...spot.entrance.toArray(), 1.1], 0));
  const shark = patrols()[0];
  shark.size = 3.4;
  shark.position.copy(spot.entrance);
  swimmers.push(shark);
  for (const f of swimmers) {
    f.panic = 1;
    assert.equal(hideInCrack(f, spot.entrance, [f], 0.05), false);
    assert.ok(!f.crack && !f.sheltered);
    f.position.copy(spot.inside);
    skirtRock(f);
    const distance = Math.hypot(f.position.x - rock.x, f.position.z - rock.z);
    assert.ok(
      distance - f.size / 2 >=
        rockWidth(rock, (f.position.y - SAND_Y) / rock.height),
    );
    f.position.set(ledge.x, SAND_Y + 0.4, ledge.z);
    skirtRock(f);
    assert.ok(
      Math.hypot(f.position.x - ledge.x, f.position.z - ledge.z) >=
        1.2 * ledge.scale + f.size / 2,
    );
  }
});

test("Sharks patrol their own side of 50 m and break off cross-boundary chases", () => {
  for (const depth of [49, 50, 50.01, 70, 100]) {
    const player = new Vector3(0, -depth, 0);
    const s = rareShark(scheduleShark(), 200, player, 0, () => 0);
    assert.equal(s.sixgill, depth > 50);
    const checkDepth = () =>
      assert.ok(
        s.sixgill
          ? s.position.y < -50 && s.position.y >= -100
          : s.position.y >= -50,
      );
    checkDepth();
    player.z = -11;
    let hit = false;
    for (let i = 0; i < 200; i++) {
      hit = patrol(s, player, 0.02);
      checkDepth();
      if (hit) break;
    }
    assert.ok(hit);
    player.y = s.sixgill ? -50 : -50.1;
    for (let i = 0; i < 300; i++) {
      assert.equal(patrol(s, player, 0.02), false);
      assert.equal(s.alert, 0);
      checkDepth();
    }
  }
});
test("Neither shark hunts fish across the 50 m boundary", () => {
  for (const depth of [50, 51]) {
    const s = rareShark(
      scheduleShark(),
      200,
      new Vector3(0, -depth, 0),
      0,
    );
    const prey = createSwimmer([0, s.sixgill ? -49 : -51, -17, 0.52], 0);
    prey.available = true;
    s.hunger = 0;
    assert.equal(hunt(s, [prey], 0.02, true), false);
    assert.ok(!s.prey);
  }
});

import { changeDepth } from "../src/animals/behaviors.js";
test("A depth excursion rolls once, with 99 of 100 fish returning home", () => {
  let rolls = 0,
    settled = 0;
  for (let i = 0; i < 100; i++) {
    const f = createSwimmer([0, -31, -4, 1], 7);
    f.depthDelay = 1;
    const roll = () => {
      rolls++;
      return i / 100;
    };
    changeDepth(f, 0.5, roll);
    assert.equal(f.home.y, -31);
    changeDepth(f, 0.5, roll);
    const away = f.home.y;
    assert.ok(Math.abs(away + 31) >= 1 && Math.abs(away + 31) <= 2);
    assert.equal(f.position.y, -31);
    for (let n = 0; n < 300; n++) changeDepth(f, 0.02, roll);
    assert.equal(f.home.y, away);
    f.position.y = away;
    changeDepth(f, 0.02, roll);
    if (f.home.y === away) settled++;
    else assert.equal(f.home.y, -31);
  }
  assert.equal(rolls, 100);
  assert.equal(settled, 1);
});
test("Depth changes are gradual and respect sand, the shelf and the dive limit", () => {
  const diver = new Vector3(100, 0, 100);
  for (const y of [-7.6, -3.4, -13, -31, -99]) {
    const f = createSwimmer([0, y, -4, 1], 2);
    f.depthDelay = 0;
    changeDepth(f, 0.02, () => 0.995);
    for (let frame = 0; frame < 4500; frame++) {
      const last = f.position.y;
      moveFish(f, 0.02, diver, 0, 0, true);
      assert.ok(Math.abs(f.position.y - last) < 0.025);
      assert.ok(f.position.y >= -100 && f.position.y < 0);
      assert.ok(y < -12 ? f.position.y < -12 : f.position.y > SAND_Y);
    }
    assert.ok(Math.abs(f.position.y - f.home.y) < 0.05);
  }
});

test("Only fish based deeper than 40 m can roam 20 m in either direction", () => {
  for (const [usual, range] of [
    [40, 2],
    [40.1, 20],
    [65, 20],
    [97, 20],
  ]) {
    for (const direction of [1, -1]) {
      const f = createSwimmer([0, -usual, -4, 1], 60);
      f.depthDelay = 0;
      const choices = [direction === 1 ? 0 : 0.9, 1];
      changeDepth(
        f,
        0.02,
        () => 0.995,
        () => choices.shift(),
      );
      const target = Math.max(-99.65, -usual + direction * range);
      assert.equal(f.home.y, target);
      assert.equal(f.position.y, -usual);
      const player = new Vector3(0, -usual, 0);
      for (let frame = 0; frame < 4500; frame++)
        moveFish(f, 0.02, player, 0, 0, true);
      assert.ok(Math.abs(f.position.y - target) < 0.1);
      assert.equal(f.usualY, -usual);
    }
  }
});

test("Returning fish finish even a 20 m round trip before another excursion", () => {
  const player = new Vector3(100, 0, 100);
  for (const y of [-6.2, -65]) {
    const f = createSwimmer([0, y, -4, 1], 60);
    f.depthDelay = 0;
    changeDepth(
      f,
      0.02,
      () => 0.98,
      () => 1,
    );
    const destination = f.home.y;
    let reached = false;
    for (let i = 0; i < 10000; i++) {
      moveFish(f, 0.02, player, 0, 0, true);
      if (Math.abs(f.position.y - destination) < 0.13) reached = true;
      if (f.depthDelay > 0) break;
    }
    assert.ok(reached);
    assert.ok(Number.isFinite(f.depthDelay) && f.depthDelay > 0);
    assert.ok(Math.abs(f.position.y - y) < 0.15);
  }
});

import {
  bivalves,
  HARD_CLAM,
  MANILA,
  MUSSEL,
  SCALLOP,
  BARNACLE,
  moveBivalve,
} from "../src/data/bivalves.js";
test("Both clams creep slower than the starfish and mussels remain anchored", () => {
  for (const id of [HARD_CLAM, MANILA, MUSSEL]) {
    const f = createSwimmer(bivalves[id - HARD_CLAM].spawn, id);
    const start = f.position.clone();
    for (let step = 0; step < 1200; step++) moveBivalve(f, 0.05, start);
    const distance = start.distanceTo(f.position);
    if (id === MUSSEL) assert.equal(distance, 0);
    else assert.ok(distance > 0 && distance < 0.03);
    assert.equal(f.position.y, start.y);
    assert.ok(!goalFish.includes(id));
  }
});
test("Queen scallops make one gentle hop away, settle and wait for the diver to leave", () => {
  const f = createSwimmer(bivalves[SCALLOP - HARD_CLAM].spawn, SCALLOP);
  const start = f.position.clone(),
    diver = start.clone();
  diver.z += 3;
  moveBivalve(f, 0.05, diver);
  assert.ok(start.equals(f.position));
  diver.z -= 2;
  let raised = false;
  for (let step = 0; step < 60; step++) {
    const last = f.position.clone();
    moveBivalve(f, 0.05, diver);
    assert.ok(f.position.distanceTo(last) < 0.055);
    if (f.position.y > start.y + 0.12 && f.clap > 0) raised = true;
    assert.ok(caveDistance(f.position.x, f.position.z) > MOUTH);
  }
  assert.ok(raised);
  assert.equal(f.position.y, start.y);
  assert.ok(f.position.distanceTo(diver) > start.distanceTo(diver));
  const landed = f.position.clone();
  for (let step = 0; step < 100; step++) moveBivalve(f, 0.05, diver);
  assert.ok(landed.equals(f.position));
  assert.ok(!goalFish.includes(SCALLOP));
});

import { clusterAt, settle } from "../src/animals/colonies.js";
import { rockPoint } from "../src/world/boulders.js";
import { balance } from "../src/config/balance.js";
test("Clam clusters cover the sand on a regular grid and avoid obstacles", () => {
  const { clamSpacing } = balance.seabed;
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const c = clusterAt(i, j);
      const inside = (n) =>
        onIsland(n * clamSpacing - 4.4, j * clamSpacing - 6.2);
      // An island can cover a cluster's place on the sand.
      if (inside(i) || inside(i + 1)) continue;
      assert.ok(c, "No cluster at " + i + "," + j);
      assert.ok(caveDistance(c.x, c.z) > MOUTH);
      const next = clusterAt(i + 1, j);
      const gap = Math.hypot(next.x - c.x, next.z - c.z);
      assert.ok(Math.abs(gap - clamSpacing) < 12);
    }
});
test("Mussels and barnacles stay on rocks as the diver travels", () => {
  const positions = [
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ];
  const school = population(positions);
  assert.equal(school[MUSSEL].colony.kind, "ledge");
  assert.equal(school[BARNACLE].colony.kind, "ledge");
  assert.ok(school[MUSSEL].position.distanceTo(new Vector3(0, -6.2, 0)) < 8);
  const player = new Vector3(0, -6.2, 0);
  for (let step = 0; step < 60; step++) {
    player.z -= 2.5;
    player.x += 0.8;
    settle(school, player);
    const near = school.colonies.filter(
      (g) => Math.hypot(g.site.x - player.x, g.site.z - player.z) < 10,
    );
    for (const { kind, site, members } of near)
      for (const f of members) {
        assert.ok(!f.absent);
        assert.ok(f.position.y > SAND_Y);
        const d = Math.hypot(f.position.x - site.x, f.position.z - site.z);
        if (kind === "ledge" && f.i >= MUSSEL) assert.ok(d < 1.8);
        if (kind === "clams") assert.ok(d < 1.5 && !f.pose);
        if (kind === "boulder") {
          const a = Math.atan2(f.home.z - site.z, f.home.x - site.x);
          const [x, , z] = rockPoint(
            site,
            a,
            (f.home.y - SAND_Y) / site.height,
          );
          const surface = Math.hypot(x - site.x, z - site.z);
          assert.ok(
            Math.abs(d - surface) < 0.45,
            "Off the rock by " + (d - surface),
          );
        }
      }
  }
});

import { feed } from "../src/animals/feeding.js";
test("A starfish needs at least ten minutes to eat a mussel, which grows back", () => {
  const { starfish } = balance.seabed;
  assert.ok(starfish.mealMinutes >= 10);
  assert.equal(new Set(stars.map((s) => s.entry[2])).size, 1);
  const positions = [
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ];
  const school = population(positions);
  const { hunter, mussels, routes } = school.colonies.find(
    (g) => g.members[0] === school[MUSSEL],
  );
  assert.equal(hunter, school[FIRST_STAR]);
  const state = { stage: "rest", time: 0, target: 0, eaten: new Map() };
  const dt = 0.25;
  let began, finished;
  for (let time = 0; time < 1500 && !finished; time += dt) {
    const last = hunter.position.clone();
    const done = feed(state, dt, hunter, mussels, routes);
    assert.ok(hunter.position.distanceTo(last) < 0.02, "No jumps");
    if (state.stage === "eat") began ??= time;
    if (done) finished = time;
  }
  assert.ok(finished - began >= 600 - dt);
  assert.ok(state.target > 0 && state.eaten.has(state.target));
  const eaten = state.target;
  assert.ok(hunter.position.distanceTo(mussels[eaten].home) < 0.3);
  for (let time = 0; time < starfish.regrowMinutes * 60 + 1; time++)
    feed(state, 1, hunter, mussels, routes);
  assert.ok(!state.eaten.has(eaten));
});

import { birds, moveBird, startle } from "../src/animals/birds.js";
import {
  AMERICAN_LOBSTER,
  BLOBFISH,
  BLUE_CRAB,
  FIRST_BIRD,
  FLYINGFISH,
  FROG,
  MAHI,
  TADPOLE,
  isAshore,
  isBird,
  isPondAnimal,
  isLobster,
} from "../src/data/catalog.js";
import {
  AFLOAT,
  EYE,
  REACH,
  SHORE,
  groundAt,
  islandAt,
  islandLimit,
  nearestIsland,
  nearestPond,
  rocksOn,
  POND_LEVEL,
  onIsland,
  skirtIsland,
  treesOn,
} from "../src/world/islands.js";

test("Islands stand about 1000 m apart, away from every cave and trench", () => {
  const { spacing, trees } = balance.islands;
  for (let i = -4; i <= 4; i++)
    for (let j = -4; j <= 4; j++) {
      const a = islandAt(i, j);
      for (const b of [islandAt(i + 1, j), islandAt(i, j + 1)]) {
        const gap = Math.hypot(a.x - b.x, a.z - b.z);
        assert.ok(Math.abs(gap - spacing) <= 240, "gap " + gap);
      }
      assert.equal(nearestIsland(a.x, a.z).key, a.key);
      const n = treesOn(a).length;
      assert.ok(n >= trees[0] && n <= trees[1]);
      for (let k = 0; k < 24; k++) {
        const x = a.x + REACH * Math.cos((k * Math.PI) / 12),
          z = a.z + REACH * Math.sin((k * Math.PI) / 12);
        assert.ok(caveDistance(x, z) > MOUTH, "An opening is blocked");
      }
    }
  const counts = new Set();
  for (let i = 0; i < 12; i++) counts.add(treesOn(islandAt(i, 0)).length);
  assert.ok(counts.size > 1, "Islands differ in their number of trees");
});
test("The submarine surfaces, drives over an island and dives again", () => {
  const island = nearestIsland(0, 0);
  const p = new Vector3(island.x, -6, island.z + 30);
  moveDiver(p, 0, 50, 0);
  assert.equal(p.y, AFLOAT);
  let highest = 0;
  // Swerve around the palms.
  for (let k = 0; k < 600; k++) {
    moveDiver(p, k < 300 ? 0.008 : 0, 0, -0.1);
    const ground = groundAt(p.x, p.z);
    assert.ok(p.y >= Math.max(AFLOAT, ground + EYE) - 1e-6);
    highest = Math.max(highest, p.y);
  }
  assert.ok(highest > 2.5);
  assert.ok(p.z < island.z - 25);
  assert.equal(p.y, AFLOAT);
  moveDiver(p, 0, -3, 0);
  assert.ok(p.y < -2);
});
test("The island's cliff stops divers and fish below the surface", () => {
  const island = nearestIsland(0, 0);
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    const p = new Vector3(
      island.x + 24 * Math.cos(a),
      -4,
      island.z + 24 * Math.sin(a),
    );
    for (let n = 0; n < 40; n++)
      moveDiver(p, -0.6 * Math.cos(a), 0, -0.6 * Math.sin(a));
    assert.ok(Math.hypot(p.x - island.x, p.z - island.z) > SHORE);
    assert.ok(Math.abs(p.y + 4) < 1.2);
    const fish = new Vector3(island.x + 2, -5, island.z - 1);
    skirtIsland(fish, 0.4);
    assert.equal(groundAt(fish.x, fish.z), -Infinity);
  }
  // Rays stop at the ground but pass over open water.
  const eye = new Vector3(
    island.x,
    groundAt(island.x, island.z) + EYE,
    island.z,
  );
  assert.ok(islandLimit(eye, new Vector3(0, -1, 0), 15) < 1.5);
  assert.equal(islandLimit(eye, new Vector3(0, 1, 0), 15), 15);
  assert.ok(onIsland(island.x, island.z));
});
test("Six birds in three rarities roost, fly from the diver and stay with the island", () => {
  assert.ok(birds.length >= 5);
  assert.deepEqual([...new Set(birds.map((b) => b.entry[2]))].sort(), [
    "Common",
    "Legendary",
    "Rare",
  ]);
  const flock = population([
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ]).filter((f) => isBird(f.i) && !f.seabird);
  birds.forEach((b, n) =>
    assert.equal(
      flock.filter((f) => f.i === FIRST_BIRD + n).length,
      balance.islands.birds[b.entry[2]],
    ),
  );
  const island = nearestIsland(0, 0);
  const away = new Vector3(island.x, AFLOAT, island.z + 60);
  const style = (f) => birds[f.i - FIRST_BIRD];
  const seen = { flying: 0, resting: 0 };
  for (let time = 0; time < 90; time += 1 / 30)
    for (const f of flock) {
      const before = f.island ? f.position.clone() : null;
      moveBird(f, style(f), 1 / 30, away, island, flock);
      const p = f.position;
      assert.ok([p.x, p.y, p.z, f.heading].every(Number.isFinite));
      assert.ok(p.y > groundAt(p.x, p.z));
      assert.ok(Math.hypot(p.x - island.x, p.z - island.z) < 24);
      if (before) assert.ok(p.distanceTo(before) < 0.4, "No jumps");
      seen[f.flying ? "flying" : "resting"]++;
    }
  assert.ok(seen.flying > 1000 && seen.resting > 1000);
  for (const f of flock) {
    const near = f.position.clone().add(new Vector3(0.5, 0, 0));
    moveBird(f, style(f), 1 / 30, near, island, flock);
    startle(f, near);
    assert.ok(f.flying && f.panic);
  }
  // Travel to the next island and the birds are there too.
  const next = islandAt(1, 0);
  for (const f of flock) {
    moveBird(f, style(f), 1 / 30, away, next, flock);
    assert.ok(Math.hypot(f.position.x - next.x, f.position.z - next.z) < 24);
  }
});
import {
  chooseFlaps,
  chooseReaction,
  reactToDanger,
} from "../src/animals/lobsterEscape.js";
test("Lobsters dart 70%, run 28% and burrow 2% of the time", () => {
  const count = { dash: 0, run: 0, burrow: 0 };
  for (let n = 0; n < 1000; n++) count[chooseReaction((n + 0.5) / 1000)]++;
  assert.deepEqual(count, { dash: 700, run: 280, burrow: 20 });
  assert.deepEqual([0, 0.3, 0.6, 0.99].map(chooseFlaps), [1, 2, 3, 4]);
  // Find open sand, away from rocks, for a fair start.
  const at = [];
  // A seagrass plain has no coral.
  for (let x = -180; x < -100 && !at.length; x += 1)
    for (let z = -50; z < 30 && !at.length; z += 1) {
      const ledge = ledgeAt(Math.round(x / 30), Math.round(z / 30));
      let open = Math.hypot(ledge.x - x, ledge.z - z) > 6;
      for (let a = 0; a < 6.3; a += 0.3)
        for (const r of [0, 1.5, 3, 4, 5])
          open &&= openSand(x + r * Math.cos(a), z + r * Math.sin(a), 0.7);
      if (open) at.push(x, z);
    }
  assert.ok(at.length);
  const far = new Vector3(at[0] + 9, -7.4, at[1]);
  const real = Math.random;
  const speeds = {};
  for (const id of [LOBSTER, AMERICAN_LOBSTER])
    // The danger is either the diver or a predator.
    for (const byDiver of [true, false])
      for (const flaps of [0, 1, 2, 3, 4]) {
        const reaction = flaps ? "dash" : "run";
        const f = createSwimmer([at[0], -7.88, at[1], 0.6], id);
        f.digDelay = 0;
        const danger = new Vector3(at[0] + 1.5, -7.4, at[1]);
        const diver = byDiver ? danger : far;
        const start = f.position.clone();
        let rolls = 0,
          curls = 0,
          curled = false,
          time = 0;
        Math.random = () => (flaps - 0.5) / 4;
        try {
          while (time < 6) {
            time += 0.025;
            const escaping = reactToDanger(f, 0.025, [diver, danger], () => {
              rolls++;
              return reaction;
            });
            if (!escaping) break;
            if (f.flex > 0.9 && !curled) {
              curls++;
              curled = true;
            } else if (f.flex < 0.5) curled = false;
            if (f.position.distanceTo(start) > 0.01)
              assert.ok(
                Math.cos(f.heading) * (flaps ? -1 : 1) > 0.8,
                "Darts tail first and runs head first",
              );
          }
        } finally {
          Math.random = real;
        }
        assert.equal(rolls, 1, "One choice per approach");
        assert.equal(curls, flaps, "Tail flaps");
        assert.equal(f.position.y, -7.88);
        const moved = start.x - f.position.x;
        assert.ok(Math.abs(moved - (flaps ? 1.2 * flaps : 4)) < 0.01);
        speeds[reaction] = moved / time;
        // Safe again, so it may dig when it likes.
        for (let n = 0; n < 40; n++)
          if (!reactToDanger(f, 0.025, [far, danger]))
            burrow(f, 0.025, far, false);
        assert.ok(f.dig);
        // A lobster in the sand stays hidden when something comes close.
        assert.ok(!reactToDanger(f, 0.025, [f.position.clone()]));
      }
  assert.ok(speeds.run < speeds.dash / 2, "Running is slower");
  // Burrowing starts at once, whether the diver or a predator is close.
  for (const chased of [false, true]) {
    const f = createSwimmer([at[0], -7.88, at[1], 0.6], LOBSTER);
    const danger = new Vector3(at[0] + 1.5, -7.4, at[1]);
    assert.ok(!reactToDanger(f, 0.025, [danger], () => "burrow"));
    assert.ok(burrow(f, 0.025, chased ? far : danger, chased));
    assert.ok(f.dig);
  }
});
test("Lobsters do not dig or take cover while they catch their breath", () => {
  const f = createSwimmer([-1.2, -7.88, -3.2, 0.6], LOBSTER);
  f.digDelay = 0;
  f.reaction = "wait";
  const diver = f.position.clone();
  assert.ok(!takeCover(f, 0.02, diver, true));
  assert.ok(!burrow(f, 0.02, diver, true));
});
test("The American lobster moves exactly like the spiny lobster", () => {
  assert.equal(species[AMERICAN_LOBSTER][0], "American Lobster");
  const player = new Vector3(0, -6.2, 0);
  const real = Math.random;
  // Give both the same random numbers, so they choose the same goals.
  const [spiny, american] = [LOBSTER, AMERICAN_LOBSTER].map((id) => {
    let seed = 7;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const f = createSwimmer([1, -7.88, -6, 0.6], id);
    f.heading = 0;
    const path = [];
    try {
      for (let time = 0; time < 40; time += 0.05) {
        forage(f, 0.05, player, 0, time, 3, false);
        path.push(f.position.x, f.position.z, f.heading);
      }
    } finally {
      Math.random = real;
    }
    return path;
  });
  assert.deepEqual(american, spiny);
  assert.ok(new Set(spiny).size > 50);
});

import { GOLDEN_KOI, HORSESHOE_CRAB } from "../src/config/balance.js";
import { movePond, startlePond } from "../src/animals/pondLife.js";
import { hideCrab, moveCrab } from "../src/animals/shoreCrabs.js";
import { createChase, moveChase } from "../src/animals/chase.js";
const wholeSchool = () =>
  population([
    ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
    ...additionalSpawns(),
  ]);

test("Two in five islands have a pond", () => {
  let ponds = 0;
  for (let i = -20; i < 20; i++)
    for (let j = -20; j < 20; j++) ponds += islandAt(i, j).pond;
  assert.ok(Math.abs(ponds / 1600 - balance.islands.pondChance) < 0.04);
  const island = nearestPond(0, 0);
  assert.ok(island.pond);
  assert.ok(groundAt(island.x, island.z) < POND_LEVEL - 0.5);
  for (const t of treesOn(island))
    assert.ok(Math.hypot(t.x - island.x, t.z - island.z) > 3.9);
});
test("Koi, frogs and tadpoles stay in the pond, and no koi swims in the ocean", () => {
  const life = wholeSchool().filter((f) => isPondAnimal(f.i));
  const { koi, frogs, tadpoles } = balance.islands.pond;
  const total = (id) => life.filter((f) => f.i === id).length;
  assert.deepEqual(
    [total(GOLDEN_KOI), total(FROG), total(TADPOLE)],
    [koi, frogs, tadpoles],
  );
  assert.equal(zones[GOLDEN_KOI], "Island");
  const island = nearestPond(0, 0);
  const player = new Vector3(island.x, 3, island.z + 30);
  for (let time = 0; time < 60; time += 1 / 30)
    for (const f of life) {
      const frog = f.i === FROG;
      movePond(f, 1 / 30, player, island, frog);
      if (time > 30 && Math.random() < 0.002) startlePond(f, frog, player);
      const { x, y, z } = f.position;
      assert.ok(Math.hypot(x - island.x, z - island.z) < 4.6);
      assert.ok(y > groundAt(x, z), species[f.i][0]);
      if (!frog) assert.ok(y < POND_LEVEL);
    }
});
test("Blobfish stay near 90 m", () => {
  assert.equal(habitatDepth(BLOBFISH), 90);
  for (const f of wholeSchool().filter((f) => f.i === BLOBFISH)) {
    const player = new Vector3(40, -90, 0);
    for (let time = 0; time < 120; time += 0.05)
      moveFish(f, 0.05, player, 0, 0, false);
    assert.ok(Math.abs(f.position.y + 90) < 2.5);
  }
});
test("Ocean blue crabs crawl across the sand and follow the diver into new areas", () => {
  const school = wholeSchool();
  const blue = school.filter((f) => f.i === BLUE_CRAB && !f.shore);
  assert.equal(blue.length, 6);
  assert.equal(blue[0], school[BLUE_CRAB]);
  assert.equal(habitatDepth(BLUE_CRAB), habitatDepth(CRAB));
  const player = new Vector3(0, -6.2, 0);
  for (const f of blue) {
    const start = f.position.clone();
    let far = 0;
    for (let n = 0; n < 600; n++) {
      crawl(f, 1 / 60, player, 0);
      far = Math.max(far, f.position.distanceTo(start));
    }
    assert.ok(far > 0.3);
    assert.equal(f.position.y, -7.88);
    crawl(f, 0.1, new Vector3(0, -6, -100), 0);
    assert.ok(f.position.z < -100);
    assert.equal(f.position.y, -7.88);
  }
});
test("Shore crabs hide under the rocks from the diver and come out again", () => {
  const crabs = wholeSchool().filter((f) => f.shore && f.i !== HORSESHOE_CRAB);
  const { blue, reef } = balance.islands.crabs;
  assert.equal(crabs.filter((f) => f.i === BLUE_CRAB).length, blue);
  assert.equal(crabs.filter((f) => f.i === CRAB).length, reef);
  const island = nearestIsland(0, 0);
  assert.equal(rocksOn(island).length, balance.islands.rocks);
  const away = new Vector3(island.x, 1, island.z + 60);
  for (const f of crabs) {
    moveCrab(f, 0.05, away, island);
    const close = f.position.clone().add(new Vector3(0.6, 1, 0));
    for (let n = 0; n < 60; n++) moveCrab(f, 0.05, close, island, false, () => "run");
    assert.ok(f.sheltered);
    assert.ok(
      Math.hypot(f.position.x - f.rock.x, f.position.z - f.rock.z) < 0.1,
    );
    for (let n = 0; n < 380 && f.sheltered; n++)
      moveCrab(f, 0.05, away, island);
    assert.ok(!f.sheltered);
  }
});
test("Shore crabs travel between rocks and rest under them on their own", () => {
  const crabs = wholeSchool().filter((f) => f.shore && f.i !== HORSESHOE_CRAB);
  const island = nearestIsland(0, 0);
  const away = new Vector3(island.x, 1, island.z + 60);
  let resting = 0,
    travellers = 0;
  for (const f of crabs) {
    const visited = new Set();
    for (let n = 0; n < 12000; n++) {
      moveCrab(f, 0.05, away, island);
      visited.add(f.rock);
      if (f.sheltered) resting += 1 / 12000 / crabs.length;
      const coast = coastDistance(island, f.position.x, f.position.z);
      assert.ok(coast > 8.5 && coast < 13.6, "On the shore: " + coast);
    }
    // A crab can shuttle between two rocks by chance, but most go farther.
    assert.ok(visited.size >= 2);
    if (visited.size >= 3) travellers++;
  }
  assert.ok(travellers >= crabs.length * 0.6, String(travellers));
  assert.ok(resting > 0.3 && resting < 0.85);
});
for (const [name, member] of [["Reef crabs", isCrab], ["Lobsters", isLobster]])
test(name + " walk to distant goals on open sand and share a ledge", () => {
  // Far enough above that hidden lobsters do not wait for the diver to leave.
  const player = new Vector3(0, -1.5, 0);
  const crabs = wholeSchool().filter((f) => member(f.i) && !f.shore);
  const starts = crabs.map((f) => f.position.clone());
  const far = crabs.map(() => 0);
  let resting = 0, most = 0;
  for (let n = 0; n < 6000; n++) {
    let sharing = 0;
    crabs.forEach((f, k) => {
      const covered = takeCover(f, 0.05, player, false, crabs);
      if (!covered) {
        const clear = openSand(f.position.x, f.position.z, f.size);
        if (isCrab(f.i)) crawl(f, 0.05, player, 0);
        else forage(f, 0.05, player, 0, n * 0.05, k, false);
        if (clear && f.arrival > 0.2)
          assert.ok(openSand(f.position.x, f.position.z, f.size * 0.7));
      }
      if (f.sheltered) {
        resting += 1 / 6000 / crabs.length;
        sharing++;
      }
      far[k] = Math.max(far[k], f.position.distanceTo(starts[k]));
    });
    most = Math.max(most, sharing);
  }
  assert.ok(far.every((d) => d > 3));
  assert.ok(resting > 0.12 && most > 1);
});
import { makeBird } from "../src/models/birdModel.js";
test("Birds show their legs only when they stand or walk", () => {
  for (let k = 0; k < 6; k++) {
    const bird = makeBird(k);
    // The lowest visible point: the feet reach far below the body.
    const lowest = () => {
      bird.updateMatrixWorld(true);
      let y = 0;
      for (const part of bird.children) {
        if (!part.isMesh || !part.visible) continue;
        part.geometry.computeBoundingBox();
        y = Math.min(y, part.geometry.boundingBox.min.y);
      }
      return y;
    };
    assert.ok(lowest() < -0.28);
    bird.userData.setFlight(true);
    assert.ok(lowest() > -0.13);
    bird.userData.setFlight(false);
    assert.ok(lowest() < -0.28);
  }
});
test("Horseshoe crabs stay in the shallow water around the beach", () => {
  const crabs = wholeSchool().filter((f) => f.i === HORSESHOE_CRAB);
  assert.equal(crabs.length, balance.islands.crabs.horseshoe);
  const island = nearestIsland(0, 0);
  const player = new Vector3(island.x, 2, island.z);
  for (const f of crabs) {
    let travelled = 0;
    for (let n = 0; n < 6000; n++) {
      moveCrab(f, 0.05, player, island);
      travelled += f.speed * 0.05;
      if (n % 400 === 399) hideCrab(f);
      const { x, y, z } = f.position;
      const ground = groundAt(x, z);
      assert.ok(ground < -0.2 && ground >= -1, "Shallow water");
      assert.ok(y > ground && y < ground + 0.1, "On the sand");
    }
    assert.ok(travelled > 5);
  }
});
test("Dolphinfish and diving birds eat flying fish and other small fish", () => {
  const eaten = { hunters: 0, birds: 0, others: 0 };
  let glided = 0;
  for (let round = 0; round < 14; round++) {
    const school = wholeSchool();
    for (const f of school) f.unlock = 0;
    const c = createChase();
    // Half of the hunts pass a diver on an island.
    const island = nearestIsland(0, 0);
    const player =
      round % 2 ? new Vector3(island.x, 3, island.z) : new Vector3(0, -3, 0);
    const seen = new Set();
    for (let time = 0; time < 45; time += 1 / 30) {
      const before = new Map(
        c.active
          ? [...c.fliers, ...c.hunters, ...c.birds].map((f) => [
              f,
              f.position.clone(),
            ])
          : [],
      );
      moveChase(c, school, player, 0, 1 / 30, true);
      for (const [f, last] of before) {
        const { x, y, z } = f.position;
        assert.ok([x, y, z, f.heading].every(Number.isFinite));
        if (f.chase && time > 15 && last.distanceTo(player) < 25)
          assert.ok(f.position.distanceTo(last) < 1.2, "No jumps");
        if (f.i === FLYINGFISH && y > 0.3) glided++;
        if (f.chase && !f.seabird && y < -1)
          assert.equal(groundAt(x, z), -Infinity);
      }
      for (const f of school) {
        if (!f.meal || seen.has(f)) continue;
        seen.add(f);
        if (f.meal.by === species[MAHI][0]) {
          assert.equal(f.i, FLYINGFISH);
          eaten.hunters++;
        } else {
          eaten.birds++;
          if (f.i !== FLYINGFISH) eaten.others++;
          assert.ok(species[f.i][4] <= 35);
        }
      }
    }
  }
  assert.ok(glided > 500);
  assert.ok(eaten.hunters > 3, JSON.stringify(eaten));
  assert.ok(eaten.birds > 5, JSON.stringify(eaten));
  assert.ok(eaten.others > 0, JSON.stringify(eaten));
});

import { insideMeadow, meadowAt, nearestMeadow } from "../src/world/meadows.js";
import { grassHeight } from "../src/world/seagrass.js";
test("Seagrass plains are 100 m wide, the nearest one 90 m from the start", () => {
  const { size, nearest } = balance.seagrass;
  assert.deepEqual([size, nearest], [100, 90]);
  let closest = Infinity;
  for (let x = -400; x <= 400; x += 2)
    for (let z = -400; z <= 400; z += 2)
      if (insideMeadow(x, z) >= 0)
        closest = Math.min(closest, Math.hypot(x, z));
  assert.ok(closest >= 90 && closest < 93);
  const { x, z } = nearestMeadow(0, 0);
  assert.ok(insideMeadow(x + 49.9, z) > 0 && insideMeadow(x + 50.1, z) < 0);
  // Plains never touch each other.
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const a = meadowAt(i, j);
      for (const [di, dj] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ]) {
        const b = meadowAt(i + di, j + dj);
        assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.z - b.z)) > 150);
      }
    }
});
test("Grass covers a plain, without coral, boulders or grass in the openings", () => {
  const { x, z } = nearestMeadow(0, 0);
  let grass = 0,
    all = 0;
  for (let a = x - 48; a <= x + 48; a++)
    for (let b = z - 48; b <= z + 48; b++) {
      all++;
      const h = grassHeight(a, b);
      if (h) grass++;
      if (h) assert.ok(caveDistance(a, b) > MOUTH);
    }
  assert.ok(grass / all > 0.6, String(grass / all));
  assert.equal(grassHeight(0, 0), 0);
  for (let i = Math.floor((x - 48) / 6); i < (x + 48) / 6; i++)
    for (let j = Math.floor((z - 48) / 6); j < (z + 48) / 6; j++) {
      const patch = patchAt(i, j);
      if (insideMeadow(patch.x, patch.z) > 0) assert.ok(!hasCoral(patch));
    }
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const rock = boulderAt(i, j);
      if (rock) assert.ok(insideMeadow(rock.x, rock.z) < 0);
    }
});

import { forestAt, insideForest } from "../src/world/kelpForests.js";
import { kelpHeight } from "../src/world/kelp.js";
test("400 m kelp forests start 330 m south and repeat every 2,000 m", () => {
  assert.equal(insideForest(0, 0), -330);
  assert.equal(insideForest(0, 330), 0);
  assert.equal(insideForest(0, 530), 200);
  assert.equal(insideForest(0, 730), 0);
  assert.equal(insideForest(-200, 530), 0);
  assert.equal(insideForest(200, 530), 0);
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const f = forestAt(i, j);
      for (const [a, b] of [
        [1, 0],
        [0, 1],
        [1, 1],
        [1, -1],
      ]) {
        const g = forestAt(i + a, j + b);
        assert.equal(g.x - f.x, a * 2000);
        assert.equal(g.z - f.z, b * 2000);
      }
      for (let x = -200; x <= 200; x += 20)
        for (let z = -200; z <= 200; z += 20) {
          assert.ok(insideMeadow(f.x + x, f.z + z) < 0);
          assert.ok(!onIsland(f.x + x, f.z + z));
        }
    }
});
test("Kelp fills a forest but leaves lanes, openings and boulders clear", () => {
  const { x, z } = forestAt(0, 0);
  let kelp = 0,
    all = 0;
  for (let a = x - 48; a <= x + 48; a++)
    for (let b = z - 48; b <= z + 48; b++) {
      all++;
      const h = kelpHeight(a, b);
      if (!h) continue;
      kelp++;
      assert.ok(caveDistance(a, b) > MOUTH);
      assert.ok(SAND_Y + h * 0.94 * 0.96 > 0, "Reaches the surface");
    }
  assert.ok(kelp / all > 0.45 && kelp / all < 0.95, String(kelp / all));
  assert.equal(kelpHeight(0, 0), 0);
  for (let i = Math.floor((x - 48) / 6); i < (x + 48) / 6; i++)
    for (let j = Math.floor((z - 48) / 6); j < (z + 48) / 6; j++) {
      const patch = patchAt(i, j);
      if (insideForest(patch.x, patch.z) > 0) assert.ok(!hasCoral(patch));
    }
});

test("A moray hunts from a ledge and returns to the same gap after a meal or escape", () => {
  const rock = ledgeAt(0, 0);
  const player = new Vector3(0, -6.2, 0);
  for (const kind of [CRAB, BLUE_CRAB, LOBSTER, AMERICAN_LOBSTER, null]) {
    const eel = createSwimmer([-4.3, -7.37, -5.1, 2.05], MORAY);
    const prey = createSwimmer(
      [rock.x + 2, -7.88, rock.z - 4, 1],
      kind ?? CRAB,
    );
    const school = [eel, prey];
    prey.available = true;
    function until(condition) {
      for (let frame = 0; frame < 900; frame++) {
        const before = eel.position.clone();
        moveMoray(eel, school, player, 1 / 60, true);
        skirtRock(eel);
        assert.ok(before.distanceTo(eel.position) < 0.07);
        if (condition()) return;
      }
      assert.fail("Moray stalled during " + eel.refuge.stage);
    }
    until(() => eel.sheltered);
    const den = eel.position.clone();
    assert.equal(den.x, rock.x);
    assert.equal(den.z, rock.z);
    assert.ok(den.y < SAND_Y + 0.35);
    prey.buried = true;
    eel.hunger = 0;
    moveMoray(eel, school, player, 1 / 60, true);
    assert.ok(eel.sheltered && !eel.prey);
    prey.buried = false;
    until(() => !eel.sheltered);
    assert.equal(eel.prey, prey);
    if (kind === null) prey.buried = true;
    until(() => eel.sheltered);
    assert.equal(!!prey.meal, kind !== null);
    assert.ok(eel.position.distanceTo(den) < 0.001);
    assert.ok(!eel.prey && eel.hunger > 0);
  }
});

import { innerWall } from "../src/animals/prawnCrawl.js";

test("Prawns walk on the inside of the rock and take turns feeding outside", () => {
  const dt = 1 / 30;
  // One of the usual rocks and the small one beside another.
  for (const rock of [ledgeAt(0, 0), ledgeAt(2, -1)]) {
    const prawns = wholeSchool().filter((f) => f.i === PRAWN);
    assert.equal(prawns.length, 6);
    const player = new Vector3(rock.x, -6.2, rock.z + 6);
    const exposed = new Set(),
      onWall = new Set();
    let inside = 0,
      upright = 0,
      last;
    for (let n = 0; n < 30 * 150; n++) {
      last = prawns.map((f) => f.position.clone());
      for (const f of prawns) forage(f, dt, player, 0, n * dt, 0, false);
      for (const [k, f] of prawns.entries()) {
        assert.ok(Math.abs(f.up.dot(f.ahead)) < 1e-6);
        const p = f.position;
        assert.ok(p.y > SAND_Y && p.y < SAND_Y + 0.42);
        assert.ok(Math.hypot(p.x - rock.x, p.z - rock.z) < 1.5 * rock.scale);
        if (n) assert.ok(p.distanceTo(last[k]) < 0.01, "It walks and never jumps");
        if (!f.sheltered) exposed.add(f);
        if (f.crawl.out) continue;
        // Its feet touch the stone.
        const foot = innerWall(f.crawl.a, f.crawl.z, new Vector3());
        const height = SAND_Y + 0.009 + 0.92 * foot.y;
        assert.ok(Math.abs(p.y - 0.166 * f.size * f.up.y - height) < 0.002);
        inside++;
        if (f.up.y > 0.8) upright++;
        else onWall.add(f);
      }
      assert.ok(prawns.filter((f) => !f.sheltered).length <= balance.prawns.outside);
    }
    assert.equal(onWall.size, 6);
    assert.ok(exposed.size >= 4, exposed.size + " fed outside");
    // They hang on the walls and the roof, and hardly ever stand on the sand.
    assert.ok(upright < 0.15 * inside);
  }
});

test("A feeding prawn runs back into the rock when it notices the diver", () => {
  const dt = 1 / 30;
  const rock = ledgeAt(0, 0);
  const far = new Vector3(rock.x, -6.2, rock.z + 6);
  function untilOneIsOut() {
    const prawns = wholeSchool().filter((f) => f.i === PRAWN);
    for (let n = 0; n < 30 * 200; n++) {
      for (const f of prawns) forage(f, dt, far, 0, n * dt, 0, false);
      const out = prawns.find((f) => !f.sheltered);
      if (out) return [prawns, out];
    }
    assert.fail("None went out");
  }
  const [prawns, out] = untilOneIsOut();
  const near = new Vector3(rock.x, SAND_Y + 1.6, rock.z);
  const run = (seconds, player, calm = false) => {
    for (let n = 0; n < seconds * 30; n++)
      for (const f of prawns) forage(f, dt, player, 0, n * dt, 0, calm);
  };
  run(1.5, near);
  assert.ok(out.sheltered && !out.crawl.out);
  // They stay in, still crawling, while the diver is close.
  const places = prawns.map((f) => f.position.clone());
  for (let n = 0; n < 60; n++) {
    run(1, near);
    assert.ok(prawns.every((f) => f.sheltered));
  }
  assert.ok(prawns.every((f, k) => f.position.distanceTo(places[k]) > 0.001));
  // An animal does not scare them.
  let fed = false;
  for (let n = 0; n < 120 && !fed; n++) {
    run(1, near, true);
    fed = prawns.some((f) => !f.sheltered);
  }
  assert.ok(fed);
});

test("The whole prawn group swims clear when a moray takes its ledge", () => {
  const school = wholeSchool();
  const prawns = school.filter((f) => f.i === PRAWN);
  const eel = school[MORAY];
  const player = new Vector3(0, -6.2, 0);
  const first = ledgeAt(0, 0),
    second = prawnLedge(first);
  const distance = (f, r) => Math.hypot(f.position.x - r.x, f.position.z - r.z);
  let time = 0;
  function advance(seconds) {
    for (let n = 0; n < seconds * 60; n++) {
      time += 1 / 60;
      for (const f of prawns) {
        const before = f.position.clone();
        forage(f, 1 / 60, player, 0, time, 0, false, false, eel);
        skirtRock(f);
        assert.ok(before.distanceTo(f.position) < 0.15);
      }
    }
  }
  eel.position.set(first.x, SAND_Y + 0.18, first.z);
  advance(1);
  assert.ok(prawns.every((f) => !f.sheltered && distance(f, first) > 1.5));
  advance(2);
  assert.ok(prawns.every((f) => distance(f, second) < 1.2));
  assert.ok(prawns.filter((f) => f.sheltered).length >= 4);
  eel.position.x -= 5;
  advance(4);
  assert.ok(prawns.every((f) => distance(f, second) < 1.2));
  eel.position.set(second.x, SAND_Y + 0.2, second.z);
  advance(3);
  assert.ok(prawns.every((f) => distance(f, first) < 1.2));
});

import { SAILFISH } from "../src/data/catalog.js";
import { createSailfishHunt, moveSailfish } from "../src/animals/sailfish.js";

test("Sailfish travel near 3 m and take turns catching moving sardines", () => {
  const school = wholeSchool();
  const h = createSailfishHunt(school);
  assert.ok([4, 5].includes(h.members.length));
  assert.equal(h.members[0], school[SAILFISH]);
  assert.equal(habitatDepth(SAILFISH), 3);
  assert.equal(h.shoals.length, balance.sardines.schools);
  const player = new Vector3(0, -3, 0);
  const { leader, fish } = h.shoals[0];
  leader.available = true;
  const prey = fish.slice(0, 4);
  for (const f of prey) f.available = true;
  prey[0].held = true;
  const attackers = new Set();
  let cruising = 0;
  for (let n = 0; n < 60 * 30; n++) {
    const t = n / 60;
    leader.position.set(3 * Math.sin(t * 0.4), -3.55, -7);
    prey.forEach((f, i) => {
      if (!f.meal)
        f.position.copy(leader.position).add(new Vector3(0.4 * i, 0, 0.12 * i));
    });
    moveSailfish(h, player, 0, 1 / 60, true);
    if (h.striker) attackers.add(h.striker);
    for (const f of h.members)
      if (Math.abs(f.position.y + 3) < 0.75) cruising++;
  }
  assert.ok(cruising > 60 * 30 * h.members.length * 0.85);
  assert.ok(attackers.size >= 2);
  assert.ok(!leader.meal && !prey[0].meal);
  const meals = prey.filter((f) => f.meal);
  assert.ok(meals.length >= 2);
  for (const f of meals) {
    assert.equal(f.meal.by, "Sailfish");
    assert.ok(f.meal.mouth.distanceTo(f.position) < 0.4);
  }
});

test("Sailfish abandon a protected target and never hunt in the sanctuary", () => {
  const h = createSailfishHunt(wholeSchool());
  const player = new Vector3(0, -3, 0);
  const { leader, fish } = h.shoals[0];
  leader.position.set(0, -3, -6);
  const prey = fish[0];
  prey.position.copy(leader.position);
  prey.available = true;
  h.wait = 0;
  moveSailfish(h, player, 0, 1 / 60, true);
  assert.equal(h.prey, prey);
  prey.held = true;
  moveSailfish(h, player, 0, 1 / 60, true);
  assert.equal(h.prey, null);
  prey.held = false;
  for (let i = 0; i < 600; i++) moveSailfish(h, player, 0, 1 / 30, false);
  assert.ok(!prey.meal && !h.striker);
});

import { FROGFISH } from "../src/data/catalog.js";
import { crawlOnCoral, perchFrogfish } from "../src/animals/frogfish.js";
import { coralCrest } from "../src/world/coral.js";

test("Frogfish crawl and turn on real coral without drifting into open water", () => {
  const fish = wholeSchool().filter((f) => f.i === FROGFISH);
  assert.ok(fish.length > 1);
  const contact = new Vector3();
  for (const f of fish) {
    const patch = f.perch;
    assert.ok(patch && hasCoral(patch));
    let turns = 0;
    for (let n = 0; n < 1800; n++) {
      const direction = f.direction;
      crawlOnCoral(f, 1 / 30);
      if (direction !== f.direction) turns++;
      assert.ok(f.along > 0.27 && f.along < 0.73);
      coralCrest(patch, f.along, SAND_Y, contact);
      assert.ok(contact.distanceTo(f.position) < f.size * 0.27);
      assert.ok(Number.isFinite(f.heading + f.incline));
    }
    assert.ok(turns >= 2);
    f.position.set(-3, -6, -3);
    perchFrogfish(f);
    assert.deepEqual(f.perch, patchAt(-1, -1));
  }
});

import { DOLPHIN, HUMPBACK, WHALE_SHARK, isCatchable } from "../src/data/catalog.js";
import { createPods, movePods, whaleContact } from "../src/animals/pods.js";
import { localBoulder as rockNear } from "../src/world/caves.js";

test("Dolphins, whales and whale sharks visit, keep clear of the diver and rocks, and leave", () => {
  for (const [id, style] of [
    [DOLPHIN, balance.dolphins],
    [HUMPBACK, balance.whales],
    [WHALE_SHARK, balance.whaleSharks],
  ]) {
    let visits = 0;
    for (let run = 0; run < 6; run++) {
      const pods = createPods(wholeSchool()).filter((p) => p.id === id);
      const [pod] = pods;
      const [least, most] = style.perPod;
      assert.ok(pod.members.length >= least && pod.members.length <= most);
      const player = new Vector3(run * -37, -4, run * 23);
      movePods(pods, player, 0, 0, 1 / 30);
      assert.ok(pod.members.every((f) => f.absent));
      let near = Infinity,
        travel = 1000,
        here = false;
      for (let n = 0; n < 30 * 200; n++) {
        const before = pod.members.map((f) => f.position.clone());
        movePods(pods, player, 0, travel, 1 / 30);
        if (pod.here && !here) visits++;
        else if (here)
          pod.members.forEach((f, k) => {
            const { x, y, z } = f.position;
            assert.ok([x, y, z, f.heading, f.incline].every(Number.isFinite));
            assert.ok(before[k].distanceTo(f.position) < 0.45, "No jumps");
            assert.ok(y <= -style.rise && y > SAND_Y + 1);
            const rock = rockNear(x, z);
            if (rock && id !== DOLPHIN)
              assert.ok(Math.hypot(x - rock.x, z - rock.z) > rock.radius + 1.1);
            near = Math.min(near, f.position.distanceTo(player));
          });
        here = pod.here;
        // Walk away from the first visit, then let the next one come.
        if (!pod.here) travel += 1;
      }
      assert.ok(near < 25, "Close enough to see");
      if (id === HUMPBACK) assert.ok(near > 6.5, "Room to pass: " + near);
    }
    assert.ok(visits >= 6);
  }
});

test("A frightened pod swims away, and a caught or shot member returns with the next one", () => {
  const pods = createPods(wholeSchool()).filter((p) => p.id === DOLPHIN);
  const [pod] = pods;
  const player = new Vector3(0, -4, 0);
  movePods(pods, player, 0, 1000, 1 / 30);
  for (let n = 0; n < 30 * 14; n++) movePods(pods, player, 0, 1000, 1 / 30);
  const start = pod.point.distanceTo(player);
  pod.members[0].panic = 1;
  for (let n = 0; n < 30 * 5; n++) movePods(pods, player, 0, 1000, 1 / 30);
  assert.ok(pod.point.distanceTo(player) > start + 6);
  pod.members[1].absent = true;
  for (let n = 0; n < 30; n++) movePods(pods, player, 0, 1000, 1 / 30);
  assert.ok(pod.members[1].absent);
  const far = new Vector3(400, -4, 0);
  movePods(pods, far, 0, 1000, 1 / 30);
  movePods(pods, far, 0, 5000, 1 / 30);
  assert.ok(pod.members.every((f) => !f.absent));
});

test("Bullets hit the whole whale and divers cannot swim into it", () => {
  const f = wholeSchool()[HUMPBACK];
  assert.ok(!isCatchable(HUMPBACK) && isCatchable(DOLPHIN));
  f.position.set(0, -4, -12);
  f.heading = 0;
  const player = new Vector3(0, -4, 0);
  const aim = (x, y) =>
    hitDistance(player, new Vector3(x, y, -12).normalize(), 0, 30, f, undefined, 30, 0.1);
  for (let x = -3.6; x <= 3.6; x += 0.2) assert.ok(aim(x, 0) < 13, "x " + x);
  assert.ok(aim(0, 0.8) < Infinity);
  assert.equal(aim(0, 2.5), Infinity);
  assert.equal(whaleContact(f, player, new Vector3()), null);
  const inside = new Vector3(2, -4.1, -11.6);
  inside.add(whaleContact(f, inside, new Vector3()));
  assert.equal(whaleContact(f, inside.addScaledVector(new Vector3(0, 0, 1), 0.01), new Vector3()), null);
});

test("Dolphins and whales surface and blow once per breath", () => {
  for (const id of [DOLPHIN, HUMPBACK]) {
    const { breath, rise, depth, spout } =
      id === DOLPHIN ? balance.dolphins : balance.whales;
    const pods = createPods(wholeSchool()).filter((p) => p.id === id);
    const [pod] = pods;
    const player = new Vector3(0, -4, 0);
    const blows = [];
    let highest = -Infinity,
      lowest = 0,
      seen = 0;
    const step = () =>
      movePods(pods, player, 0, 1000, 1 / 30, false, (x, z, height) => {
        assert.equal(height, spout);
        assert.ok(pod.members.some((f) => f.position.y > -rise - 0.3));
        if (Math.hypot(x, z) < 26) seen++;
        blows.push(pod.time);
      });
    step();
    const length = 2 * breath;
    for (let n = 0; n < 30 * length; n++) {
      step();
      highest = Math.max(highest, pod.members[0].position.y);
      lowest = Math.min(lowest, pod.members[0].position.y);
    }
    assert.ok(highest > -rise - 0.2 && lowest < -depth + 0.3);
    // Two full cycles, one breath each per member.
    assert.ok(Math.abs(blows.length - 2 * pod.members.length) <= 2);
    assert.ok(seen > 0, "Close enough to see");
  }
});

test("Hidden lobsters stay hidden until the diver leaves", () => {
  const { stayHidden } = balance.lobsters;
  for (const id of [LOBSTER, AMERICAN_LOBSTER]) {
    const near = new Vector3(0, -5, -4.35),
      far = new Vector3(stayHidden + 9, -5, -4.35);
    // Under a rock.
    const f = createSwimmer([0.1, -7.88, -4.35, 0.6], id);
    f.cover = true;
    for (let n = 0; n < 200; n++) takeCover(f, 0.05, far, false);
    assert.ok(f.sheltered);
    for (let n = 0; n < 20 * 300; n++) {
      takeCover(f, 0.05, near, false);
      assert.ok(f.sheltered);
    }
    for (let n = 0; n < 20 * 70 && f.sheltered; n++)
      takeCover(f, 0.05, far, false);
    assert.ok(!f.sheltered);
    // In the sand, even if it had just started to come out.
    const g = createSwimmer([-1.2, -7.88, 0, 0.6], id);
    g.digDelay = 0;
    const away = new Vector3(10, -6, 0),
      above = new Vector3(-1.2, -6, 0);
    let last = 0;
    for (let n = 0; n < 600; n++) {
      burrow(g, 0.05, away);
      if (g.dig && g.buried && g.dig.depth < last) break;
      last = g.dig?.depth ?? 0;
    }
    assert.ok(g.buried && g.dig.depth < 1);
    for (let n = 0; n < 20 * 300; n++) {
      burrow(g, 0.05, above);
      assert.ok(g.buried);
    }
    for (let n = 0; n < 20 * 30 && g.buried; n++) burrow(g, 0.05, away);
    assert.ok(!g.buried);
  }
});

test("A pod stays with a member that the journal tracks, then swims on clear of the diver", () => {
  for (const id of [DOLPHIN, HUMPBACK]) {
    const pods = createPods(wholeSchool()).filter((p) => p.id === id);
    const [pod] = pods;
    const f = pod.members.at(-1);
    const player = new Vector3(-200, -4, 90);
    f.position.set(player.x + 1, -4, player.z - 12);
    f.heading = Math.PI;
    f.held = true;
    const start = f.position.clone();
    for (let n = 0; n < 180; n++) movePods(pods, player, 0, 0, 1 / 30);
    assert.ok(f.position.equals(start));
    assert.ok(pod.point.clone().setY(start.y).distanceTo(start) < 10);
    f.held = false;
    for (let n = 0; n < 30 * 40; n++) {
      movePods(pods, player, 0, 0, 1 / 30);
      if (id === HUMPBACK) assert.ok(f.position.distanceTo(player) > 8);
    }
  }
});

import { chooseCrabReaction, pinchDamage } from "../src/animals/crabReaction.js";
import { reactCrab } from "../src/animals/lobsterEscape.js";
test("Crabs burrow 30%, run 69% and ignore 1% of approaches", () => {
  const counts = { burrow: 0, run: 0, ignore: 0 };
  for (let i = 0; i < 100; i++) counts[chooseCrabReaction(i / 100)]++;
  assert.deepEqual(counts, { burrow: 30, run: 69, ignore: 1 });
});

test("Reef crabs react once per approach and stay buried near the diver", () => {
  const f = createSwimmer([1, sandHeight, -4, 1], CRAB);
  const near = new Vector3(1, -7, -3);
  const far = new Vector3(20, -7, -3);
  let rolls = 0;
  const choose = () => ["ignore", "burrow", "run"][rolls++];
  for (let i = 0; i < 500; i++) {
    assert.ok(!reactCrab(f, 0.05, near, choose));
    assert.ok(!burrow(f, 0.05, near));
  }
  assert.equal(rolls, 1);
  reactCrab(f, 0.05, far, choose);
  for (let i = 0; i < 500; i++) {
    reactCrab(f, 0.05, near, choose);
    assert.ok(burrow(f, 0.05, near));
  }
  assert.ok(f.buried);
  assert.equal(rolls, 2);
  for (let i = 0; i < 200 && f.dig; i++) {
    reactCrab(f, 0.05, far, choose);
    burrow(f, 0.05, far);
  }
  assert.ok(!f.dig);
  const before = f.position.distanceTo(near);
  for (let i = 0; i < 10; i++) reactCrab(f, 0.05, near, choose);
  assert.ok(f.position.distanceTo(near) > before);
  assert.equal(rolls, 3);
});

test("Shore crabs can bury in place until the diver leaves", () => {
  const f = wholeSchool().find((f) => f.shore && f.i === BLUE_CRAB);
  const island = nearestIsland(0, 0);
  const far = new Vector3(island.x, 1, island.z + 60);
  moveCrab(f, 0.05, far, island);
  const near = f.position.clone();
  for (let i = 0; i < 500; i++)
    moveCrab(f, 0.05, near, island, false, () => "burrow");
  assert.ok(f.sheltered && f.position.equals(near));
  for (let i = 0; i < 15; i++) moveCrab(f, 0.05, far, island);
  assert.ok(!f.sheltered && !f.sandDepth);
});

import { URCHIN } from "../src/config/balance.js";
import { urchinSites, cling } from "../src/animals/urchins.js";
test("Each forest has 30–100 purple urchins on distinct, swaying kelp plants", () => {
  const counts = new Set();
  for (let i=-3;i<=3;i++) for (let j=-3;j<=3;j++) {
    const forest = forestAt(i,j);
    const sites = urchinSites(forest);
    assert.ok(sites.length>=30 && sites.length<=100);
    counts.add(sites.length);
    assert.equal(new Set(sites.map(s=>s.plant.join())).size, sites.length);
    for (const {plant:[x,z,h],up} of sites) {
      assert.ok(kelpHeight(x,z)>0);
      assert.ok(Math.abs(x-forest.x)<200 && Math.abs(z-forest.z)<200);
      assert.ok(SAND_Y+h*up<0);
    }
  }
  assert.ok(counts.size>1);
  const site = urchinSites(forestAt(0,0))[0];
  const f = createSwimmer([0,0,0,0.33],URCHIN);
  cling(f,site,0,new Vector3());
  const start = f.position.clone();
  cling(f,site,2,new Vector3());
  assert.ok(start.distanceTo(f.position)>0);
  assert.ok(f.position.equals(f.home));
});

import { kelpBlocks } from "../src/animals/predators.js";

test("Only 30% of hostile fish enter kelp, with one roll per approach", () => {
  const player = new Vector3(0, -5, 331);
  for (const i of [BARRACUDA, VIPERFISH, undefined]) {
    const f = { i, position: new Vector3(0, -5, 329), alert: 1 };
    let entered = 0, rolls = 0;
    for (let n = 0; n < 100; n++) {
      const roll = () => { rolls++; return n / 100; };
      player.z = 331;
      const blocked = kelpBlocks(f, player, roll);
      if (!blocked) entered++;
      f.position.z = 332;
      for (let frame = 0; frame < 60; frame++)
        assert.equal(kelpBlocks(f, player, roll), blocked);
      player.z = f.position.z = 329;
      assert.equal(kelpBlocks(f, player, roll), false);
    }
    assert.equal(entered, 30);
    assert.equal(rolls, 100);
  }
});

test("Kelp also limits patrols that spawn inside, but leaves deep water alone", () => {
  const player = new Vector3(0, -5, 335);
  const f = { position: new Vector3(0, -4, 340), alert: 0 };
  assert.ok(kelpBlocks(f, player, () => 0.3));
  f.position.y = player.y = -45;
  f.alert = 1;
  assert.ok(!kelpBlocks(f, player, () => assert.fail("Below the kelp")));
});

import { turnFromKelp } from "../src/animals/predators.js";
test("Sailfish and mahi-mahi roll once each and turn away on a blocked approach", () => {
  const player = new Vector3(0, -3, 335);
  for (const id of [SAILFISH, MAHI]) {
    let rolls = 0, entered = 0;
    for (let n = 0; n < 100; n++) {
      const f = createSwimmer([0, -3, 331, 2], id);
      const roll = () => {
        rolls++;
        return n / 100;
      };
      if (!turnFromKelp(f, player, roll)) entered++;
      assert.equal(insideForest(f.position.x, f.position.z) > 0, n < 30);
      for (let frame = 0; frame < 10; frame++) {
        turnFromKelp(f, player, roll);
        f.position.z = 331;
        assert.equal(turnFromKelp(f, player, roll), n >= 30);
      }
    }
    assert.equal(rolls, 100);
    assert.equal(entered, 30);
  }
});

import { relaxLobster, trackStillness } from "../src/animals/lobsterEscape.js";

test("Twenty minutes without moving lets both lobster species leave rock and sand", () => {
  for (const id of [LOBSTER, AMERICAN_LOBSTER]) {
    const player = new Vector3(0, -6, -2);
    const still = trackStillness(player);
    const rock = createSwimmer([0.1, -7.88, -4.35, 0.6], id);
    const sand = createSwimmer([-1.2, -7.88, 0, 0.6], id);
    rock.cover = true;
    sand.digDelay = 0;
    function step(elapsed) {
      const calm = still(elapsed);
      relaxLobster(rock, player, calm);
      relaxLobster(sand, player, calm);
      takeCover(rock, 0.05, player, false);
      burrow(sand, 0.05, player);
    }
    for (let i = 0; i < 1199 * 20; i++) step(0.05);
    assert.ok(rock.sheltered && sand.buried);
    step(0.99);
    assert.ok(rock.sheltered && sand.buried);
    step(0.02);
    assert.ok(!rock.sheltered && rock.refuge.leaving);
    assert.ok(sand.dig.elapsed > sand.dig.duration + sand.dig.wait);
    for (let i = 0; i < 600; i++) step(0.05);
    assert.ok(!rock.refuge && !sand.dig);
    player.y += 0.1;
    step(0.05);
    assert.ok(!rock.diverStill && !sand.diverStill);
    assert.equal(still(1199), false);
    player.x += 1;
    assert.equal(still(1), false);
    assert.equal(still(1200), true);
  }
});

import { YELLOWFIN } from "../src/data/catalog.js";
test("Yellowfin catch moving flying fish and sardines, then pause between meals", () => {
  for (const id of [FLYINGFISH, SARDINE]) {
    const tuna = createSwimmer([0, -3, 0, 2], YELLOWFIN);
    const prey = createSwimmer([5, -2, 0, 0.4], id);
    if (id === SARDINE) prey.leader = SARDINE;
    prey.available = true;
    assert.equal(hunt(tuna, [prey], 1), false);
    tuna.hunger = 0;
    for (let i = 0; i < 240 && !prey.meal; i++) {
      prey.position.z += 1 / 60;
      hunt(tuna, [prey], 1 / 60);
    }
    assert.equal(prey.meal?.by, "Yellowfin Tuna");
    assert.ok(prey.meal.mouth.distanceTo(prey.position) < 0.34);
    assert.ok(tuna.hunger >= 30 && tuna.hunger <= 55);
    prey.meal = null;
    assert.equal(hunt(tuna, [prey], 29), false);
  }
});

test("Yellowfin spare leaders, protected fish and airborne flying fish", () => {
  const tuna = createSwimmer([0, -3, 0, 2], YELLOWFIN);
  const school = [SARDINE, MAHI, FLYINGFISH, FLYINGFISH].map((id) =>
    createSwimmer([4, -1, 0, 0.4], id),
  );
  for (const f of school) f.available = true;
  school[2].held = true;
  school[3].position.y = 0.4;
  tuna.hunger = 0;
  assert.equal(hunt(tuna, school, 0.02), false);
  school[3].position.y = -1;
  for (let frame = 0; frame < 65 && !tuna.prey; frame++)
    hunt(tuna, school, 1 / 60);
  assert.equal(tuna.prey, school[3]);
  school[3].position.y = 0.1;
  assert.equal(hunt(tuna, school, 0.02), false);
  assert.ok(!tuna.prey && !school[3].meal);
});

import { PISTOL, WATCHMAN, TIGER_PISTOL, YELLOW_WATCHMAN } from "../src/config/balance.js";
import { denAt, gobyCount, movePair, updatePairs } from "../src/animals/burrowPairs.js";

test("The watchman warns the digging shrimp, dives second and checks outside first", () => {
  const school = wholeSchool(), pair = school.pairs[0];
  assert.equal(pair.shrimp, school[PISTOL]);
  assert.equal(pair.goby, school[WATCHMAN]);
  const advance = (frames, distance) => {
    for (let n=0;n<frames;n++) movePair(pair, 1/60, distance);
  };
  const start = pair.shrimp.position.clone();
  advance(45, 4);
  assert.ok(pair.shrimp.digging && start.distanceTo(pair.shrimp.position) > 0.01);
  advance(1, 2.3);
  assert.ok(pair.goby.warning && !pair.shrimp.digging);
  advance(40, 2.3);
  assert.ok(pair.shrimp.sheltered && !pair.goby.sheltered);
  advance(60, 1);
  assert.ok(pair.goby.sheltered && pair.shrimp.sheltered);
  advance(180, 5);
  assert.ok(!pair.goby.sheltered && pair.shrimp.sheltered);
  advance(120, 5);
  assert.ok(pair.shrimp.digging && !pair.shrimp.sheltered);
  pair.goby.meal = {};
  advance(1, 2.3);
  assert.equal(pair.lookout, pair.gobies[1]);
  assert.ok(pair.lookout.warning);
  for (const guard of pair.gobies) guard.meal = {};
  advance(300, 5);
  advance(60, 2.3);
  assert.ok(pair.shrimp.digging && !pair.lookout);
});
test("Shared burrows stay on open sand and respond to nearby predators", () => {
  const {pairs}=wholeSchool();
  const player=new Vector3(0,-6,0);
  const center=denAt(0,0);
  for(let i=0;i<40;i++) updatePairs(pairs,player,0.05,[center],false,{});
  assert.ok(pairs[0].goby.sheltered && pairs[0].shrimp.sheltered);
  for(const x of [100,-150,0]){
    player.x=x;
    updatePairs(pairs,player,0.05,[],false,{});
    for(const {center} of pairs) if(center) assert.ok(openSand(center.x,center.z,1.4));
  }
  assert.deepEqual(pairs[0].center,center);
});

import { MANTIS } from "../src/config/balance.js";
import { ambush, smallFish } from "../src/animals/mantis.js";

function mantisEncounter(randomHunt) {
  const shrimp = wholeSchool()[MANTIS];
  assert.equal(shrimp.absent, false);
  shrimp.wait = 0;
  shrimp.randomHunt = randomHunt;
  const { x, y, z } = shrimp.home;
  const fish = createSwimmer([x, y + 0.25, z + 1.9, 0.5], 0);
  fish.available = true;
  fish.hp = 15;
  return { shrimp, fish };
}

test("On rare hunts mantis shrimp hit passing fish once on contact and retreat under the rock", () => {
  const { shrimp, fish } = mantisEncounter(true);
  const tick = () => ambush(shrimp, [fish], 1 / 60, 5);
  for (let frame = 0; frame < 50; frame++) {
    fish.position.x += 0.003;
    if (tick()) break;
    assert.equal(fish.hp, 15);
  }
  assert.ok(shrimp.punch > 0 && fish.panic > 0);
  assert.ok(shrimp.position.distanceTo(fish.position) <= shrimp.size * 0.72 + 0.05);
  assert.equal(fish.hp, 5);
  for (let i = 0; i < 90; i++) tick();
  assert.ok(shrimp.sheltered && shrimp.position.equals(shrimp.home));
  for (let i = 0; i < 240; i++) tick();
  assert.equal(shrimp.sheltered, false);
  assert.equal(fish.hp, 5);
});

test("Mantis shrimp spare protected animals and miss fish that escape", () => {
  const { shrimp, fish } = mantisEncounter(true);
  for (const i of [2, CRAB, MANTIS])
    assert.equal(smallFish({ i }), false);
  ambush(shrimp, [fish], 0.05, 5, false, true);
  assert.equal(shrimp.prey, null);
  for (const key of ["held", "sheltered"]) {
    fish[key] = true;
    ambush(shrimp, [fish], 0.4, 5);
    assert.equal(shrimp.prey, null);
    fish[key] = false;
  }
  shrimp.wait = 0;
  ambush(shrimp, [fish], 0.05, 5);
  assert.equal(shrimp.prey, fish);
  fish.position.x += 4;
  ambush(shrimp, [fish], 0.05, 5);
  assert.equal(shrimp.prey, null);
  assert.equal(fish.hp, 15);
  for (let i = 0; i < 60; i++) ambush(shrimp, [fish], 0.05, 1);
  assert.ok(shrimp.sheltered);
});

import { abilityOf } from "../src/gameplay/forms.js";

test("The mantis morph and rare wild strikes share the same fish damage", () => {
  const { shrimp, fish } = mantisEncounter(true);
  const ability = abilityOf(shrimp);
  assert.equal(ability.kind, "punch");
  fish.hp = ability.damage;
  for (let i = 0; i < 60; i++) ambush(shrimp, [fish], 1 / 60, 5);
  assert.equal(fish.hp, 0);
  assert.ok(fish.meal);
});

test("Tiger pistol shrimp share their own burrows with yellow watchman gobies", () => {
  const school = wholeSchool();
  const pair = school.pairs[school[TIGER_PISTOL].denSlot];
  assert.equal(pair.shrimp, school[TIGER_PISTOL]);
  assert.equal(pair.goby, school[YELLOW_WATCHMAN]);
  assert.ok(pair.center.distanceTo(school.pairs[0].center) > 2);
  assert.ok(goalFish.includes(YELLOW_WATCHMAN));
  assert.ok(!smallFish(pair.goby) && !smallFish(pair.shrimp));
  movePair(pair, 0.02, 2.3);
  assert.ok(pair.goby.warning > 0);
  for (let n = 0; n < 30; n++) movePair(pair, 0.02, 2.3);
  assert.ok(pair.shrimp.sheltered && !pair.goby.sheltered);
  for (const x of [150, -90, 0]) {
    updatePairs(school.pairs, new Vector3(x, -6, 0), 0.02, [], false, {});
    for (const { goby, shrimp, center } of school.pairs) {
      assert.equal(goby.i, shrimp.i === TIGER_PISTOL ? YELLOW_WATCHMAN : WATCHMAN);
      if (center) {
        assert.ok(goby.home.equals(center));
        assert.ok(shrimp.home.equals(center));
      }
    }
  }
});

test("Burrow populations stay stable and a fourth lookout is extremely rare", () => {
  const counts = [0, 0, 0, 0, 0];
  for (let x = -100; x < 100; x++)
    for (let z = -100; z < 100; z++) counts[gobyCount(x, z)]++;
  assert.equal(counts[0], 0);
  assert.ok(counts.slice(1, 4).every(n => n > 12000 && n < 14500));
  assert.ok(counts[4] > 15 && counts[4] < 65);
  const { pairs } = wholeSchool();
  const origin = new Vector3(1.5, -5, 4.5);
  const visit = p => updatePairs(pairs, p, 0.05, [], false, {});
  const initial = pairs[0].gobies.length;
  const den = denAt(-6, -32);
  visit(den.clone().add(new Vector3(0, 4, 0)));
  const group = pairs.find(p => p.center?.equals(den));
  assert.equal(group.gobies.length, 4);
  const residents = [...group.gobies, group.shrimp];
  const diver = den.clone().add(new Vector3(0, 4, 0));
  for (const animal of residents) {
    assert.ok(!animal.absent && !animal.sheltered);
    const ray = animal.position.clone().sub(diver).normalize();
    const hits = residents.filter(f => Number.isFinite(hitDistance(diver, ray, 0, 15, f, undefined, 15, 0.14)));
    assert.deepEqual(hits, [animal]);
  }
  visit(origin);
  assert.equal(pairs[0].gobies.length, initial);
  for (const pair of pairs) {
    assert.equal(pair.slots.filter(f => !f.absent).length, pair.center ? pair.gobies.length : 0);
  }
});

test("Pistol shrimp burrows are sparse while both journal destinations remain available", () => {
  assert.ok(denAt(0, 0) && denAt(1, 0));
  let occupied = 0;
  for (let x = -20; x < 20; x++) {
    for (let z = -20; z < 20; z++) {
      if (denAt(x, z)) occupied++;
    }
  }
  assert.ok(occupied > 200 && occupied < 480, String(occupied));
});

test("Both pistol shrimps deposit sand, reload inside and abort a trip on alarm", () => {
  const school = wholeSchool();
  for (const id of [PISTOL, TIGER_PISTOL]) {
    const pair = school.pairs[school[id].denSlot];
    const shrimp = pair.shrimp;
    function advance(seconds, distance = 4) {
      for (let n = 0; n < Math.round(seconds * 60); n++)
        movePair(pair, 1 / 60, distance);
    }
    assert.ok(shrimp.carrying);
    advance(2.2);
    const first = pair.pile;
    assert.ok(first > 0 && !shrimp.carrying);
    advance(2);
    assert.ok(shrimp.sheltered);
    advance(2);
    assert.ok(shrimp.carrying && !shrimp.sheltered);
    advance(0.2, 2);
    assert.ok(shrimp.sheltered && !shrimp.carrying);
    advance(6, 2);
    assert.equal(pair.pile, first);
    advance(5);
    assert.ok(shrimp.carrying);
    advance(2);
    assert.ok(pair.pile > first);
    advance(60);
    assert.equal(pair.pile, 1);
  }
});

import { EMERALD_CRAB } from "../src/data/catalog.js";

test("Mantis shrimp wait through empty scans and kill exposed crabs on contact", () => {
  for (const id of [CRAB, BLUE_CRAB, EMERALD_CRAB]) {
    const { shrimp, fish } = mantisEncounter();
    const { x, y, z } = shrimp.home;
    const crab = createSwimmer([x, y, z + 2, 0.35], id);
    crab.available = true;
    crab.buried = true;
    crab.hp = 25;
    let rolls = 0;
    const tick = () => ambush(shrimp, [fish, crab], 1/60, 5, false, false,
      () => ++rolls === 1 ? 0.01 : 0);
    for (let i = 0; i < 300; i++) tick();
    assert.equal(rolls, 1);
    assert.equal(shrimp.prey, null);
    assert.equal(fish.hp, 15);
    assert.equal(crab.hp, 25);
    crab.buried = false;
    for (let i = 0; i < 90 && !crab.meal; i++) tick();
    assert.ok(crab.meal && shrimp.punch > 0);
    assert.equal(crab.hp, 0);
    assert.equal(rolls, 1);
    assert.equal(shrimp.randomHunt, undefined);
  }
});

test("The 1% hunt can pick a non-fish at random instead of the nearest crab", () => {
  const { shrimp, fish } = mantisEncounter();
  const { x, y, z } = shrimp.home;
  const crab = createSwimmer([x, y, z + 1, 0.35], CRAB);
  const lobster = createSwimmer([x, y, z + 2, 0.55], LOBSTER);
  crab.available = lobster.available = true;
  lobster.hp = 20;
  const rolls = [0.00999, 0.8, 0.2];
  const tick = () => ambush(shrimp, [fish, crab, lobster], 1/60, 5, false, false,
    () => rolls.shift());
  tick();
  assert.equal(shrimp.prey, lobster);
  for (let i = 0; i < 60; i++) tick();
  assert.equal(lobster.hp, 10);
  assert.equal(fish.hp, 15);
  assert.ok(!crab.meal);
});

import { sharkFin } from "../src/models/sharkFins.js";
import { statSync } from "node:fs";
test("The shark has a pair of side fins that reach out from its body", () => {
  const { position } = sharkFin().attributes;
  let out = 0, inside = Infinity;
  for (let i = 0; i < position.count; i++) {
    assert.ok(Number.isFinite(position.getX(i)));
    assert.ok(position.getX(i) > -0.27 && position.getX(i) < -0.08);
    out = Math.max(out, position.getZ(i));
    inside = Math.min(inside, position.getZ(i));
  }
  // The root sits in the body, which is about 0.08 wide on each side.
  assert.ok(inside > 0.03 && inside < 0.07 && out > 0.17, inside + " " + out);
  assert.ok(statSync("public/shark.webp").size > 10000);
});

test("Every predator bites again before the diver starts to heal", () => {
  for (const [i, size, shark] of [[24, 1.2, false], [62, 0.6, false], [undefined, 3.4, true]]) {
    const f = {
      i, size, position: new Vector3(4, -5, 0), heading: 0, incline: 0,
      speed: 1, alert: 0, cooldown: 0,
    };
    const bites = [], diver = new Vector3(0, -5, 0);
    for (let time = 0; time < 40; time += 1 / 60)
      if (pursue(f, diver, 1 / 60, shark, () => 1) === "hit") bites.push(time);
    assert.ok(bites.length > 4);
    for (let n = 1; n < bites.length; n++)
      assert.ok(bites[n] - bites[n - 1] < balance.health.healDelay, i + ": " + (bites[n] - bites[n - 1]));
  }
});

test("Blue crabs raise their claws on 40% of approaches, other crabs never do", () => {
  const count = (id) => {
    const counts = {};
    for (let i = 0; i < 1000; i++) {
      const choice = chooseCrabReaction((i + 0.5) / 1000, id);
      counts[choice] = (counts[choice] ?? 0) + 1;
    }
    return counts;
  };
  assert.deepEqual(count(BLUE_CRAB), { display: 400, burrow: 180, run: 414, ignore: 6 });
  for (const id of [CRAB, EMERALD_CRAB]) assert.equal(count(id).display, undefined);
});

test("A blue crab faces the diver, backs away, pinches up close and calms down", () => {
  const { display } = balance.crabs;
  const f = createSwimmer([1, -7.88, -4, 0.29], BLUE_CRAB);
  const diver = new Vector3(1, -7.3, -2.8);
  const show = () => "display";
  for (let i = 0; i < 40; i++) assert.ok(reactCrab(f, 0.05, diver, show));
  assert.equal(f.display.raise, 1);
  const facing = new Vector3(-Math.cos(f.heading), 0, Math.sin(f.heading));
  const to = diver.clone().sub(f.position).setY(0).normalize();
  assert.ok(facing.dot(to) > 0.99);
  assert.ok(f.position.z < -4.2 && !f.pinched, "It backs away without pinching");
  let pinches = 0, seconds = 0;
  for (; seconds < 4; seconds += 0.02) {
    // The diver follows it closely.
    diver.set(f.display.x, -7.3, f.display.z + 0.6);
    reactCrab(f, 0.02, diver, show);
    if (f.pinched) pinches++;
    f.pinched = false;
  }
  assert.ok(pinches >= 2 && pinches <= 4 / display.every + 1, String(pinches));
  assert.ok(f.position.distanceTo(new Vector3(f.display.x, -7.88, f.display.z)) < 0.21);
  // It gives up in the end, and does not start again until the diver leaves.
  for (; seconds < 20 && f.display; seconds += 0.05) reactCrab(f, 0.05, diver, show);
  assert.ok(!f.display && seconds < display.seconds[1] + 1);
  for (let i = 0; i < 40; i++) assert.ok(!reactCrab(f, 0.05, diver, show));
  const far = new Vector3(20, -7.3, 0);
  reactCrab(f, 0.05, far, show);
  reactCrab(f, 0.05, diver.set(f.position.x, -7.3, f.position.z + 1.5), show);
  assert.ok(f.display);
  for (let i = 0; i < 20; i++) reactCrab(f, 0.05, far, show);
  assert.ok(!f.display, "It calms down when the diver leaves");
});

test("Shore blue crabs raise their claws without leaving the beach", () => {
  const f = wholeSchool().find((f) => f.shore && f.i === BLUE_CRAB);
  const island = nearestIsland(0, 0);
  moveCrab(f, 0.05, new Vector3(island.x, 1, island.z + 60), island);
  const diver = f.position.clone().add(new Vector3(0.7, 0.9, 0));
  for (let i = 0; i < 100; i++) {
    moveCrab(f, 0.05, diver, island, false, () => "display");
    const coast = coastDistance(island, f.position.x, f.position.z);
    assert.ok(coast > SHORE - 2.2 && coast < SHORE + 0.8, String(coast));
  }
  assert.equal(f.display.raise, 1);
});

test("One blue crab pinch in 100 takes 2 HP and the rest take nothing", () => {
  const hits = Array.from({ length: 1000 }, (_, i) => pinchDamage((i + 0.5) / 1000));
  assert.equal(hits.filter((damage) => damage === 2).length, 10);
  assert.equal(hits.filter((damage) => damage === 0).length, 990);
});

import { loseInterest, outOfSight, stayOutOfKelp } from "../src/animals/predators.js";
const newHunter = (shark) =>
  shark ? { ...patrols()[0], size: 3.4, hostile: true } : createSwimmer([0, -5, -5, 1.5], BARRACUDA);
test("Barracudas lose interest after 30% of bites, and stay in the water", () => {
  let left = 0;
  for (let n = 0; n < 100; n++) {
    const f = newHunter(false);
    f.position.set(0, -5, -5);
    const player = new Vector3(0, -5, 0);
    let bites = 0, rolls = 0;
    const roll = () => { rolls++; return n / 100; };
    for (let i = 0; i < 1500 && bites < 2 && !f.calm; i++)
      if (pursue(f, player, 0.02, false, roll) === "hit") bites++;
    assert.equal(rolls, 1);
    if (bites === 2) continue;
    left++;
    assert.ok(f.gaveUp && !f.alert);
    // It ignores a diver right beside it for a while, then may attack again.
    const { calm } = balance.hunters;
    assert.ok(f.calm >= calm[0] && f.calm <= calm[1]);
    f.position.set(0, -5, -5);
    let quiet = 0;
    while (pursue(f, player, 0.1, false, roll) === null) quiet += 0.1;
    assert.ok(quiet >= calm[0] - 0.2 && quiet <= calm[1] + 0.2, String(quiet));
  }
  assert.equal(left, 30);
});
test("A diver who outswims a barracuda is followed until it loses interest", () => {
  const f = newHunter(false);
  f.position.set(0, -5, -5);
  const player = new Vector3(0, -5, 0);
  pursue(f, player, 0.02, false, () => 1);
  let rolls = 0;
  for (let time = 0; time < 9; time += 0.02) {
    // Keep the diver just out of reach.
    player.z = f.position.z + 15;
    assert.equal(pursue(f, player, 0.02, false, () => (rolls++, 0.3)), "chase");
  }
  assert.equal(rolls, 3, "One roll on leaving and one every 4 seconds");
  for (let time = 0; time < 5 && f.alert; time += 0.02) {
    player.z = f.position.z + 15;
    pursue(f, player, 0.02, false, () => 0.29);
  }
  assert.ok(!f.alert && f.calm);
  // It swims away from the diver.
  assert.ok(f.home.distanceTo(player) > f.position.distanceTo(player) + 10);
  // Viperfish still give up at once.
  const viper = createSwimmer([0, -5, -5, 0.6], VIPERFISH);
  pursue(viper, new Vector3(0, -5, 0), 0.02);
  assert.equal(pursue(viper, new Vector3(0, -5, 8), 0.02), null);
  assert.ok(!viper.calm && viper.cooldown);
});
test("One shark in five wants to kill the diver, and the others never do", () => {
  let hostile = 0;
  for (let n = 0; n < 100; n++) {
    const player = new Vector3(0, -5, 0);
    const s = rareShark(scheduleShark(), 200, player, 0, () => n / 100);
    player.copy(s.position).x += 4;
    if (s.hostile) hostile++;
    let hits = 0;
    for (let i = 0; i < 600; i++) {
      if (patrol(s, player, 0.02)) hits++;
      if (!s.hostile) assert.ok(!s.alert && !s.gaveUp);
    }
    assert.equal(hits > 0, s.hostile);
    // Sharks also go back to hunting fish after losing a hidden diver.
    if (s.hostile) continue;
    s.cooldown = 3;
    for (let i = 0; i < 160; i++) patrol(s, player, 0.02);
    assert.equal(s.cooldown, 0);
  }
  assert.equal(hostile, 20);
});
test("A shark that wants to kill the diver never gives up", () => {
  const s = newHunter(true);
  s.position.set(0, -5, -5);
  const player = new Vector3(0, -5, 0);
  let bites = 0;
  for (let time = 0; time < 200; time += 0.02) if (patrol(s, player, 0.02)) bites++;
  assert.ok(bites > 30, String(bites));
  // It follows a diver who is far ahead.
  player.z = s.position.z + 50;
  for (let time = 0; time < 10; time += 0.02) patrol(s, player, 0.02);
  assert.ok(s.alert && s.position.distanceTo(player) < 25, String(s.position.distanceTo(player)));
  // Under the rock it cannot follow, but it comes back for the diver.
  player.y = -20;
  for (let time = 0; time < 8; time += 0.02) assert.ok(!patrol(s, player, 0.02));
  assert.ok(!s.alert && !s.gaveUp && !s.calm);
  player.y = -5;
  patrol(s, player, 0.02);
  assert.ok(s.alert);
  // Leaving the water works the same way.
  loseInterest(s, player);
  assert.ok(!s.alert && !s.gaveUp);
  bites = 0;
  for (let time = 0; time < 30; time += 0.02) if (patrol(s, player, 0.02)) bites++;
  assert.ok(bites > 2);
});
test("A shot makes a shark attack 70% of the time, and otherwise swim away", () => {
  let attacks = 0;
  for (let n = 0; n < 100; n++)
    for (const hostile of [false, true]) {
      const s = { ...newHunter(true), hostile };
      s.position.set(0, -5, -5);
      s.home.copy(s.position);
      const player = new Vector3(0, -5, 0);
      if (provokeShark(s, () => n / 100) === "attack") {
        attacks++;
        // It attacks at once, and for good.
        patrol(s, player, 0.02);
        assert.ok(s.alert && s.hostile);
        continue;
      }
      let hits = 0;
      for (let time = 0; time < 5.9; time += 0.02) if (patrol(s, player, 0.02)) hits++;
      assert.ok(!hits && !s.alert && s.position.distanceTo(player) > 25);
      // Fleeing does not change its mind. A peaceful shark stays peaceful.
      assert.equal(s.hostile, hostile);
    }
  assert.equal(attacks, 140);
});
test("Hunters only leave the reef where nobody can see them", () => {
  const f = newHunter(false), player = new Vector3(0, -5, 0);
  const view = { containsPoint: () => true }, away = { containsPoint: () => false };
  f.position.set(0, -5, -50);
  assert.ok(!outOfSight(f, player, view));
  assert.ok(outOfSight(f, player, away));
  f.position.z = -30;
  assert.ok(!outOfSight(f, player, away));
  f.position.z = -61;
  assert.ok(outOfSight(f, player, view));
  f.position.set(0, -5, -5);
  player.y = -40; // Under the rock shelf.
  assert.ok(outOfSight(f, player, view));
});
test("Sharks and barracudas turn away at the kelp instead of vanishing", () => {
  for (const shark of [true, false]) {
    let entered = 0;
    for (let n = 0; n < 100; n++) {
      const f = newHunter(shark);
      const player = new Vector3(0, -5, 335);
      f.position.set(0, -5, 330.05);
      f.alert = 1;
      let rolls = 0;
      const roll = () => { rolls++; return n / 100; };
      const before = f.position.clone();
      const blocked = stayOutOfKelp(f, player, roll);
      if (!blocked) {
        entered++;
        assert.equal(f.alert, 1);
        continue;
      }
      assert.ok(f.position.distanceTo(before) < 0.1, "No jump at the edge");
      assert.ok(insideForest(f.position.x, f.position.z) <= 1e-6);
      assert.ok(!f.alert && !!f.calm !== shark && f.home.z < 320);
      f.position.z = 330.05;
      assert.ok(stayOutOfKelp(f, player, roll));
      assert.equal(rolls, 1);
    }
    assert.equal(entered, 30);
  }
});

import { depthNow, riseAndSink, risesAtNight, settleNight } from "../src/animals/nightRise.js";
import { habitatDepth as usualDepth, BLOBFISH as BLOB } from "../src/data/catalog.js";
import { PASSAGE as SHAFT, caveDistance as fromOpening, SAND_Y as SAND, CEILING_Y as ROCK } from "../src/world/caves.js";

const RISER = 42, OARFISH = 7, GULPER = 65;
function deepFish(id, x, z) {
  const f = createSwimmer([x, -usualDepth(id), z, 0.5], id);
  f.usualY = f.home.y;
  return f;
}
// Swim until the trip ends, and check that no step goes through rock.
function travelLevels(f, night, diver) {
  let longest = 0;
  for (let time = 0; time < 90; time += 1 / 30) {
    const before = f.position.clone();
    f.trek = riseAndSink(f, night, 1 / 30, diver, true);
    const p = f.position;
    longest = Math.max(longest, p.distanceTo(before));
    if (p.y < SAND && p.y > ROCK)
      assert.ok(fromOpening(p.x, p.z) < SHAFT, "Inside the rock");
    if (f.home.y === -depthNow(f.i, night)) return longest;
  }
  assert.fail("The fish never arrived");
}

test("Deep fish live higher at night, but reef fish and blobfish stay", () => {
  for (const id of [RISER, OARFISH]) {
    assert.ok(depthNow(id, true) >= 3.5 && depthNow(id, true) <= 7);
    assert.equal(depthNow(id, false), usualDepth(id));
  }
  assert.ok(Math.abs(depthNow(GULPER, true) - 0.4 * usualDepth(GULPER)) < 0.01);
  for (const id of [0, BARRACUDA, BLOB]) {
    assert.ok(!risesAtNight(id));
    assert.equal(depthNow(id, true), usualDepth(id));
  }
});

test("Fish in sight swim up through an opening at night and back down by day", () => {
  for (const [x, z] of [[8, -10], [20, 5], [30, -20], [-15, 12]]) {
    const f = deepFish(RISER, x, z);
    // The diver keeps close, but not close enough to scare it.
    const follow = Object.defineProperties(new Vector3(), {
      x: { get: () => f.position.x + 6 },
      y: { get: () => f.position.y },
      z: { get: () => f.position.z },
    });
    assert.ok(travelLevels(f, true, follow) < 0.1);
    assert.ok(f.position.y > SAND);
    assert.ok(travelLevels(f, false, follow) < 0.1);
    assert.ok(Math.abs(f.position.y + usualDepth(RISER)) < 0.35);
  }
});

test("A fish turns around when the day changes during its trip", () => {
  const f = deepFish(GULPER, 0, 0);
  const near = new Vector3(0, -90, 8);
  for (let i = 0; i < 30 * 16; i++) f.trek = riseAndSink(f, true, 1 / 30, near, true);
  assert.ok(f.position.y > -usualDepth(GULPER) + 3);
  near.copy(f.position).z += 8;
  travelLevels(f, false, near);
  assert.ok(Math.abs(f.position.y + usualDepth(GULPER)) < 0.35);
});

test("Fish that nobody sees come out of an opening near a diver on the reef", () => {
  const diver = new Vector3(0, -6, 0);
  for (let n = 0; n < 40; n++) {
    const f = deepFish(RISER, 5, 5);
    for (let i = 0; i < 30 * 13 && !f.emerging; i++)
      f.trek = riseAndSink(f, true, 1 / 30, diver, false);
    assert.ok(f.emerging);
    assert.ok(f.position.y < SAND && fromOpening(f.position.x, f.position.z) < SHAFT);
    travelLevels(f, true, diver);
    assert.ok(f.position.y > SAND && !f.emerging);
  }
});

test("A dive that starts at night has every deep fish in place", () => {
  const school = [deepFish(RISER, 0, 0), deepFish(GULPER, 0, 0), createSwimmer([0, -6, 0, 1], 0)];
  settleNight(school);
  assert.deepEqual(school.map((f) => f.position.y), [-depthNow(RISER, true), -depthNow(GULPER, true), -6]);
  const still = school[0].position.clone();
  assert.ok(!riseAndSink(school[0], true, 1, new Vector3(0, -6, 5), true));
  assert.ok(school[0].position.equals(still));
});

test("Great barracudas catch smaller fish, and leave other animals alone", () => {
  const meet = (id, size) => {
    const f = createSwimmer([0, -4, 0, 1.75], BARRACUDA);
    const prey = createSwimmer([4, -4, 0, size], id);
    prey.available = true;
    f.hunger = 0;
    for (let i = 0; i < 300 && !prey.meal; i++) hunt(f, [prey], 1 / 60);
    return { f, prey };
  };
  const { f, prey } = meet(4, 0.7);
  assert.equal(prey.meal?.by, "Great Barracuda");
  assert.ok(f.hunger >= 22 && f.hunger <= 36);
  for (const [id, size] of [[CRAB, 0.3], [STONEFISH, 1], [PISTOL, 0.4], [MAHI, 1.8]])
    assert.ok(!meet(id, size).prey.meal, String(id));
});

test("The journal lists both sharks, which no net can hold", () => {
  assert.equal(journalIds.length, species.length + 2);
  assert.equal(nameOf(SHARK), "Blacktip Reef Shark");
  for (const [id, shark] of Object.entries(sharks)) {
    const { name, catchable, image } = journalEntry(id);
    assert.ok(name && !catchable);
    assert.ok(statSync(`public/${image}.webp`).size > 5000);
    // A visit there meets the same shark.
    const s = rareShark({ next: 0, active: null }, 0, new Vector3(0, -shark.depth, 0), 0);
    assert.equal(s.sixgill, id !== SHARK);
  }
  // Numbers and the text in a web page mean the same animal.
  assert.deepEqual(journalEntry("9"), journalEntry(9));
  assert.equal(journalEntry(9).image, "crab");
});
