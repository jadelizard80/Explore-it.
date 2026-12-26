// Morph on and Morph off are two separate accounts. Each has its own money,
// gear, journal and goal. The one with Morph on uses the original names, so
// older saves keep working.
const saves = ["aquaShop", "aquaLog", "aquaGoal", "aquaGoalMethod"];

// Reads and writes like "storage", but only in one of the two accounts.
export function openAccount(storage, morph) {
  const name = (key) => (morph ? key : key + "Off");
  return new Proxy(Object.create(null), {
    get: (_, key) => (typeof key === "string" ? storage[name(key)] : undefined),
    set(_, key, value) {
      storage[name(key)] = value;
      return true;
    },
    deleteProperty: (_, key) => delete storage[name(key)],
  });
}

// Saves from before there were two accounts go to the one in use. Runs once.
export function splitSave(storage) {
  if (storage.aquaAccounts) return;
  storage.aquaAccounts = "2";
  if (storage.aquaMorph !== "off") return;
  const off = openAccount(storage, false);
  for (const key of saves) {
    if (storage[key] === undefined) continue;
    off[key] = storage[key];
    delete storage[key];
  }
}
