import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { balance, PERIWINKLE, DOG_WHELK, URCHIN, MANTIS, PISTOL, TIGER_PISTOL, WATCHMAN, YELLOW_WATCHMAN } from "../src/config/balance.js";
import { isCatchable, species } from "../src/data/catalog.js";
import { goalChoices, goalFish, goalInfo, goalInvertebrates, goalSharks, isCrustacean, isMollusk } from "../src/gameplay/goals.js";
import {
  createWallet,
  goalPenalty,
  goalReward,
  heal,
  hurt,
  maxHealth,
  netHolds,
  netNeeded,
} from "../src/economy/wallet.js";

const { nets, guns, goals, health } = balance;
const rich = (money = 1000) => ({ aquaShop: JSON.stringify({ money }) });
const pick = (rarity) => species.findIndex((s) => s[2] === rarity);

test("Every species has a goal payout and health", () => {
  species.forEach((s, i) => {
    assert.ok(goals[s[2]], s[0]);
    assert.ok(maxHealth({ i }) > 0, s[0]);
  });
});
test("Shooting pays a share of the reward but the penalty stays whole", () => {
  const id = pick("Legendary");
  assert.equal(goalReward(id), goals.Legendary.earn);
  assert.equal(goalReward(id, true), goals.Legendary.earn * balance.killShare);
  assert.equal(goalPenalty(id), goals.Legendary.lose);
});
test("Losses never push the balance below zero", () => {
  const w = createWallet({});
  assert.equal(w.money, balance.startingMoney);
  w.earn(2.5);
  assert.equal(w.lose(6), balance.startingMoney + 2.5);
  assert.equal(w.money, 0);
});
test("A better net replaces the old one and cannot be downgraded", () => {
  const w = createWallet(rich());
  assert.equal(w.range(), nets[0].range);
  assert.ok(w.buyNet(2));
  assert.equal(w.range(), nets[2].range);
  assert.equal(w.money, 1000 - nets[2].price);
  assert.equal(w.buyNet(1), false);
  assert.equal(w.money, 1000 - nets[2].price);
});
test("Purchases need enough money, and bullets need the gun", () => {
  const poor = createWallet(rich(guns.pistol.price - 1));
  assert.equal(poor.buyGun("pistol"), false);
  assert.equal(poor.buyAmmo("pistol"), false);
  assert.equal(poor.money, guns.pistol.price - 1);
});
test("The gun slot holds one gun and purchases survive a reload", () => {
  const storage = rich();
  const w = createWallet(storage);
  w.buyGun("pistol");
  w.buyGun("machineGun");
  assert.equal(w.gun, "machineGun");
  w.buyAmmo("machineGun");
  assert.ok(w.useBullet());
  w.equip("pistol");
  assert.equal(w.useBullet(), false);
  const again = createWallet(storage);
  assert.equal(again.gun, "pistol");
  assert.deepEqual(again.owned, ["pistol", "machineGun"]);
  assert.equal(again.ammo.machineGun, guns.machineGun.ammoPack - 1);
  assert.equal(again.money, w.money);
});
test("A damaged save starts over instead of crashing", () => {
  for (const aquaShop of ["{oops", "null", '{"money":-5,"net":99,"gun":"x"}']) {
    const w = createWallet({ aquaShop });
    assert.equal(w.money, balance.startingMoney);
    assert.equal(w.gun, null);
    assert.ok(w.range() > 0);
  }
});
test("Every net holds the species that ignore its limits", () => {
  const named = (name) => species.findIndex((s) => s[0] === name);
  for (const name of [
    "Mandarinfish",
    "Imperial Gold Koi",
    "Achilles Tang",
    "Scarlet Skunk Cleaner Shrimp",
  ])
    for (const net of nets) assert.ok(netHolds(net, named(name)), name);
  // balance.js writes journal IDs as plain numbers.
  for (const [name, hp] of [
    ["Celestial Oarfish", 50],
    ["White-spotted Pufferfish", 10],
    ["Electric Eel", 20],
    ["Bluespotted Stingray", 18],
    ["Great Barracuda", 30],
    ["Sailfish", 80],
    ["Bottlenose Dolphin", 60],
    ["Humpback Whale", 240],
  ])
    assert.equal(health.species[named(name)], hp, name);
});
test("Catches, hints and goals agree on minimum net sizes", () => {
  for (const [name, minimum] of [
    ["Queen Angelfish", 15],
    ["Emperor Angelfish", 15],
    ["Flame Angelfish", 15],
    ["Regal Blue Tang", 15],
    ["Yellow Tang", 15],
    ["Achilles Tang", 15],
    ["Great Barracuda", 30],
    ["Sailfish", 30],
    ["Bottlenose Dolphin", 30],
  ]) {
    const id = species.findIndex((s) => s[0] === name);
    assert.equal(netNeeded(id), minimum, name);
    const w = createWallet(rich());
    for (const [i, net] of nets.entries()) {
      if (i) assert.ok(w.buyNet(i));
      const eligible = net.range >= minimum;
      assert.equal(w.canNet(id), eligible, name);
      assert.equal(goalChoices(w, "net").includes(id), eligible, name);
    }
  }
});
test("No net holds a whale, but it can be shot and be a gun goal", () => {
  const id = species.findIndex((s) => s[0] === "Humpback Whale");
  assert.equal(netNeeded(id), undefined);
  const w = createWallet(rich());
  w.buyNet(2);
  w.buyGun("rifle");
  assert.equal(w.canNet(id), false);
  assert.ok(!goalChoices(w, "net").includes(id));
  assert.ok(goalChoices(w, "gun").includes(id));
  const f = { i: id };
  let shots = 1;
  while (!hurt(f, guns.rifle.damage)) shots++;
  assert.equal(shots, 240 / guns.rifle.damage);
});
test("Damage kills at zero health and wounds heal over time", () => {
  const f = { i: pick("Common") };
  const full = health.rarity.Common;
  assert.equal(hurt(f, full - 1), false);
  heal(f, health.healEvery);
  assert.equal(f.hp, 1 + health.healAmount);
  heal(f, 1000);
  assert.equal(f.hp, undefined);
  assert.equal(hurt(f, full), true);
  assert.equal(maxHealth({ sixgill: true }), health.sixgill);
  assert.equal(maxHealth({ sixgill: false }), health.shark);
});
test("Net goals fit the net, while gun goals open everything to a gun owner", () => {
  const w = createWallet(rich());
  let previous = [];
  for (let i = 0; i < nets.length; i++) {
    if (i) assert.ok(w.buyNet(i));
    const choices = goalChoices(w, "net");
    assert.ok(choices.length > previous.length);
    // An upgrade never takes away a fish.
    assert.ok(previous.every((id) => choices.includes(id)));
    for (const id of choices) {
      const { maxLength = Infinity, rarities, always } = nets[i];
      if (always?.includes(id)) continue;
      assert.ok(species[id][4] <= maxLength);
      if (rarities) assert.ok(rarities.includes(species[id][2]));
    }
    previous = choices;
  }
  assert.deepEqual(previous, [...goalFish, ...goalInvertebrates].filter(isCatchable));
  assert.deepEqual(goalChoices(w, "gun"), []);
  const armed = createWallet(rich());
  const small = goalChoices(armed, "net");
  armed.buyGun("pistol");
  assert.deepEqual(goalChoices(armed, "net"), small);
  assert.deepEqual(goalChoices(armed, "gun"), [...goalFish, ...goalSharks]);
});
test("Net goals can ask for every crustacean and mollusk, but gun goals cannot", () => {
  const names = (test) => goalInvertebrates.filter(test).map((id) => species[id][0]).sort();
  assert.deepEqual(names(isCrustacean), [
    "Acorn Barnacle", "American Lobster", "Blue Crab", "Caribbean Spiny Lobster",
    "Common Prawn", "Emerald Crab", "Giant Isopod", "Japanese Spider Crab", "Peacock Mantis Shrimp", "Randall’s Pistol Shrimp",
    "Reef Crab", "Scarlet Skunk Cleaner Shrimp", "Tiger Pistol Shrimp",
  ]);
  assert.deepEqual(names(isMollusk), [
    "Blue Mussel", "Common Periwinkle", "Day Octopus", "Dog Whelk", "Dumbo Octopus", "Hard Clam",
    "Manila Clam", "Queen Scallop", "Strawberry Squid", "Vampire Squid",
  ]);
  const w = createWallet(rich());
  w.buyGun("pistol");
  const starter = goalChoices(w, "net");
  // The starter net is too short for lobsters and the octopus.
  for (const id of goalInvertebrates) {
    assert.equal(starter.includes(id), netNeeded(id) === 15, species[id][0]);
    assert.ok(!goalChoices(w, "gun").includes(id));
    assert.ok(existsSync("public/" + goalInfo(id).image + ".webp"));
    assert.ok(goalReward(id) > 0 && goalPenalty(id) > 0);
  }
});
test("Shark goals have a card, a reward and a penalty", () => {
  for (const id of goalSharks) {
    assert.ok(goalInfo(id).name && goalInfo(id).where);
    assert.ok(existsSync("public/" + goalInfo(id).image + ".webp"));
    assert.equal(goalReward(id, true), goals.Shark.earn * balance.killShare);
    assert.equal(goalPenalty(id), goals.Shark.lose);
  }
});

