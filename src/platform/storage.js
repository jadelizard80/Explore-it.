// Saves work the same everywhere: storage.key reads, storage.key = "text"
// writes and "delete storage.key" removes. "backend" has the methods of
// localStorage. A save that fails is kept in memory, so the game goes on.
export function createStorage(backend) {
  const memory = new Map();
  return new Proxy(Object.create(null), {
    get(_, key) {
      if (typeof key !== "string") return undefined;
      if (memory.has(key)) return memory.get(key);
      try {
        return backend?.getItem(key) ?? undefined;
      } catch {
        return undefined;
      }
    },
    set(_, key, value) {
      try {
        backend.setItem(key, String(value));
        memory.delete(key);
      } catch {
        memory.set(key, String(value));
      }
      return true;
    },
    deleteProperty(_, key) {
      memory.delete(key);
      try {
        backend.removeItem(key);
      } catch {
        // Hide the old value for the rest of this visit.
        memory.set(key, undefined);
      }
      return true;
    },
  });
}
