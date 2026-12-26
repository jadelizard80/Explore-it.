import test from "node:test";
import assert from "node:assert/strict";
import {
  abilityOf,
  isFeared,
  sparesForm,
  speedsOf,
} from "../src/gameplay/forms.js";
import { DOLPHIN, FIRST_BIRD, FROG, species } from "../src/data/catalog.js";
import { createSwimmer, moveFish } from "../src/animals/behaviors.js";
import { BARRACUDA } from "../src/animals/predators.js";
import { EEL, OCTOPUS, STONEFISH } from "../src/gameplay/hazards.js";
import { MUSSEL } from "../src/data/bivalves.js";
import { GOLDEN_KOI, MANOWAR, MANTIS, PISTOL, balance } from "../src/config/balance.js";
import { Vector3 } from "three";
import { besideNest, bodyOf, moveAs, nearNest, wayOf } from "../src/gameplay/formMoves.js";
import { SAND_Y, boulderAt, ledgeAt, nearestOpening, underCover } from "../src/world/caves.js";
import { carve } from "../src/world/carvedRock.js";
import { crackAt } from "../src/world/boulders.js";
import {
  POND, POND_LEVEL, RIM, SHORE, coastDistance, groundAt, nearestPond,
} from "../src/world/islands.js";

const animal = (i) => createSwimmer([0, -5, 0, 1], i);
const shark = {};

test("Every species is a form with an ability and playable speeds", () => {
  const { least, most } = balance.forms;
  for (let i = 0; i < species.length; i++) {
    const f = animal(i);
    assert.ok(abilityOf(f).name, species[i][0]);
    const { swim, sprint } = speedsOf(f);
    if (balance.forms.slow[wayOf(f)]) {
      assert.ok(swim >= 0.5 && sprint > swim, species[i][0]);
      continue;
    }
    assert.ok(swim >= least[0] && swim <= least[1], species[i][0]);
    assert.ok(sprint >= most[0] && sprint <= most[1], species[i][0]);
  }
});

test("Abilities follow the animal", () => {
  assert.deepEqual(
    [0, BARRACUDA, STONEFISH, EEL, OCTOPUS, DOLPHIN].map(
      (i) => abilityOf(animal(i)).kind,
    ),
    ["dart", "bite", "sting", "sting", "ink", "sonar"],
  );
  assert.equal(abilityOf(shark).damage, 40);
  assert.ok(speedsOf(animal(DOLPHIN)).swim > speedsOf(animal(STONEFISH)).swim);
});

test("Predators fear their own", () => {
  assert.ok(isFeared(shark) && isFeared(animal(BARRACUDA)) && !isFeared(animal(0)));
});

test("A barracuda goes after half of the fish it meets, and no other animals", () => {
  const { eatsYou, calm } = balance.hunters;
  assert.equal(eatsYou, 0.5);
  const meet = (id, roll, f = animal(BARRACUDA)) => {
    const form = { fish: animal(id) };
    return { form, f, spares: (distance = 5, dt = 0) => sparesForm(form, f, distance, dt, () => roll) };
  };
  for (const id of [9, OCTOPUS, STONEFISH, MUSSEL, FIRST_BIRD, FROG, GOLDEN_KOI, PISTOL, MANTIS, MANOWAR]) {
    assert.ok(meet(id, 0).spares(), species[id][0]);
    // Not even one that was already chasing the diver.
    assert.ok(meet(id, 0, Object.assign(animal(BARRACUDA), { alert: 1 })).spares());
  }
  let hunted = 0;
  for (let n = 0; n < 100; n++) if (!meet(4, n / 100).spares()) hunted++;
  assert.equal(hunted, 50);
  // It decides when they meet, once.
  const far = meet(4, 0.9);
  assert.ok(!far.spares(20) && !far.form.spared);
  assert.ok(far.spares());
  assert.ok(far.form.spared >= calm[0] && far.form.spared <= calm[1]);
  assert.ok(sparesForm(far.form, far.f, 1, 1, () => 0));
  assert.ok(!sparesForm(far.form, far.f, 1, calm[1], () => 0), "Later it may change its mind");
  const near = meet(4, 0.1);
  for (let i = 0; i < 5; i++) assert.ok(!sparesForm(near.form, near.f, 5, 1, () => (i ? 0.99 : 0.1)));
  // After the chase, the next meeting is a new decision.
  near.f.calm = 40;
  assert.ok(!near.spares() && !near.form.wanted);
  near.f.calm = 0;
  assert.ok(sparesForm(near.form, near.f, 5, 0, () => 0.9));
});

const at = (x, y, z) => Object.assign(new Vector3(x, y, z), { sunk: 0 });
// Swim in one direction for a while, one frame at a time.
function travel(way, p, direction, seconds, body, dens) {
  for (let time = 0; time < seconds; time += 1 / 60)
    moveAs(way, p, new Vector3(...direction).multiplyScalar(1 / 60), 1 / 60, body, dens);
  return p;
}

test("Each kind of animal moves in its own way and has its own size", () => {
  const ways = { 0: "swim", [FIRST_BIRD]: "fly", [FROG]: "hop", [GOLDEN_KOI]: "pond", [MUSSEL]: "crawl" };
  for (const id in ways) assert.equal(wayOf(animal(Number(id))), ways[id]);
  assert.equal(wayOf({ ...animal(9), shore: true }), "shore");
  assert.equal(wayOf(shark), "swim");
  assert.ok(bodyOf({ size: 0.25 }) < 0.07 && bodyOf({ size: 9 }) === 1.6);
});

