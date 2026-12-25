import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { MOON, CRYSTAL, BOX, MANOWAR } from "../src/config/balance.js";
import { drift, journey, jellies } from "../src/animals/jellies.js";
import {
  contactDamage,
  hazards,
  STONEFISH,
  stingEffect,
  stingLeft,
  tickSting,
} from "../src/gameplay/hazards.js";
import { FRY, addBloom, createBloom, gather, moveBloom } from "../src/animals/bloom.js";
import { createSwimmer } from "../src/animals/behaviors.js";
import { edible } from "../src/gameplay/hunting.js";
import { balance } from "../src/config/balance.js";
import { maxHealth, netNeeded } from "../src/economy/wallet.js";

function specimen(i) {
  const [x, y, z, size] = jellies.find((j) => j.id === i).spawn;
  const home = new Vector3(x, y, z);
  return { i, home, position: home.clone(), size, absent: true };
}

test("Moon and crystal jellyfish drift harmlessly and fit the starter net", () => {
  for (const id of [MOON, CRYSTAL]) {
    assert.equal(hazards[id], undefined);
    assert.equal(netNeeded(id), 15);
    const f = specimen(id);
    drift(f, new Vector3(), 0, 1, journey(), false);
    assert.ok(!f.absent && !f.position.equals(f.home));
  }
});

test("Box tentacles sting once per contact, then deal 30 whole ticks", () => {
  const f = specimen(BOX);
  const player = f.position.clone().add(new Vector3(0, -1.6, 0));
  assert.equal(contactDamage(f, player), 40);
  assert.equal(contactDamage(f, player), 0);
  const effect = stingEffect(BOX);
  assert.equal(tickSting(effect, 0.9), 0);
  assert.equal(tickSting(effect, 0.1), 2);
  assert.equal(tickSting(effect, 28.8), 56);
  assert.equal(tickSting(effect, 1), 2);
  assert.equal(tickSting(effect, 30), 0);
});

test("Man o’ war deals 60 on contact and keeps draining health until death", () => {
  const f = specimen(MANOWAR);
  assert.equal(maxHealth(f), 20);
  const player = f.position.clone().add(new Vector3(0, -2.3, 0));
  assert.equal(contactDamage(f, player), 60);
  assert.equal(contactDamage(f, player), 0);
  const effect = stingEffect(MANOWAR);
  assert.equal(tickSting(effect, 4), 40);
  assert.equal(tickSting(effect, 30), 300);
  assert.equal(hazards[MANOWAR].duration, Infinity);
});

test("Stonefish venom deals 4 a second for 5 seconds and never replaces a stronger sting", () => {
  const venom = stingEffect(STONEFISH);
  assert.equal(stingLeft(venom), 20);
  assert.ok(stingLeft(venom) < stingLeft(stingEffect(BOX)));
  assert.ok(stingLeft(venom) < stingLeft(stingEffect(MANOWAR)));
  for (let n = 0; n < 5; n++) assert.equal(tickSting(venom, 1), 4);
  assert.equal(stingLeft(venom), 0);
  assert.equal(tickSting(venom, 1), 0);
  assert.equal(stingLeft(null), 0);
});

test("Rare jelly encounters only appear after the required swim, even across resets", () => {
  for (const [id, interval] of [
    [MANOWAR, 60000],
    [BOX, 500],
  ]) {
    const route = journey();
    const player = new Vector3(0, -3, 0);
    for (let n = 1; n <= 2; n++) {
      const f = specimen(id);
      route.metres = n * interval - 1;
      drift(f, player, 0, 0, route, false);
      assert.ok(f.absent);
      route.metres++;
      drift(f, player, 0, 0, route, false);
      assert.ok(!f.absent && f.position.distanceTo(player) < 15);
      player.x += 50;
      drift(f, player, 0, 0, route, false);
      assert.ok(f.absent);
    }
  }
});

test("Jellies keep their real proportions", () => {
  const width = { [MOON]: 0.92, [CRYSTAL]: 0.92, [BOX]: 0.37, [MANOWAR]: 0.98 };
  const real = { [MOON]: 25, [CRYSTAL]: 10, [BOX]: 24, [MANOWAR]: 26 };
  for (const { id, spawn } of jellies) {
    const cm = spawn[3] * width[id] * 100;
    assert.ok(Math.abs(cm / real[id] - 1.6) < 0.01, String(cm));
    assert.equal(edible({ i: id, size: spawn[3] }), false);
  }
});

