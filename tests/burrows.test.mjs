import assert from "node:assert/strict";
import { test } from "node:test";
import * as T from "three";
import {
  PISTOL, TIGER_PISTOL, WATCHMAN, YELLOW_WATCHMAN, MANOWAR, MOON, CRYSTAL, BOX,
  PERIWINKLE, URCHIN, balance,
} from "../src/config/balance.js";
import { EMERALD_CRAB, SARDINE, species } from "../src/data/catalog.js";
import { HALFWAY, movePair } from "../src/animals/burrowPairs.js";
import { jellies } from "../src/animals/jellies.js";
import { choosePrey } from "../src/animals/chase.js";
import { createSwimmer, moveFish } from "../src/animals/behaviors.js";
import { snapAtPrey, snapBack, tiny } from "../src/animals/pistolSnap.js";
import { snareFish } from "../src/animals/tentacles.js";
import { hazards, tickSting } from "../src/gameplay/hazards.js";
import { sandAt } from "../src/world/burrowShape.js";
import { makeDen, makePistol } from "../src/models/burrowModels.js";

const { Vector3 } = T;
const animal = (i, size = 0.5, at = [0, 0, 0]) => ({
  i, size, position: new Vector3(...at), home: new Vector3(),
  heading: 0, incline: 0, arrival: 1, available: true,
});
function burrow(id = PISTOL, size = 0.39) {
  const gobies = [animal(id === PISTOL ? WATCHMAN : YELLOW_WATCHMAN, 0.6)];
  return {
    center: new Vector3(0, -8.05, 0), gobies, slots: gobies,
    shrimp: animal(id, size), alarm: 0, hide: 0, flick: 0, work: 0, guard: 1,
    out: 0, trip: 0, pile: 0, loads: 99, rest: 0, snapWait: 0,
  };
}

test("Pistol shrimp never pass through the sand on their way in or out", () => {
  // A point is inside the sand if a line going up from it leaves the sand an
  // odd number of times.
  const surface = makeDen().children[0].geometry.clone();
  surface.setIndex([...surface.index.array].slice(0, 9 * 56 * 6));
  const sand = new T.Mesh(surface, new T.MeshBasicMaterial({ side: T.DoubleSide }));
  const ray = new T.Raycaster(), up = new Vector3(0, 1, 0), v = new Vector3();
  function buried(p) {
    ray.set(p, up);
    const plain = p.y < 0 && Math.hypot(p.x, p.z) > 0.45;
    return (ray.intersectObject(sand).length + plain) % 2 === 1;
  }
  assert.ok(buried(new Vector3(0.3, -0.05, 0.1)));
  assert.ok(!buried(new Vector3(0, 0.05, 0)));
  for (const [id, size] of [[PISTOL, 0.39], [TIGER_PISTOL, 0.45]]) {
    const pair = burrow(id, size), f = pair.shrimp;
    pair.center.set(0, 0, 0);
    const model = makePistol(id === TIGER_PISTOL);
    let seen = 0;
    for (let time = 0; time < 5.4; time += 0.15) {
      movePair(pair, 0.15, 9);
      if (f.sheltered) continue;
      seen++;
      model.position.copy(f.position);
      model.rotation.set(0, f.heading, -f.incline, "YXZ");
      model.scale.setScalar(size);
      model.userData.animate(time, f);
      model.updateMatrixWorld(true);
      let inside = 0, points = 0;
      // Body, legs and claws. Antennae bend.
      for (const part of model.children.slice(0, 11)) {
        const p = part.geometry.attributes.position;
        for (let i = 0; i < p.count; i += 9, points++)
          inside += buried(v.fromBufferAttribute(p, i).applyMatrix4(part.matrixWorld));
      }
      assert.ok(inside <= points * 0.005, `${inside} of ${points} at ${pair.out}`);
    }
    assert.ok(seen > 20);
  }
});

