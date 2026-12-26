import { balance } from "../config/balance.js";
import { BARRACUDA, BITE, VIPERFISH } from "../animals/predators.js";

const places = {
  reef: "Azure Atoll",
  trench: "Midnight Trench",
  deep: "Deep trench",
  island: "Nearest island",
  seagrass: "Seagrass plain",
  kelp: "Kelp forest",
  bloom: "Jellyfish bloom",
};
const keys = (text) =>
  text
    .split(" ")
    .map((k) => (k === "+" || k === "or" ? k : `<kbd>${k.replaceAll("_", " ")}</kbd>`))
    .join(" ");
// Each row is [keys, what they do].
const keyboard = {
  Move: [
    ["Drag", "Look around and aim"],
    ["W A S D", "Swim"],
    ["Shift + W", "Swim fast"],
    ["E", "Go up"],
    ["C", "Go down"],
    ["Scroll", "Change depth"],
  ],
  Act: [
    ["Click or Space", "Fire the net or gun"],
    ["1", "Use the net"],
    ["2", "Use the gun"],
    ["Q", "Sonar"],
    ["Right-click", "Become an animal, with Morph on"],
    ["F", "Use your animal’s ability"],
  ],
  Open: [
    ["J", "Journal, or become the diver again"],
    ["P", "Shop"],
    ["I", "Your story"],
    ["B", "Leave the sanctuary"],
    ["Esc", "These settings"],
  ],
};
// Keep this query the same as the one in touch.css.
export const TOUCH = "(pointer: coarse), (max-width: 650px)";
const touch = {
  Move: [
    ["Drag", "Look around and aim"],
    ["Swim", "Hold to swim forward"],
    ["Fast_swim", "Hold to swim fast. Slide your thumb to switch"],
    ["Up", "Go up"],
    ["Down", "Go down"],
  ],
  Act: [
    ["Fire", "Fire the net or gun. You can also tap the water"],
    ["Net", "Use the net"],
    ["Gun", "Use the gun"],
    ["Radar", "Tap for sonar"],
  ],
};
const guide = (range) => ({
  "Sonar colors": `<ul class="legend">
      <li><i style="background:#7dffde"></i>Harmless animal</li>
      <li><i style="background:#ffb553"></i>Hurts you when you touch it</li>
      <li><i style="background:#ff705f"></i>Bites: shark, barracuda or viperfish</li>
      <li><i class="ring"></i>Cave. A long outline is a trench</li>
      <li><i class="line"></i>Edge of a deep trench, below 50 m</li>
      <li><i class="square"></i>Kelp forest</li>
    </ul>`,
  "Catching animals": [
    `Your net reaches ${range} m. It flies through the water, so aim ahead of fast swimmers.`,
    "Slow down before you get close, or fish dart away.",
    "Small fish hide in rock cracks. Wait until they swim out.",
    "Crabs, lobsters, octopuses and stingrays can hide under the sand.",
    "Sharks and whales are too big for any net, but you can shoot them.",
    "One press starts the machine gun and another press stops it.",
  ],
  "Danger and health": [
    `One bite costs ${BITE.shark} HP from a shark, ${BITE[BARRACUDA]} from a barracuda and ${BITE[VIPERFISH]} from a viperfish.`,
    "Swim away fast to escape. You can also net a barracuda or viperfish, even while it charges.",
    `Only ${Math.round(100 * balance.hunters.sharkChance)}% of sharks attack you, but those never give up. Get out on land or leave them far behind.`,
    `Each bullet that hits a shark has a ${Math.round(100 * balance.hunters.shotAttack)}% chance to make it attack. Otherwise it swims away.`,
    "Barracudas lose interest 30% of the time after a bite or once you get away.",
    `As an animal, a barracuda only goes after you if you are a fish it can eat, and then only ${Math.round(100 * balance.hunters.eatsYou)}% of the time.`,
    "Do not touch a stonefish. It costs 60 HP, even when it is buried.",
    `You heal 1 HP per second after ${balance.health.healDelay} seconds without damage.`,
    "Predators and the man o’ war can reach you while you float. You are only safe on land.",
  ],
  "Going deeper": [
    "Swim inside a cave or trench outline and go down through the rock.",
    "Look for glowing fish in the Abyss, down to 100 m.",
    "At 100 m you reach a plain of mud. Follow the blue lines on the radar to the deep trench, which goes down to 250 m.",
    "Below 50 m, watch out for bluntnose sixgill sharks.",
    "Come back up through any opening.",
    "At night, deep-water fish swim up. Those from the slope and trench reach the reef. By day they go back down.",
  ],
  "Islands and birds": [
    "Go up to the surface, then drive onto an island. Birds fly off when you get close.",
    "To dive again, leave the beach and go down, or look down and swim forward.",
  ],
  "Becoming an animal": [
    "Morph on and Morph off are two accounts. Each saves its own money, nets, guns, bullets, journal and goal.",
    matchMedia(TOUCH).matches
      ? "Turn Morph on in the options above, then press Become it in the field journal or catch an animal."
      : "Turn Morph on, then press Become it in the field journal, catch an animal or right-click it.",
    "You get its size, health, speed and ability. Your net and gun still work.",
    "Small animals fit under rocks and into cracks, where predators cannot find you. Pistol shrimps and gobies can swim into their nest.",
    "If the animal dies, you are the diver again.",
  ],
});

export function settingsPage({ days, day, cycle, range, morph, sound }) {
  const table = (groups) =>
    `<div class="keys">${Object.entries(groups)
      .map(
        ([title, rows]) =>
          `<table><caption>${title}</caption><tbody>${rows
            .map(([k, text]) => `<tr><th scope="row">${keys(k)}</th><td>${text}</td></tr>`)
            .join("")}</tbody></table>`,
      )
      .join("")}</div>`;
  return `<div class="row"><h2>Dive settings</h2><button class="round" id="close" aria-label="Close"><i data-lucide="x"></i></button></div>
    <h3>Travel</h3>
    <div class="tiles">${Object.entries(places)
      .map(([id, name]) => `<button id="${id}">${name}</button>`)
      .join("")}</div>
    <h3>Time of day</h3>
    <div class="tiles days">${days
      .map(
        (name, i) =>
          `<button data-day="${i}" aria-pressed="${i === day}"><i data-lucide="${["sunrise", "sun", "sunset", "moon"][i]}"></i>${name}</button>`,
      )
      .join("")}</div>
    <div class="tiles cycle">
      <button id="cycle" aria-pressed="${cycle}"><i data-lucide="sun-moon"></i>Day and night cycle · <b></b></button>
      <p>The sun and moon cross the sky on their own. A whole day takes ${balance.dayMinutes} minutes.</p>
    </div>
    <h3>Options</h3>
    <div class="tiles">
      <button id="option-morph" aria-pressed="${morph}">Morph · <b></b></button>
      <button id="option-sound" aria-pressed="${sound}">Sound · <b></b></button>
      <button id="option-story">Your story</button>
    </div>
    <h3>Controls</h3>
    ${table(matchMedia(TOUCH).matches ? touch : keyboard)}
    <h3>How to play</h3>
    <div class="guide">${Object.entries(guide(range))
      .map(
        ([title, tips], i) =>
          `<details ${i ? "" : "open"}><summary>${title}</summary>${Array.isArray(tips) ? `<ul>${tips.map((tip) => `<li>${tip}</li>`).join("")}</ul>` : tips}</details>`,
      )
      .join("")}</div>`;
}
