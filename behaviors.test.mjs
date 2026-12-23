import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { createSwimmer, moveFish, updateFight } from "./behaviors.js";

test("A sprint spooks a nearby fish that tolerates a slow approach", () => {
  const fish = createSwimmer([0, 0, -3, 1], 2),
    player = new Vector3();
  moveFish(fish, 0.02, player, 0, 2.3, false, null);
  assert.equal(fish.panic, 0);
  moveFish(fish, 0.02, player, 0, 8, false, null);
  assert.ok(fish.panic > 0);
});
test("A long swim encounters fish beyond the starting reef", () => {
  const fish = createSwimmer([0, 0, -4, 1], 0),
    player = new Vector3();
  let encounters = 0;
  for (let i = 0; i < 600; i++) {
    player.z -= 0.16;
    moveFish(fish, 0.02, player, 0, 8, false, null);
    if (fish.arrival < 0.04 && fish.position.z < player.z - 8) encounters++;
  }
  assert.ok(encounters >= 4);
});
for (let i = 0; i < 10; i++) {
  test("Species " + i + " rewards tension management", () => {
    const fish = createSwimmer([0, 0, -4, 1], i);
    for (const mode of ["snap", "escape", "land"]) {
      const line = {
        tension: 0.29,
        progress: 0,
        energy: 1,
        run: 0,
        next: 0,
        slack: 0,
        side: 1,
        drift: 0,
      };
      let held = mode === "snap",
        result;
      for (let n = 0; n < 3500; n++) {
        if (mode === "land")
          held = line.tension < 0.38 || (held && line.tension < 0.68);
        result = updateFight(fish, line, 0.02, held, 0.55);
        if (!["rest", "run"].includes(result)) break;
      }
      assert.equal(result, mode);
    }
  });
}

import { patrols, patrol, population, swimInSchool } from "./encounters.js";
test("Swimming forward unlocks distinct individuals and full sardine schools", () => {
  const reef = population(Array.from({ length: 10 }, () => [0, -6, -5, 1]));
  const count = (meters) =>
    reef.filter((f) => !f.unlock || f.unlock <= meters).length;
  assert.ok(count(0) < count(14) && count(14) < count(40));
  assert.equal(count(40), 105);
  assert.equal(reef.filter((f) => f.i === 8).length, 54);
  assert.equal(reef.filter((f) => f.i === 7).length, 3);
  const sardines = reef.filter((f) => f.leader === 8);
  const leader = reef[8];
  for (let frame = 0; frame < 120; frame++) {
    leader.position.x -= 0.014;
    for (const f of sardines)
      swimInSchool(f, leader, frame / 60, 1 / 60, new Vector3(), 0, false);
  }
  assert.ok(sardines.every((f) => f.position.distanceTo(leader.position) < 4));
});
test("A shark warns before catching a stationary diver, and loses a diver sprinting away", () => {
  for (const escape of [false, true]) {
    const shark = patrols()[0];
    const player = new Vector3(0, -6, -7);
    let warned = false,
      hit = false;
    for (let frame = 0; frame < 360; frame++) {
      if (escape && warned) player.z += 10 / 60;
      hit = patrol(shark, player, 0, 1 / 60);
      if (hit) {
        assert.ok(warned);
        break;
      }
      if (shark.alert) warned = true;
    }
    assert.ok(warned);
    assert.equal(hit, !escape);
    if (escape) assert.equal(shark.alert, 0);
  }
});
import { scheduleShark, rareShark, crawl } from "./encounters.js";
import { patchAt } from "./terrain.js";
test("Sharks skip the first 65 m and leave a long gap between patrols", () => {
  const schedule = scheduleShark(),
    p = new Vector3(0, -6, 0);
  for (let m = 0; m < 65; m++)
    assert.equal(rareShark(schedule, m, p, 0, 0.1), null);
  const start = schedule.next;
  const shark = rareShark(schedule, start, p, 0, 0.05);
  assert.ok(shark);
  assert.equal(rareShark(schedule, start + 1, p, 0, 0.05), shark);
  assert.equal(rareShark(schedule, start + 2, p, 0, 20), null);
  assert.ok(schedule.next >= start + 122);
});
test("Crabs stay on the sand, and revisiting a grid cell preserves the same coral", () => {
  const p = new Vector3(),
    c = createSwimmer([0, -7.88, -4, 1], 9);
  const first = patchAt(0, -1);
  for (let m = 0; m < 100; m++) {
    p.z = -m;
    crawl(c, 0.1, p, 0, m, 0);
    patchAt(0, -m);
    assert.equal(c.position.y, -7.88);
  }
  assert.deepEqual(patchAt(0, -1), first);
});

import { inRange, limitCast } from "./line.js";
test("Fishing reaches 20 m in three dimensions and rejects longer casts", () => {
  const p = new Vector3(3, -6, 12);
  assert.ok(inRange(p, new Vector3(3, -6, -8)));
  assert.ok(inRange(p, new Vector3(15, -22, 12)));
  assert.ok(!inRange(p, new Vector3(3, -6, -8.01)));
  assert.equal(limitCast(p, new Vector3(3, -6, -15)).distanceTo(p), 20);
});

import {
  species,
  zones,
  additionalSpawns,
  FIRST_NEW,
  CRAB,
} from "./catalog.js";
import { existsSync } from "node:fs";
import shapesData from "./fishShapes.json" with { type: "json" };
test("All additions have a unique catch record, image and real movement profile", () => {
  assert.equal(species.length, 58);
  assert.equal(species[CRAB][0], "Reef Crab");
  assert.equal(new Set(species.map((s) => s[1])).size, species.length);
  assert.equal(shapesData.length, species.length - FIRST_NEW);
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
    assert.ok(Math.abs(park[i].position.y + 6.2) < 2);
    assert.ok(zones[i]);
    assert.ok(f.cruise > 0 && f.power > 0 && f.turn > 0);
    let line = {
      tension: 0.29,
      energy: 1,
      run: 0,
      next: 0,
      side: 1,
      progress: 0,
      drift: 0,
      slack: 0,
    };
    let held = true,
      result;
    for (let j = 0; j < 4000; j++) {
      held = line.tension < 0.38 || (held && line.tension < 0.68);
      result = updateFight(f, line, 0.02, held, 0.55);
      if (["land", "escape", "snap"].includes(result)) break;
    }
    assert.equal(result, "land", species[i][0]);
  }
});
