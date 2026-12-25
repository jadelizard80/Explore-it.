import { balance } from "../config/balance.js";
import { species } from "../data/catalog.js";

const { nets, guns, goals, health } = balance;
const cents = (value) => Math.round(value * 100) / 100;
export function dollars(value) {
  return "$" + (Number.isInteger(value) ? value : value.toFixed(2));
}

export function netHolds(net, id) {
  if (net.range < (balance.minimumNetRange[id] ?? 0)) return false;
  const [, , rarity, , length] = species[id];
  return (
    !!net.always?.includes(id) ||
    (length <= (net.maxLength ?? Infinity) &&
      (net.rarities?.includes(rarity) ?? true))
  );
}
// Range of the smallest net that holds a species.
export function netNeeded(id) {
  return nets.find((net) => netHolds(net, id))?.range;
}

// Money, the net and the gun slot. Saved after every change.
export function createWallet(storage, key = "aquaShop") {
  let saved = {};
  try {
    saved = JSON.parse(storage[key] || "{}") ?? {};
  } catch {
    // An unreadable save starts a new wallet instead of stopping the game.
  }
  const amount = (value, fallback) =>
    Number.isFinite(value) && value >= 0 ? value : fallback;
  const w = {
    money: amount(saved.money, balance.startingMoney),
    net: Math.min(amount(saved.net, 0) | 0, nets.length - 1),
    owned: Object.keys(guns).filter((id) => saved.owned?.includes?.(id)),
    gun: null,
    ammo: {},
  };
  if (w.owned.includes(saved.gun)) w.gun = saved.gun;
  for (const id in guns) w.ammo[id] = amount(saved.ammo?.[id], 0) | 0;

  const save = () => (storage[key] = JSON.stringify(w));
  function pay(price) {
    if (w.money < price) return false;
    w.money = cents(w.money - price);
    return true;
  }
  return Object.assign(w, {
    range: () => nets[w.net].range,
    canNet: (id) => netHolds(nets[w.net], id),
    earn(value) {
      w.money = cents(w.money + value);
      save();
      return value;
    },
    // The balance never goes below zero. Returns what was really taken.
    lose(value) {
      const taken = Math.min(w.money, value);
      w.money = cents(w.money - taken);
      save();
      return cents(taken);
    },
    // A better net replaces the current one in the same slot.
    buyNet(index) {
      if (!nets[index] || index <= w.net || !pay(nets[index].price))
        return false;
      w.net = index;
      save();
      return true;
    },
    buyGun(id) {
      if (!guns[id] || w.owned.includes(id) || !pay(guns[id].price))
        return false;
      w.owned.push(id);
      w.gun = id;
      save();
      return true;
    },
    buyAmmo(id) {
      if (!w.owned.includes(id) || !pay(guns[id].ammoPrice)) return false;
      w.ammo[id] += guns[id].ammoPack;
      save();
      return true;
    },
    equip(id) {
      if (!w.owned.includes(id)) return false;
      w.gun = id;
      save();
      return true;
    },
    useBullet() {
      if (!w.gun || w.ammo[w.gun] < 1) return false;
      w.ammo[w.gun]--;
      save();
      return true;
    },
  });
}

// Shark goals use a name instead of a journal ID.
const payout = (id) => goals[species[id]?.[2] ?? "Shark"];
export function goalReward(id, killed = false) {
  return cents(payout(id).earn * (killed ? balance.killShare : 1));
}
export function goalPenalty(id) {
  return payout(id).lose;
}

export function maxHealth(f) {
  // Sharks patrol without a journal ID.
  if (f.i === undefined) return f.sixgill ? health.sixgill : health.shark;
  return health.species[f.i] ?? health.rarity[species[f.i][2]];
}
// An animal without a health value is unhurt. Returns true when it dies.
export function hurt(f, damage) {
  f.hp = (f.hp ?? maxHealth(f)) - damage;
  return f.hp <= 0;
}
export function heal(f, dt) {
  if (f.hp === undefined) return;
  f.hp += (dt * health.healAmount) / health.healEvery;
  if (f.hp >= maxHealth(f)) f.hp = undefined;
}