test("A shrimp fits under a ledge, and a diver or a big fish does not", () => {
  const rock = ledgeAt(0, 0);
  const front = () => [rock.x + 1.7 * Math.sin(rock.angle), rock.z + 1.7 * Math.cos(rock.angle)];
  const inwards = [-Math.sin(rock.angle), 0, -Math.cos(rock.angle)];
  const far = (p) => Math.hypot(p.x - rock.x, p.z - rock.z);
  const [x, z] = front();
  const shrimp = travel("swim", at(x, SAND_Y + 0.07, z), inwards, 1.7, 0.06);
  assert.ok(far(shrimp) < 0.1);
  assert.equal(underCover(shrimp, 0.06), "Under a rock");
  // The cap is a roof, and the way out is open on the other side.
  travel("swim", shrimp, [0, 1, 0], 1, 0.06);
  assert.ok(shrimp.y < SAND_Y + 0.22);
  travel("swim", shrimp, inwards, 1.7, 0.06);
  assert.ok(far(shrimp) > 1.5);
  assert.equal(underCover(shrimp, 0.06), null);
  for (const body of [0.3, 0.8]) {
    const big = travel("swim", at(x, SAND_Y + body, z), inwards, 1.6, body);
    assert.ok(far(big) > 0.8, String(body));
  }
});

test("Small fish swim into the cracks of a boulder but not through the rock", () => {
  let rock;
  for (let i = 0; !rock; i++) rock = boulderAt(i, 0);
  const body = 0.1;
  const d = (p) => Math.hypot(p.x - rock.x, p.z - rock.z);
  for (const k of [0, 1, 2]) {
    const { entrance, inside } = crackAt(rock, k);
    const go = inside.clone().sub(entrance).normalize().toArray();
    const width = d(entrance) - 1;
    const fish = travel("swim", at(...entrance.toArray()), go, 2.2, body);
    assert.ok(d(fish) < width - 0.8, "crack " + k);
    assert.equal(underCover(fish, body), "In a crack");
    travel("swim", fish, go.map((v) => -v), 2.2, body);
    assert.ok(d(fish) > width);
  }
  // From every side, the surface keeps it out.
  for (let n = 0; n < 60; n++) {
    const a = (n * Math.PI) / 30, h = 0.05 + (n % 7) * 0.11;
    const p = at(rock.x + 5 * Math.cos(a), SAND_Y + h * rock.height, rock.z + 5 * Math.sin(a));
    travel("swim", p, [-3 * Math.cos(a), 0, -3 * Math.sin(a)], 2, body);
    const angle = (Math.atan2(p.z - rock.z, p.x - rock.x) + 2 * Math.PI) % (2 * Math.PI);
    const t = Math.max(0, (p.y - SAND_Y) / rock.height);
    assert.ok(t >= 1 || d(p) > carve(rock, angle, t)[0], "side " + n);
  }
});

test("Pistol shrimps swim into the nest and out again", () => {
  const center = new Vector3(1.5, SAND_Y, 4.5), dens = [{ center }];
  const p = at(0, 0, 0);
  const yaw = besideNest(center, p, 0.0625);
  assert.ok(nearNest(p, dens));
  const ahead = [Math.sin(yaw), 0, -Math.cos(yaw)];
  travel("swim", p, ahead.map((v) => 0.5 * v), 1.1, 0.0625, dens);
  travel("swim", p, [0, -0.5, 0], 3, 0.0625, dens);
  assert.ok(p.sunk > 0.4 && p.sunk < 0.6, String(p.sunk));
  // The end of the tunnel lies on the far side.
  assert.ok(p.clone().sub(center).dot(new Vector3(...ahead)) > 0.4);
  travel("swim", p, [0, 0.5, 0], 3, 0.0625, dens);
  assert.ok(p.sunk === 0 && p.y > SAND_Y + 0.2);
  // Everyone else stays on top of the sand.
  p.set(center.x, SAND_Y + 0.3, center.z);
  travel("swim", p, [0, -0.5, 0], 3, 0.0625);
  assert.ok(p.y >= SAND_Y + 0.0625 && !p.sunk);
});

test("Birds, pond animals, shore animals and shells stay where they belong", () => {
  const island = nearestPond(0, 0);
  const r = (p) => coastDistance(island, p.x, p.z);
  for (let n = 0; n < 12; n++) {
    const go = [3 * Math.cos(n), -1, 3 * Math.sin(n)];
    const bird = travel("fly", at(island.x, 6, island.z), go, 10, 0.15);
    assert.ok(bird.y >= 0.45);
    const koi = travel("pond", at(island.x, POND_LEVEL - 0.3, island.z), go, 4, 0.18);
    assert.ok(r(koi) < POND && koi.y < POND_LEVEL && koi.y >= groundAt(koi.x, koi.z));
    const frog = travel("hop", at(island.x, POND_LEVEL, island.z), go, 8, 0.1);
    assert.ok(r(frog) <= SHORE && frog.y > 0);
    const crab = travel("shore", at(island.x, 2.5, island.z + 11), go, 10, 0.06);
    assert.ok(r(crab) < RIM && crab.y > -1);
    assert.ok(Math.abs(crab.y - groundAt(crab.x, crab.z) - 0.06) < 0.05);
  }
  // A shell sinks onto the sand and does not fall into a cave.
  const cave = nearestOpening(0, -10);
  const shell = travel("crawl", at(cave.x + 6, SAND_Y - 0.1, cave.z), [-1, 0, 0], 12, 0.1);
  assert.ok(shell.y >= SAND_Y + 0.1 - 1e-9 && shell.x > cave.x);
});

test("Fish do not flee from a player who is an animal", () => {
  for (const calm of [false, true]) {
    const f = createSwimmer([0, -5, 0, 0.6], 2);
    moveFish(f, 1 / 60, new Vector3(1, -5, 0), 0, 0, calm);
    assert.equal(!!f.panic, !calm);
  }
});
