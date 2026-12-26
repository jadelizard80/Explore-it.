import test from "node:test";
import assert from "node:assert/strict";
import { openAccount, splitSave } from "../src/platform/accounts.js";
import { createStorage } from "../src/platform/storage.js";
import { createWallet } from "../src/economy/wallet.js";

function fakeBackend() {
  const items = new Map();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
}

test("Saves reach the site's storage and survive a reload", () => {
  const backend = fakeBackend();
  createWallet(createStorage(backend)).earn(7);
  const storage = createStorage(backend);
  assert.equal(createWallet(storage).money, createWallet({}).money + 7);
  storage.aquaGoal = 5;
  assert.equal(backend.getItem("aquaGoal"), "5");
  delete storage.aquaGoal;
  assert.equal(storage.aquaGoal, undefined);
  assert.equal(backend.getItem("aquaGoal"), null);
});

test("The game keeps its state for the visit when storage is blocked", () => {
  const fail = () => {
    throw new Error("blocked");
  };
  for (const backend of [
    null,
    { getItem: fail, setItem: fail, removeItem: fail },
    { getItem: () => "old", setItem: fail, removeItem: fail },
  ]) {
    const storage = createStorage(backend);
    storage.aquaGoal = "5";
    assert.equal(storage.aquaGoal, "5");
    delete storage.aquaGoal;
    assert.equal(storage.aquaGoal, undefined);
  }
});

test("Morph on and Morph off keep separate gear, and both survive a switch", () => {
  const storage = createStorage(fakeBackend());
  storage.aquaShop = '{"money":1000}';
  splitSave(storage);
  const on = openAccount(storage, true),
    off = openAccount(storage, false);
  createWallet(on).buyGun("machineGun");
  on.aquaLog = "{}";
  const other = createWallet(off);
  assert.deepEqual([other.money, other.owned, other.gun], [createWallet({}).money, [], null]);
  assert.equal(off.aquaLog, undefined);
  other.earn(5);
  off.aquaGoal = "5";
  assert.equal(createWallet(on).gun, "machineGun");
  assert.equal(on.aquaGoal, undefined);
  assert.equal(createWallet(off).money, other.money);
  delete off.aquaGoal;
  assert.equal(off.aquaGoal, undefined);
});

test("An older save goes to the account in use, once", () => {
  for (const mode of [undefined, "on", "off"]) {
    const storage = createStorage(fakeBackend());
    storage.aquaShop = '{"money":321}';
    if (mode) storage.aquaMorph = mode;
    splitSave(storage);
    const money = (morph) => createWallet(openAccount(storage, morph)).money;
    assert.equal(money(mode !== "off"), 321);
    assert.notEqual(money(mode === "off"), 321);
    // Another visit with the other mode moves nothing.
    storage.aquaMorph = mode === "off" ? "on" : "off";
    splitSave(storage);
    assert.equal(money(mode !== "off"), 321);
  }
});
