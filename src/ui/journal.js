import { CRAB, depths, isCatchable, species, zones } from "../data/catalog.js";
import { hazards } from "../gameplay/hazards.js";

const slug = (zone) => zone.toLowerCase().replaceAll(" ", "-");
// Shallow to deep, so the frame colors darken with the water.
const habitats = Object.keys(depths).sort((a, b) => depths[a] - depths[b]);

function status(i, record) {
  if (record[i]) return record[i].saved ? "Saved" : "Released";
  return isCatchable(i) ? species[i][2] : "Too big to net";
}

// "record" holds the discoveries. The color of a frame stands for a habitat.
export function journalPage(record, park) {
  const total = species.filter((_, i) => isCatchable(i)).length;
  const chip = (area, label = area, zone) =>
    `<button class="chip ${zone ? "zone-" + slug(zone) : ""}" data-area="${area}" aria-pressed="${area === ""}">${label}</button>`;
  return `<div class="row"><h2>Field journal</h2><button class="round" id="close" aria-label="Close"><i data-lucide="x"></i></button></div>
    <div class="progress"><span><b>${Object.keys(record).length}</b> / ${total} discovered</span><i style="--done:${Object.keys(record).length / total}"></i></div>
    <input id="searchFish" type="search" placeholder="Search common or scientific name" aria-label="Search journal">
    <div class="chips" role="group" aria-label="Filter journal">${
      chip("", "All") +
      habitats.map((z) => chip(z, z, z)).join("") +
      chip("Discovered") +
      chip("Undiscovered")
    }</div>
    <div id="entries">${species
      .map(
        ([name], i) => `<button class="item zone-${slug(zones[i])} ${record[i] ? "found" : ""}" data-id="${i}" title="${name} · ${zones[i]}">
          <span class="photo"><img alt="" src="${i === CRAB ? "crab" : i}.webp">${hazards[i] ? `<b class="danger">−${hazards[i].damage} HP</b>` : ""}</span>
          <strong>${name}</strong><small>${zones[i]}</small><em>${status(i, record)}</em></button>`,
      )
      .join("")}<p id="empty" hidden>No matching species</p></div>
    <button class="pill primary" id="park">${park ? "Return to atoll" : "Enter sanctuary"}</button>`;
}

export function wireFilters(page, record) {
  const search = page.querySelector("#searchFish");
  const chips = [...page.querySelectorAll("[data-area]")];
  let area = "";
  function filter() {
    const q = search.value.trim().toLowerCase();
    let count = 0;
    for (const el of page.querySelectorAll("[data-id]")) {
      const id = Number(el.dataset.id);
      const matches =
        !area ||
        area === zones[id] ||
        (area === "Discovered" && record[id]) ||
        (area === "Undiscovered" && !record[id] && isCatchable(id));
      el.hidden =
        !matches || !species[id].slice(0, 2).join(" ").toLowerCase().includes(q);
      if (!el.hidden) count++;
    }
    page.querySelector("#empty").hidden = !!count;
    page.querySelector("#entries").scrollTop = 0;
  }
  search.oninput = filter;
  for (const chip of chips)
    chip.onclick = () => {
      area = chip.dataset.area;
      for (const c of chips) c.setAttribute("aria-pressed", String(c === chip));
      filter();
    };
}