test("Both reef snails have 8 HP and fit the starter net", () => {
  for (const [i, name] of [[PERIWINKLE, "Common Periwinkle"], [DOG_WHELK, "Dog Whelk"]]) {
    assert.equal(species[i][0], name);
    assert.equal(maxHealth({ i }), 8);
    assert.equal(netNeeded(i), 15);
    assert.ok(nets.every((net) => netHolds(net, i)));
  }
});

test("Purple sea urchins have 10 HP and fit the 15 m starter net", () => {
  assert.equal(species[URCHIN][0], "Purple Sea Urchin");
  assert.equal(maxHealth({ i: URCHIN }), 10);
  assert.equal(netNeeded(URCHIN), 15);
  assert.ok(createWallet({}).canNet(URCHIN));
});

test("Both pistol shrimps and both gobies have individual HP and fit the 15 m net", () => {
  const wallet = createWallet({});
  for (const [i, hp] of [[PISTOL, 10], [TIGER_PISTOL, 10], [WATCHMAN, 15], [YELLOW_WATCHMAN, 15]]) {
    assert.equal(species[i][2], "Rare");
    assert.equal(maxHealth({ i }), hp);
    assert.equal(netNeeded(i), 15);
    assert.ok(wallet.canNet(i));
    const animal = { i };
    assert.equal(hurt(animal, hp - 1), false);
    assert.equal(hurt(animal, 1), true);
  }
});

test("Peacock mantis shrimp have 18 HP and fit the 15 m starter net", () => {
  const shrimp = { i: MANTIS };
  assert.equal(maxHealth(shrimp), 18);
  assert.equal(netNeeded(MANTIS), 15);
  assert.ok(createWallet({}).canNet(MANTIS));
  assert.equal(hurt(shrimp, 17), false);
  assert.equal(hurt(shrimp, 1), true);
});