function patch() {
  const school = [];
  addBloom(school, createSwimmer);
  const batfish = createSwimmer([0, -5, 0, 1.2], 44);
  school.push(batfish);
  return { school, batfish, bloom: createBloom(school) };
}

test("Blooms are extremely rare, harmless and stay behind when the diver leaves", () => {
  const { school, bloom } = patch();
  const player = new Vector3(0, -4, 0), route = journey();
  const { every, moons, crystals } = balance.bloom;
  const step = (active = true) => moveBloom(bloom, player, 0, route, 0.05, false, active);
  route.metres = every - 1;
  step();
  assert.ok(!bloom.here && bloom.members.every((f) => f.absent));
  // One that would touch an island waits until the diver is in open water.
  route.metres = every;
  for (let n = 0; n < 40 && !bloom.here; n++, player.x += 10) step();
  assert.ok(bloom.here);
  assert.equal(bloom.members.length, moons + crystals);
  assert.ok(school.every((f) => f.bloom === undefined || [MOON, CRYSTAL].includes(f.i)));
  assert.ok(bloom.members.every((f) => !f.absent && f.position.distanceTo(player) > 12));
  player.x += 100;
  step();
  assert.ok(!bloom.here && bloom.members.every((f) => f.absent));
  step();
  assert.ok(!bloom.here, "The next one is another long swim away");
  gather(bloom, player.x, player.z);
  step(false);
  assert.ok(!bloom.here, "The sanctuary has none");
});

test("A bloom pulses up, sinks to feed, rises at night and shelters young fish", () => {
  const { bloom } = patch();
  const far = new Vector3(20, -4, 0), route = journey();
  gather(bloom, 0, 0);
  const jelly = bloom.members[3];
  let up = 0, down = 0;
  const depth = () =>
    bloom.members.reduce((sum, f) => sum + f.position.y, 0) / bloom.members.length;
  const run = (seconds, player = far, night = false) => {
    for (let n = 0; n < seconds * 20; n++) {
      const { y } = jelly.position;
      bloom.meal = 99;
      moveBloom(bloom, player, 0, route, 0.05, night, true);
      if (jelly.position.y > y) up++;
      else down++;
      for (const { position: p } of bloom.members) assert.ok(p.y < -0.3 && p.y > -7.2);
    }
  };
  run(90);
  assert.ok(up > 100 && down > 100);
  assert.ok(bloom.eaten > 20, "Plankton is eaten: " + bloom.eaten);
  assert.equal(bloom.fry.length, FRY);
  for (const { position, host } of bloom.fry)
    assert.ok(position.distanceTo(host.position) < 1.2);
  const day = depth();
  run(90, far, true);
  assert.ok(depth() > day + 0.8, `${day} to ${depth()}`);
  // Crystal jellies light up when touched, and the diver pushes them aside.
  const crystal = bloom.members.find((f) => f.i === CRYSTAL);
  const touch = crystal.position.clone().add(new Vector3(0.3, 0, 0));
  run(0.1, touch);
  assert.equal(crystal.glow > 0.9, true);
  run(1, touch);
  assert.ok(crystal.position.distanceTo(touch) > 0.35);
});

test("A batfish eats a jelly from the bloom", () => {
  const { bloom, batfish } = patch();
  gather(bloom, 0, 0);
  batfish.arrival = 1;
  bloom.meal = 0;
  const player = new Vector3(20, -4, 0);
  let eaten = null;
  for (let n = 0; n < 200 && !eaten; n++) {
    eaten = moveBloom(bloom, player, 0, journey(), 0.05, false, true);
    batfish.position.lerp(batfish.goal, 0.1);
  }
  assert.ok(eaten && [MOON, CRYSTAL].includes(eaten.i));
  assert.equal(eaten.meal.by, "Orbicular Batfish");
  assert.ok(bloom.meal >= balance.bloom.meals[0]);
});
