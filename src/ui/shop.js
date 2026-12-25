import { balance } from "../config/balance.js";
import { species } from "../data/catalog.js";
import { dollars } from "../economy/wallet.js";

const { nets, guns } = balance;
const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");

function netDetail({ maxLength, rarities, always = [] }) {
  // The sardine and the crab have rarity labels of their own.
  const kinds = rarities?.filter((r) => r !== "Schooling" && !/ /.test(r));
  if (!kinds && !maxLength)
    return "Catches everything except sharks and whales.";
  return (
    "Catches " +
    (kinds ? kinds.join(" and ") + " species" : "all species") +
    (maxLength ? " up to " + maxLength + " cm" : "") +
    (always.length
      ? ", plus " +
        new Intl.ListFormat("en-GB").format(always.map((id) => species[id][0]))
      : "") +
    "."
  );
}

// Everything on the shelves. "stats" are [label, value, share of the best].
// "tag" is the price or status, and "action" the button on the counter.
export function products(wallet) {
  const { money, net, owned, gun, ammo } = wallet;
  const most = (key) => Math.max(...Object.values(guns).map((g) => g[key]));
  const longest = Math.max(...nets.map((n) => n.range));
  const buy = (price) => ({
    label: "Buy · " + dollars(price),
    enabled: money >= price,
    note: money >= price ? "" : `You need ${dollars(Math.round((price - money) * 100) / 100)} more.`,
  });
  return {
    Nets: nets.map((n, i) => ({
      key: "net:" + i,
      image: "net-" + i,
      name: n.range + " m net",
      text: netDetail(n),
      stats: [["Range", n.range + " m", n.range / longest]],
      tag: i === net ? "In use" : i < net ? "Upgraded" : dollars(n.price),
      status: i === net ? "using" : i < net ? "owned" : "",
      action:
        i > net
          ? { ...buy(n.price), extra: `Replaces your ${nets[net].range} m net.` }
          : { label: i === net ? "In use" : "Already upgraded", enabled: false },
    })),
    "Underwater guns": Object.entries(guns).map(([id, g]) => {
      const has = owned.includes(id);
      return {
        key: (has ? "equip:" : "gun:") + id,
        image: "gun-" + id,
        name: g.name,
        text:
          `Refills for ${g.refill} s after ${g.round > 1 ? "every " + g.round + " bullets" : "each bullet"}.` +
          " Bullets are sold on the shelf below.",
        stats: [
          ["Damage", g.damage + " HP", g.damage / most("damage")],
          ["Bullets per refill", g.round, Math.max(0.04, g.round / most("round"))],
          ["Range", g.range + " m", g.range / most("range")],
        ],
        tag: !has ? dollars(g.price) : gun === id ? "In use" : "Owned",
        status: !has ? "" : gun === id ? "using" : "owned",
        action: has
          ? { label: gun === id ? "In use" : "Use this gun", enabled: gun !== id }
          : buy(g.price),
      };
    }),
    Bullets: Object.entries(guns).map(([id, g]) => {
      const has = owned.includes(id);
      return {
        key: "ammo:" + id,
        image: "ammo-" + id,
        name: g.name + (g.ammoPack > 1 ? " belt" : " bullet"),
        text: has
          ? `You have ${plural(ammo[id], "bullet")}.`
          : `Buy the ${g.name.toLowerCase()} first.`,
        stats: [["You get", plural(g.ammoPack, "bullet"), 1]],
        tag: dollars(g.ammoPrice),
        status: has ? "" : "locked",
        count: has ? ammo[id] : null,
        action: has ? buy(g.ammoPrice) : { label: "Locked", enabled: false },
      };
    }),
  };
}

// "selected" is a picture name. It stays the same when a gun is bought.
export function shopPage(wallet, selected) {
  const shelves = products(wallet);
  const all = Object.values(shelves).flat();
  const item = all.find((p) => p.image === selected) ?? all[0];
  const picture = (p) => `<img alt="" src="shop/${p.image}.webp" width="480" height="360">`;
  return `<header class="shop-sign">
      <h2>Reef Outfitters</h2>
      <output class="coins" aria-label="Your money">${dollars(wallet.money)}</output>
      <button class="round" id="close" aria-label="Close"><i data-lucide="x"></i></button>
    </header>
    <div class="shop-floor">
      <div class="shelves">${Object.entries(shelves)
        .map(
          ([title, list]) => `<section class="shelf" aria-label="${title}">
          <h3>${title}</h3>
          <div class="plank">${list
            .map(
              (p) => `<button class="product ${p.status}" data-product="${p.image}" aria-pressed="${p === item}">
              ${p.count == null ? "" : `<b class="count" aria-label="You have ${p.count}">${p.count}</b>`}
              ${picture(p)}<span class="name">${p.name}</span><span class="tag">${p.tag}</span></button>`,
            )
            .join("")}</div>
        </section>`,
        )
        .join("")}
      </div>
      <aside class="counter" aria-live="polite">
        <div class="stand">${picture(item)}</div>
        <div class="about">
          <h3>${item.name}</h3>
          <p>${item.text}${item.action.extra ? " " + item.action.extra : ""}</p>
          <dl>${item.stats
            .map(
              ([label, value, share]) =>
                `<div><dt>${label}</dt><dd>${value}</dd><span class="bar"><i style="width:${Math.round(100 * share)}%"></i></span></div>`,
            )
            .join("")}</dl>
          <button class="buy" data-buy="${item.key}" ${item.action.enabled ? "" : "disabled"}>${item.action.label}</button>
          ${item.action.note ? `<p class="note">${item.action.note}</p>` : ""}
        </div>
      </aside>
    </div>
    <p class="hint">Finish goals to earn money. A net goal pays in full and a gun goal pays ${balance.killShare * 100}%.</p>`;
}
