import test from "node:test";
import assert from "node:assert/strict";
import {
  abilityOf,
  canBecome,
  isFeared,
  speedsOf,
} from "../src/gameplay/forms.js";
import { DOLPHIN, FIRST_BIRD, FROG, species } from "../src/data/catalog.js";
import { createSwimmer } from "../src/animals/behaviors.js";
import { BARRACUDA } from "../src/animals/predators.js";
import { EEL, OCTOPUS, STONEFISH } from "../src/gameplay/hazards.js";
import { MUSSEL } from "../src/data/bivalves.js";
import { balance } from "../src/config/balance.js";

const animal = (i) => createSwimmer([0, -5, 0, 1], i);
const shark = {};

test("Every species that can be a form has an ability and playable speeds", () => {
  const { least, most } = balance.forms;
  for (let i = 0; i < species.length; i++) {
    const f = animal(i);
    if (!canBecome(f)) continue;
    assert.ok(abilityOf(f).name, species[i][0]);
    const { swim, sprint } = speedsOf(f);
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

test("Birds, frogs and shells cannot be forms, and predators fear their own", () => {
  for (const i of [FIRST_BIRD, FROG, MUSSEL])
    assert.equal(canBecome(animal(i)), false);
  assert.equal(canBecome({ ...animal(0), shore: true }), false);
  assert.ok(canBecome(shark) && isFeared(shark));
  assert.ok(isFeared(animal(BARRACUDA)) && !isFeared(animal(0)));
});