test("Pistol shrimp push sand along the ground and leave it on the pile", () => {
  const pair = burrow(), f = pair.shrimp, den = makeDen();
  // Skip the first frame, which only starts the trip.
  movePair(pair, 0.01, 9);
  let before = pair.heap, pile = pair.pile, pushed = 0;
  for (let time = 0.02; time < 5.35; time += 1 / 60) {
    movePair(pair, 1 / 60, 9);
    den.userData.animate(pair, true);
    const heap = den.children[2];
    assert.equal(heap.visible, pair.load > 0.02);
    if (heap.visible) {
      // It never leaves the ground, moves in steps or runs ahead of the claws.
      assert.ok(Math.abs(heap.position.y - sandAt(pair.heap, pair.pile)) < 0.01);
      assert.ok(pair.heap >= before - 1e-9 && pair.heap - before < 0.03);
      const claws = Math.hypot(f.position.x - pair.center.x, f.position.z - pair.center.z);
      if (f.position.y > pair.center.y) assert.ok(pair.heap - claws < 0.36);
      if (pair.heap > 0.6) pushed++;
    }
    assert.ok(pair.pile >= pile);
    if (pair.pile > pile) assert.ok(f.shove > 0, "The pile grows from pushed sand");
    before = pair.heap;
    pile = pair.pile;
  }
  assert.ok(pushed > 40 && Math.abs(pile - 0.14) < 0.001 && pair.load === 0);
  // A frightened shrimp leaves its load behind.
  for (let n = 0; n < 80; n++) movePair(pair, 1 / 60, 9);
  const left = pair.heap;
  assert.equal(pair.load, 1);
  for (let n = 0; n < 30; n++) movePair(pair, 1 / 60, 2);
  assert.ok(f.sheltered && pair.heap === left && pair.load > 0.5);
});

test("Both claws touch the sand that a pistol shrimp pushes", () => {
  for (const [id, size] of [[PISTOL, 0.39], [TIGER_PISTOL, 0.45]]) for (const pile of [0, 0.5, 1]) {
    const pair = burrow(id, size), f = pair.shrimp, den = makeDen();
    pair.pile = pile;
    const model = makePistol(id === TIGER_PISTOL), v = new Vector3();
    model.scale.setScalar(size);
    let frames = 0;
    for (let time = 0; time < 2.8; time += 0.05) {
      movePair(pair, 0.05, 9);
      if (f.sheltered) continue;
      frames++;
      model.position.copy(f.position).sub(pair.center);
      model.rotation.set(0, f.heading, -f.incline, "YXZ");
      model.userData.animate(time, f);
      model.updateMatrixWorld(true);
      den.userData.animate(pair, true);
      den.updateMatrixWorld(true);
      const heap = den.children[2], inside = heap.matrixWorld.clone().invert();
      // Four legs come before each claw. A distance below 1 is in the heap.
      for (const claw of [model.children[5], model.children[10]]) {
        const p = claw.geometry.attributes.position;
        let nearest = Infinity;
        for (let i = 0; i < p.count; i++)
          nearest = Math.min(nearest,
            v.fromBufferAttribute(p, i).applyMatrix4(claw.matrixWorld).applyMatrix4(inside).length());
        assert.ok(nearest < 1.02, `${id} ${pile} ${time.toFixed(2)}: ${nearest}`);
      }
    }
    assert.ok(frames > 40);
  }
});

test("Pistol shrimp rest halfway out after three to seven loads, then dig again", () => {
  const lengths = new Set();
  for (let run = 0; run < 60; run++) {
    const pair = burrow();
    pair.loads = 1;
    let loads = 0, before = 0, rested = 0, shifts = 0, middle = 0;
    for (let time = 0; time < 75; time += 1 / 20) {
      const resting = pair.rest > 0;
      movePair(pair, 1 / 20, 9);
      if (pair.trip < before) loads++;
      before = pair.trip;
      if (pair.rest > 0) {
        if (!resting) {
          if (shifts++) {
            assert.ok(loads >= 3 && loads <= 7, String(loads));
            lengths.add(loads);
          }
          loads = 0;
        }
        rested += 1 / 20;
        assert.ok(pair.out <= HALFWAY && !pair.shrimp.carrying);
        if (pair.out === HALFWAY) middle += 1 / 20;
      }
    }
    assert.ok(shifts >= 1 && middle > 5 && rested < 45);
  }
  assert.ok(lengths.size >= 3);
  const pair = burrow();
  pair.rest = 10;
  for (let n = 0; n < 60; n++) movePair(pair, 1 / 20, 9);
  assert.ok(!pair.shrimp.sheltered);
  for (let n = 0; n < 20; n++) movePair(pair, 1 / 20, 2);
  assert.ok(pair.shrimp.sheltered, "A resting shrimp still hides from danger");
});

test("Pistol shrimp snap at tiny neighbours but never at their gobies", () => {
  const pair = burrow();
  pair.rest = 10;
  for (let n = 0; n < 60; n++) movePair(pair, 1 / 20, 9);
  const at = pair.shrimp.position;
  const near = (i, d) => animal(i, 0.3, [at.x - d, at.y + 0.05, at.z]);
  const [goby, big, urchin] = [near(WATCHMAN, 0.2), near(12, 0.3), near(URCHIN, 0.3)];
  goby.position.y = big.position.y;
  assert.equal(snapAtPrey(pair, [pair.shrimp, goby, big, urchin], 0.1), null);
  const far = near(EMERALD_CRAB, balance.pistol.range + 0.1);
  assert.equal(snapAtPrey(pair, [far], 0.1), null);
  const crab = near(EMERALD_CRAB, 0.8), snail = near(PERIWINKLE, 1.2);
  assert.equal(snapAtPrey(pair, [goby, snail, crab], 0.1), crab);
  assert.ok(crab.meal && pair.shrimp.snap > 0 && !goby.meal);
  assert.equal(snapAtPrey(pair, [snail], 0.1), null, "It waits between snaps");
  for (const id of [WATCHMAN, YELLOW_WATCHMAN, PISTOL, TIGER_PISTOL])
    assert.ok(!tiny({ i: id }), species[id][0]);
});

