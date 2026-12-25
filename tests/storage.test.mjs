import test from "node:test";
import assert from "node:assert/strict";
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
