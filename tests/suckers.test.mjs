import test from "node:test";
import assert from "node:assert/strict";
import { Mesh, Raycaster, Vector3 as V } from "three";
import { HUMPBACK, SHARKSUCKER, WHALESUCKER, balance } from "../src/config/balance.js";
import { additionalSpawns, habitatDepth, isCatchable, species } from "../src/data/catalog.js";
import { FIRST_NEW } from "../src/data/catalog.js";
import { goalChoices } from "../src/gameplay/goals.js";
import { netNeeded } from "../src/economy/wallet.js";
import { population } from "../src/gameplay/encounters.js";
import { createSuckers, letGo, moveSuckers, suckers, sways } from "../src/animals/suckers.js";
import { discOf, makeSucker } from "../src/models/suckerModel.js";
import { sixgillModel } from "../src/models/sixgill.js";
import { makeHumpback } from "../src/models/cetaceanModels.js";

const positions = [
  ...Array.from({ length: FIRST_NEW }, () => [0, -6, -5, 1]),
  ...additionalSpawns(),
];
const sixgill = sixgillModel();
sixgill.userData.phase ??= { value: 0 };
const whaleModel = makeHumpback(0);
const start = (park = false) => {
  const school = population(positions, park);
  return { school, s: createSuckers(school, { shark: sixgill, sixgill, whale: whaleModel }) };
};
const newShark = (extra = {}) => ({
  position: new V(3, -60, -6), heading: 0.7, pitch: 0.1, size: 4.6, sixgill: true, ...extra,
});
const at = new V(0, -60, 0);
const riders = (s, n) => s.groups[n].members.filter((f) => f.host);

test("Suckerfish have a journal entry and fit the 20 m net", () => {
  for (const { id, spawn } of suckers) {
    assert.equal(species[id][2], "Rare");
    assert.equal(habitatDepth(id), -spawn[1]);
    assert.ok(isCatchable(id));
    assert.equal(netNeeded(id), 20);
  }
  const goals = goalChoices({ owned: [], canNet: () => true }, "net");
  assert.ok(goals.includes(SHARKSUCKER) && goals.includes(WHALESUCKER));
});

test("Nine in ten sharks and whales carry one to four suckerfish", () => {
  const { school, s } = start();
  assert.equal(balance.suckers.chance, 0.9);
  const whale = school[HUMPBACK];
  const counts = [[], []];
  const player = at.clone();
  for (let n = 0; n < 3000; n++) {
    moveSuckers(s, newShark(), whale, player, 0.016);
    counts[0].push(riders(s, 0).length);
    counts[1].push(riders(s, 1).length);
    moveSuckers(s, null, null, player, 0.016);
    assert.ok(s.groups.every((g) => g.members.every((f) => f.absent && !f.host)));
  }
  for (const [n, [least, most]] of [balance.suckers.shark, balance.suckers.whale].entries()) {
    const some = counts[n].filter(Boolean);
    const share = some.length / counts[n].length;
    assert.ok(share > 0.87 && share < 0.93, "Share " + share);
    assert.equal(Math.min(...some), least);
    assert.equal(Math.max(...some), most);
  }
});

test("The disc stays on the moving skin of the host", () => {
  const { school, s } = start();
  const whale = school[HUMPBACK];
  whale.riders = balance.suckers.whale[1];
  const shark = newShark({ riders: balance.suckers.shark[1] });
  whale.position.set(0, -4, 0);
  for (const [host, model, n, kind] of [[shark, sixgill, 0, "sixgill"], [whale, whaleModel, 1, "whale"]]) {
    // Bend a copy of the skin as the graphics card does, and measure it.
    const mesh = model.isMesh ? model : model.children[0];
    const skin = new Mesh(mesh.geometry.clone(), mesh.material);
    const rest = mesh.geometry.attributes.position;
    const swim = (phase) => {
      const p = skin.geometry.attributes.position,
        wave = new V();
      for (let j = 0; j < p.count; j++) {
        sways[kind](rest.getX(j), phase, wave);
        p.setXYZ(j, rest.getX(j), rest.getY(j) + wave.y, rest.getZ(j) + wave.z);
      }
      skin.geometry.computeBoundingSphere();
    };
    skin.scale.setScalar(host.size);
    let slid = 0;
    for (let k = 0; k < 400; k++) {
      host.heading += 0.01;
      host.position.x += 0.02;
      model.userData.phase.value = k * 0.1;
      moveSuckers(s, shark, whale, host.position, 0.1);
      if (k % 8) continue;
      swim(k * 0.1);
      skin.position.copy(host.position);
      skin.rotation.set(0, host.heading, -(host.pitch ?? host.incline), "YXZ");
      skin.updateMatrixWorld(true);
      for (const f of riders(s, n)) {
        if (f.sliding) slid++;
        const disc = discOf(f.i);
        const up = new V(0, 1, 0).applyQuaternion(f.grip);
        const touch = new V(disc.x, disc.y, 0).multiplyScalar(f.size)
          .applyQuaternion(f.grip).add(f.position);
        const [hit] = new Raycaster(touch.clone().addScaledVector(up, -2), up)
          .intersectObject(skin, true);
        assert.ok(hit && Math.abs(hit.distance - 2) < 0.006 * host.size, f.i + " " + f.rider + " " + (hit?.distance - 2));
        // It faces the same way as its host.
        const nose = new V(-1, 0, 0).applyQuaternion(f.grip);
        const ahead = new V(-1, 0, 0).applyEuler(skin.rotation);
        assert.ok(nose.dot(ahead) > 0.85, "Nose " + nose.dot(ahead));
      }
    }
    assert.ok(slid > 0);
  }
  assert.equal(riders(s, 0).length, 3);
  assert.equal(riders(s, 1).length, 4);
});

test("A caught, frightened or orphaned suckerfish swims free and then leaves", () => {
  const { s } = start();
  const shark = newShark({ riders: 3 });
  const player = shark.position.clone().add(new V(2, 0, 0));
  moveSuckers(s, shark, null, player, 0.016);
  const [a, b, c] = riders(s, 0);
  letGo(a);
  assert.ok(a.free && !a.host && !a.absent && shark.riders === 2);
  b.panic = 1;
  moveSuckers(s, shark, null, player, 0.016);
  assert.ok(b.free && !b.host && shark.riders === 1 && c.host === shark);
  // Hiding the shark, as on an island, does not refill it.
  moveSuckers(s, null, null, player, 0.016);
  moveSuckers(s, shark, null, player, 0.016);
  assert.equal(riders(s, 0).length, 1);
  shark.hp = 0;
  moveSuckers(s, null, null, player, 0.016);
  assert.ok(c.free && !c.host && !c.absent);
  moveSuckers(s, null, null, new V(60, -5, 0), 0.016);
  assert.ok([a, b, c].every((f) => f.absent && !f.free));
});

test("A saved suckerfish swims in the sanctuary", () => {
  const { school } = start(true);
  for (const id of [SHARKSUCKER, WHALESUCKER]) {
    const all = school.filter((f) => f.i === id);
    assert.equal(all.filter((f) => !f.absent).length, 1);
    assert.ok(!school[id].absent && school[id].free);
  }
  assert.equal(start().school.length, school.length);
});

test("The model is one unit long and its disc lies on top", () => {
  for (const id of [SHARKSUCKER, WHALESUCKER]) {
    const { geometry } = makeSucker(id).children[0];
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    assert.ok(Math.abs(max.x - min.x - 1) < 0.02);
    assert.ok(!geometry.attributes.position.array.some(Number.isNaN));
  }
});