test("A curious tiny fish swims to the burrow and gets snapped up", () => {
  const pair = burrow(), diver = new Vector3(0, -5, 9);
  const fish = createSwimmer([4, -6.2, -3, 0.7], 19);
  fish.available = true;
  let seconds = 0;
  for (; seconds < 40 && !fish.meal; seconds += 1 / 30) {
    movePair(pair, 1 / 30, 9);
    moveFish(fish, 1 / 30, diver, 0, 0, false);
    snapAtPrey(pair, [pair.shrimp, ...pair.gobies, fish], 1 / 30);
  }
  assert.ok(fish.meal && seconds > 2, String(seconds));
  // One that is not caught goes back to its own patch.
  const shy = createSwimmer([4, -6.2, -3, 0.7], 19), quiet = burrow();
  shy.available = true;
  snapAtPrey(quiet, [shy], 0.1);
  assert.equal(quiet.visitor.fish, shy);
  snapAtPrey(quiet, [shy], 0.1);
  assert.ok(shy.home.x < 0);
  quiet.visitor.time = 0;
  snapAtPrey(quiet, [shy], 0.1);
  assert.deepEqual(shy.home.toArray(), [4, -6.2, -3]);
});

test("Seabirds leave the man o’ war and the fish in its tentacles alone", () => {
  const bird = animal(80, 1, [0, 3, 0]), chase = { fliers: [] };
  const at = [0, -0.1, 0];
  assert.equal(choosePrey(chase, bird, [animal(MANOWAR, 1.65, at)]), undefined);
  for (const id of [MOON, CRYSTAL, BOX])
    assert.equal(choosePrey(chase, bird, [animal(id, 0.4, at)]), undefined);
  const fish = animal(12, 0.9, at);
  assert.equal(choosePrey(chase, bird, [fish]), fish);
  fish.snare = {};
  assert.equal(choosePrey(chase, bird, [fish]), undefined);
});

test("A netted pistol shrimp snaps back 30% of the time for 20 HP and 6 ticks of 2", () => {
  for (const id of [PISTOL, TIGER_PISTOL]) {
    assert.equal(snapBack(id, () => 0.3), null);
    const { damage, sting } = snapBack(id, () => 0.299);
    assert.equal(damage, 20);
    for (let n = 0; n < 6; n++) assert.equal(tickSting(sting, 1), 2);
    assert.equal(tickSting(sting, 1), 0);
    // Touching one in the wild stays harmless.
    assert.equal(hazards[id], undefined);
  }
  assert.equal(snapBack(WATCHMAN, () => 0), null);
});

test("The man o’ war holds fish in its tentacles until they die", () => {
  const war = animal(MANOWAR, jellies.find((j) => j.id === MANOWAR).spawn[3], [0, -0.08, 0]);
  const fish = animal(12, 0.9, [0.5, -1.5, 0]);
  const deep = animal(12, 0.9, [0, -5, 0]), wide = animal(12, 0.9, [3, -1, 0]);
  const leader = animal(SARDINE, 0.3, [0, -1, 0]);
  const school = [war, fish, deep, wide, leader];
  assert.deepEqual(snareFish(war, school, 0.1, false), []);
  assert.deepEqual(snareFish(war, school, 0.1, true), [fish]);
  war.position.x = 2;
  snareFish(war, school, 0.1, true);
  assert.ok(Math.abs(fish.position.x - 2) < 0.6, "It drifts with the colony");
  let seconds = 0.1;
  while (!fish.meal && seconds < 30) {
    snareFish(war, school, 0.1, true);
    seconds += 0.1;
  }
  assert.ok(Math.abs(seconds - 15 / balance.jellies.grab.drain) < 0.3, String(seconds));
  assert.match(fish.meal.by, /Man o’ War/);
  // Netting the colony or the fish frees it, and only so many fit.
  const many = Array.from({ length: 9 }, () => animal(12, 0.9, [2, -1, 0]));
  assert.equal(snareFish(war, many, 0.1, true).length, balance.jellies.grab.holds);
  war.held = true;
  snareFish(war, many, 0.1, true);
  assert.ok(many.every((f) => !f.snare));
});
