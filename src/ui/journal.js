import { depths, isCatchable, species } from "../data/catalog.js";
import { journalEntry, journalIds } from "../data/sharks.js";
import { hazards } from "../gameplay/hazards.js";

const slug = (zone) => zone.toLowerCase().replaceAll(" ", "-");
// Shallow to deep, so the frame colors darken with the water.
const habitats = Object.keys(depths).sort((a, b) => depths[a] - depths[b]);

function status(i, record, { catchable, rarity }) {
  if (record[i]) return record[i].saved ? "Saved" : "Released";
  return catchable ? rarity : "Too big to net";
}

// "record" holds the discoveries. The color of a frame stands for a habitat.
// With "morph" on, every animal has a button to become it.
export function journalPage(record, park, morph) {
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
    <div id="entries">${journalIds
      .map((i) => {
        const entry = journalEntry(i);
        const { name, zone, image } = entry;
        return `<div class="entry zone-${slug(zone)} ${record[i] ? "found" : ""}"><button class="item" data-id="${i}" title="${name} · ${zone}">
          <span class="photo"><img alt="" src="${image}.webp">${hazards[i] ? `<b class="danger">−${hazards[i].damage} HP</b>` : ""}</span>
          <strong>${name}</strong><small>${zone}</small><em>${status(i, record, entry)}</em></button>${
          morph ? `<button class="become" data-become="${i}" aria-label="Become ${name}">Become it</button>` : ""
        }</div>`;
      })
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
      const { id } = el.dataset;
      const { name, latin, zone, catchable } = journalEntry(id);
      const matches =
        !area ||
        area === zone ||
        (area === "Discovered" && record[id]) ||
        (area === "Undiscovered" && !record[id] && catchable);
      const hidden = (el.parentElement.hidden =
        !matches || !(name + " " + latin).toLowerCase().includes(q));
      if (!hidden) count++;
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
