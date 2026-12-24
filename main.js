import { SIXGILL } from "./sharkDepth.js";
import { goalFish, pickGoal } from "./goals.js";
import { isBottomInvertebrate, isBivalve, moveBivalve } from "./bivalves.js";
import { makeShell } from "./shellModel.js";
import { isStar, creep, FIRST_STAR } from "./stars.js";
import { makeStar } from "./starModel.js";
import { hideInCrack, skirtRock } from "./boulders.js";
import { fieldFacts } from "./fieldFacts.js";
import { canBurrow, burrow, sandCover, leaveSand } from "./burrowing.js";
import { takeCover } from "./shelters.js";
import { stingray } from "./stingray.js";
import { hunt, digest, swallowTime } from "./hunting.js";
import {
  hazards,
  MORAY,
  OCTOPUS,
  STONEFISH,
  PUFFER,
  RAY,
  restOnSand,
  contactDamage,
  sandHeight,
} from "./hazards.js";
import {
  BITE,
  BARRACUDA,
  VIPERFISH,
  MAX_HP,
  isPredator,
  pursue,
  stopHunt,
  delayPredator,
} from "./predators.js";
import {
  LINE_METRES,
  RADAR_SCALE,
  inRange,
  hitDistance,
  NET_RADIUS,
} from "./line.js";
import {
  nearbyOpenings,
  nearestOpening,
  axisDistance,
  caveDistance,
  moveDiver,
  MOUTH,
  PASSAGE,
  SAND_Y,
  CEILING_Y,
} from "./caves.js";
import { crustacean } from "./crustaceans.js";
import {
  forage,
  crawl,
  population,
  placeAhead,
  swimInSchool,
} from "./encounters.js";
import { crab, reefLife, dangerDots, resetReef, scatter } from "./reefLife.js";
import { moveFish, flee, leftBehind, depthRange } from "./behaviors.js";
import * as T from "three";
import {
  createIcons,
  BookOpen,
  Target,
  VolumeX,
  Volume2,
  Settings,
  Waves,
  Sun,
  Moon,
  Sunrise,
  Sunset,
  Mouse,
  MousePointer2,
  X,
  ChevronRight,
} from "lucide";
import {
  scene,
  camera,
  renderer,
  boulders,
  fish,
  V,
  ocean,
  sand,
  common,
  water,
} from "./ocean.js";
import { currents } from "./currents.js";
import { gear } from "./gear.js";
import {
  CRAB,
  SHRIMP,
  shellfish,
  species,
  zones,
  depths,
  additionalSpawns,
  FIRST_NEW,
  habitatDepth,
} from "./catalog.js";
const icons = () =>
  createIcons({
    icons: {
      BookOpen,
      Target,
      VolumeX,
      Volume2,
      Settings,
      Waves,
      Sun,
      Moon,
      Sunrise,
      Sunset,
      Mouse,
      MousePointer2,
      X,
      ChevronRight,
    },
  });
const $ = (id) => document.getElementById(id),
  canvas = renderer.domElement,
  modal = document.querySelector("dialog"),
  ctx = $("scope").getContext("2d");
const clamp = T.MathUtils.clamp,
  sin = Math.sin,
  cos = Math.cos,
  PI = Math.PI;
const player = new V(0, -6.2, 0),
  keys = new Set();
const record = JSON.parse(localStorage.aquaLog || "{}");
let goal = Number(localStorage.aquaGoal);
if (!goalFish.includes(goal)) goal = null;
function showGoal() {
  const card = $("goal");
  card.hidden = goal === null;
  if (card.hidden) return;
  card.querySelector("img").src = "/" + goal + ".webp";
  card.querySelector("small").textContent =
    "Catch · " + zones[goal] + " · " + Math.round(habitatDepth(goal)) + " m";
  card.querySelector("strong").textContent = species[goal][0];
}
function setGoal(id) {
  goal = id;
  if (goal === null) localStorage.removeItem("aquaGoal");
  else localStorage.aquaGoal = String(goal);
  showGoal();
}
$("goals").onclick = () => {
  if (stage === "idle") setGoal(pickGoal(goal));
};
showGoal();
let tracked = -1;
let cycle = false,
  cycleTime = 0;
let t = 0,
  yaw = 0,
  pitch = 0,
  day = 1,
  boat = false,
  park = false,
  stage = "idle",
  age = 0,
  target = 0,
  held = false,
  ping = 0,
  swimSpeed = 0,
  boosting = false,
  sound = null,
  muted = true,
  toastTime = 0,
  spin = 0;
let sight = false,
  distance = 0;
const ray = new V(),
  net = new V(),
  origin = new V(),
  contact = new V();
const positions = [
  [-1.23, -6.58, -2.7, 0.69],
  [3.3, -5.3, -7, 1.12],
  [1.23, -5.92, -3.45, 1.02],
  [-2.6, -7.45, -4.6, 0.54],
  [-0.2, -7.45, -5.6, 1.15],
  [2.9, -7.7, -4.5, 1.3],
  [-1.35, -5.18, -5.3, 0.81],
  [0, -31, -6, 5.2],
  [1.65, -4.58, -6.8, 0.44],
  [0.34, -7.88, -4.35, 1],
  ...additionalSpawns(),
];
let school = population(positions);
const animals = school.map((f, i) => {
  if (isBottomInvertebrate(f.i)) {
    const model = isStar(f.i) ? makeStar(f.i) : makeShell(f.i);
    scene.add(model);
    return model;
  }
  if (f.i === RAY) {
    const ray = stingray();
    scene.add(ray);
    return ray;
  }
  if (!shellfish(f.i)) return f.i === CRAB ? crab(i) : fish(f.i);
  const a = crustacean(f.i, i);
  scene.add(a);
  return a;
});
const covers = animals.map((a, i) =>
  canBurrow(school[i].i)
    ? sandCover(scene, a, school[i].i, sand, common, water)
    : null,
);
const hazardIds = Object.keys(hazards).map(Number);
let hp = MAX_HP;
let fatalHit;
let nextHeal = Infinity;
let hunter = null;
function setHealth(value) {
  const wasFull = hp === MAX_HP;
  hp = clamp(value, 0, MAX_HP);
  if (hp === MAX_HP || !hp) nextHeal = Infinity;
  else if (wasFull) nextHeal = t + 1;
  $("hp").textContent = hp;
  $("health").setAttribute("aria-valuenow", hp);
  $("health").classList.toggle("low", hp <= 33);
  $("health-fill").style.transform = "scaleX(" + hp / MAX_HP + ")";
}
function attackerName(id) {
  if (id === SIXGILL) return SIXGILL;
  return id === "shark" ? "Shark" : species[id][0];
}
function takeDamage(id, damage = BITE[id]) {
  if (!hp) return; // Keep the first lethal hit if two animals strike together.
  const name = attackerName(id);
  setHealth(hp - damage);
  if (!hp) fatalHit = id;
  else toast(name + " · −" + damage + " HP", 1.1);
  $("hud").animate(
    [
      { boxShadow: "inset 0 0 100px #ff4936cc" },
      { boxShadow: "inset 0 0 0 transparent" },
    ],
    { duration: 480 },
  );
}
let travelDistance = 0,
  danger = false;

const days = ["Golden hour", "High sun", "Sunset", "Night"];
function changeDay(d) {
  day = d;
  $("day").innerHTML =
    '<i data-lucide="' +
    ["sunrise", "sun", "sunset", "moon"][d] +
    '"></i>' +
    days[d];
  icons();
}
$("day").onclick = () => changeDay((day + 1) % 4);
function toast(text, duration = 2) {
  $("toast").classList.remove("death");
  $("toast").textContent = text;
  toastTime = duration;
}
function showDeath(id, failedGoal) {
  const name = attackerName(id).toLowerCase();
  const animal = (/^[aeiou]/.test(name) ? "an " : "a ") + name;
  const cause = hazards[id] ? "touching " + animal : "a bite from " + animal;
  const title = document.createElement("strong");
  title.textContent = "You died";
  const recovery = document.createElement("small");
  recovery.textContent = "Back aboard with 100 HP · Press B to dive";
  const message = $("toast");
  message.classList.add("death");
  message.replaceChildren(title, "You ran out of health after " + cause + ".");
  if (failedGoal !== null) {
    const result = document.createElement("small");
    result.textContent = "Goal failed · " + species[failedGoal][0];
    const next = document.createElement("div");
    next.textContent = "New goal · Catch " + species[goal][0];
    message.append(result, next);
  }
  message.append(recovery);
  toastTime = 6;
}
function flash() {
  $("flash").animate(
    [{ background: "#adffff88" }, { background: "transparent" }],
    { duration: 550 },
  );
}
function audio() {
  if (!sound) {
    sound = new AudioContext();
    const buf = sound.createBuffer(1, sound.sampleRate * 3, sound.sampleRate),
      a = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < a.length; i++) {
      v = 0.965 * v + 0.035 * (Math.random() - 0.5);
      a[i] = v * 0.6;
    }
    const src = sound.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.connect(sound.destination);
    src.start();
  }
  muted = !muted;
  muted ? sound.suspend() : sound.resume();
  $("sound").innerHTML =
    '<i data-lucide="' + (muted ? "volume-x" : "volume-2") + '"></i>';
  icons();
}
$("sound").onclick = audio;
function tone(freq, d = 0.25) {
  if (muted) return;
  const o = sound.createOscillator(),
    g = sound.createGain(),
    now = sound.currentTime;
  o.frequency.value = freq;
  g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.0001, now + d);
  o.connect(g).connect(sound.destination);
  o.start();
  o.stop(now + d);
}
function state(next) {
  stage = next;
  age = 0;
  held = false;
  $("action").innerHTML =
    '<i data-lucide="mouse"></i>' +
    {
      idle: park ? "Swim forward" : boat && !sight ? "Net sight" : "Fire net",
      firing: "Net away",
      capture: "Retrieving",
      reload: "Reloading",
      examine: "Examine",
    }[stage];
  $("boost").hidden = boat || stage !== "idle";
  swimSpeed = 0;
  boosting = false;
  $("goals").disabled = stage !== "idle";
  $("action").disabled = stage !== "idle";
  $("boat").innerHTML =
    "<kbd>B</kbd> " + (park ? "Leave" : boat ? "Dive" : "Boat");
  icons();
  $("place").textContent = locationName();
}
function locationName() {
  if (!park && player.y <= -39) return "Abyss";
  if (
    !boat &&
    player.y > -19 &&
    caveDistance(player.x, player.z) <= PASSAGE + 1e-6
  ) {
    const kind = nearestOpening(player.x, player.z).half ? "Trench" : "Cave";
    if (player.y > SAND_Y) return kind + " · C to dive";
    if (player.y < CEILING_Y) return kind + " · E to rise";
    return kind === "Trench" ? "Reef trench" : "Reef cave";
  }
  return park
    ? "Sanctuary"
    : player.y < -19
      ? "Midnight Trench"
      : "Azure Atoll";
}
function reset(depth = 6.2) {
  toastTime = 0;
  $("tag").hidden = true;
  $("toast").style.opacity = 0;
  school = population(positions, park);
  travelDistance = 0;
  danger = false;
  hunter = null;
  if (boat) setHealth(MAX_HP);
  resetReef();
  $("warning").hidden = true;
  tracked = -1;
  player.set(0, -depth, 0);
  yaw = pitch = ping = 0;
  sight = false;
  state("idle");
  flash();
}
function switchBoat() {
  if (stage !== "idle") return;
  boat = park ? false : !boat;
  park = false;
  reset();
}
$("boat").onclick = switchBoat;
function scan() {
  if (stage === "examine" || modal.open) return;
  if (boat && !sight) {
    sight = true;
    state("idle");
    flash();
  }
  ping = 6;
  tone(890, 1.4);
  toast("Sonar active · Aim at a fish", 1.5);
}
$("scan").onclick = $("radar").onclick = scan;
function panel(journal) {
  if (stage === "examine") return;
  held = false;
  keys.clear();
  boosting = false;
  modal.classList.toggle("journal", journal);
  modal.innerHTML =
    '<div class="row"><h2>' +
    (journal ? "Field journal" : "Dive settings") +
    '</h2><button class="round" id="close" aria-label="Close"><i data-lucide="x"></i></button></div>' +
    (journal
      ? `<h3>${Object.keys(record).length} / ${species.length} discovered</h3>
         <div class="filters"><input id="searchFish" type="search" placeholder="Search common or scientific name" aria-label="Search journal"><select id="area" aria-label="Filter journal"><option value="">All habitats</option>${Object.keys(
           depths,
         )
           .map((z) => `<option>${z}</option>`)
           .join(
             "",
           )}<option>Discovered</option><option>Undiscovered</option></select></div>
         <div id="entries">` +
        species
          .map(
            ([name, , rarity], i) =>
              `<button class="item" data-id="${i}"><img alt="" src="/${i === CRAB ? "crab" : i}.webp"><div>${name}<small>${zones[i]}${hazards[i] ? " · " + hazards[i].damage + " damage" : ""}</small></div><span>${record[i] ? (record[i].saved ? "Saved" : "Released") : rarity}</span></button>`,
          )
          .join("") +
        `<p id="empty" hidden>No matching species</p></div><button class="pill primary" id="park">${park ? "Return to atoll" : "Enter sanctuary"}</button>`
      : `<h3>Travel</h3><div class="row"><button class="pill" id="reef">Azure Atoll</button><button class="pill" id="trench">Midnight Trench</button></div>
 <h3>Time of day</h3><div class="row">${days.map((d, i) => `<button data-day="${i}">${d}</button>`).join("")}</div>
 <p><label><input type="checkbox" id="cycle" ${cycle ? "checked" : ""}> Cycle daylight every two minutes</label></p>
 <h3>Controls</h3><p>Drag to look around. Swim with WASD. Hold Shift + W or the Fast swim button to surge forward. Slow down before approaching fish. Orange sonar dots mark catchable fish that hurt you up close. Small, harmless fish can shelter in giant rock cracks. Sardines stay out in the open. Wait for them to swim out before firing. Crabs, lobsters, octopuses and stingrays can hide under sand. Wait for them to surface. Buried stonefish still deal 60 damage and can be netted from a distance. Red sonar dots mark barracudas, viperfish and sharks. Sharks deal ${BITE.shark} damage per bite, barracudas ${BITE[BARRACUDA]}, and viperfish ${BITE[VIPERFISH]}. Net barracudas and viperfish even during a charge. Below 50 m, look out for bluntnose sixgill sharks. Neither shark can be caught. Sprint more than 11 m away to escape. You heal 1 HP per second. Board the boat to restore full health. Fast fish dart sideways when startled, so aim ahead from a distance. Use E to rise and C to descend. Use the wheel to change depth. Gold sonar circles mark caves and long outlines mark trenches. Dive to 100 m to find glowing fish in the Abyss. Swim inside either outline and hold C to dive through the rock shelf or E to return. Press B to board or dive, Q for sonar and J for your journal.</p><p>Drag to aim the center dot within ${LINE_METRES} m. Click anywhere in the water or press Space to fire straight ahead. The net travels through the water, so lead fast swimmers. A hit retrieves your catch automatically. On the boat, open Net sight first.</p>`);
  $("close").onclick = () => modal.close();
  const travel = (d, s = false) => {
    modal.close();
    park = s;
    boat = false;
    reset(d);
    if (s && !Object.keys(record).length)
      toast("Catch a fish at the atoll to populate your sanctuary.", 4);
  };
  if (journal) {
    function filter() {
      const q = $("searchFish").value.trim().toLowerCase();
      const area = $("area").value;
      let count = 0;
      for (const el of modal.querySelectorAll("[data-id]")) {
        const id = Number(el.dataset.id);
        const matches =
          !area ||
          area === zones[id] ||
          (area === "Discovered" && record[id]) ||
          (area === "Undiscovered" && !record[id]);
        el.hidden =
          !matches ||
          !species[id].slice(0, 2).join(" ").toLowerCase().includes(q);
        if (!el.hidden) count++;
      }
      $("empty").hidden = !!count;
      $("entries").scrollTop = 0;
    }
    $("searchFish").oninput = $("area").onchange = filter;
    $("park").onclick = () => travel(6.2, !park);
    modal.querySelectorAll("[data-id]").forEach(
      (el) =>
        (el.onclick = () => {
          let i = +el.dataset.id;
          if (record[i]) {
            modal.close();
            target = i;
            examine(true);
          } else {
            travel(habitatDepth(i));
            const f = school[i];
            if (isPredator(i) || hazards[i]) f.unlock = 0;
            if (i >= FIRST_NEW && !shellfish(i) && !isBottomInvertebrate(i)) {
              const onSand = canBurrow(i);
              f.position.set(
                onSand
                  ? i === RAY
                    ? 0.85
                    : 1.45
                  : hazards[i] || i === MORAY
                    ? 2.7
                    : 0.42,
                i === OCTOPUS
                  ? -7.74
                  : i === STONEFISH
                    ? sandHeight
                    : i === RAY
                      ? -7.2
                      : player.y + 0.12,
                onSand ? -3.95 : hazards[i] || i === MORAY ? -2.9 : -4.7,
              );
              f.home.copy(f.position);
              f.heading = 0;
              f.goal.copy(f.position).add(new V(-2, 0, 0));
              f.decision = 3;
            }
            const { x, y, z } = f.position;
            yaw = Math.atan2(x, -z);
            pitch = Math.atan2(y - player.y, Math.hypot(x, z));
            scan();
            tracked = i;
            toast(species[i][0] + " · " + species[i][2]);
          }
        }),
    );
  } else {
    $("reef").onclick = () => travel(6.2);
    $("trench").onclick = () => travel(31);
    $("cycle").onchange = (e) => {
      cycle = e.target.checked;
      cycleTime = 0;
    };
    modal.querySelectorAll("[data-day]").forEach(
      (el) =>
        (el.onclick = () => {
          changeDay(+el.dataset.day);
          modal.close();
        }),
    );
  }
  icons();
  modal.showModal();
}
$("book").onclick = () => panel(true);
$("settings").onclick = () => panel(false);
function examine(review = false) {
  const kind = school[target].i;
  const completed = !review && kind === goal;
  if (completed) setGoal(null);
  spin = 0;
  state("examine");
  toastTime = 0;
  flash();
  tone(660, 0.8);
  const [name, latin, rarity, habitat, length, weight] = species[kind],
    factor = review ? record[kind].factor : 0.84 + Math.random() * 0.27;
  const grams = Math.round(weight * factor ** 3),
    cm = length * factor;
  $("hud").hidden = true;
  const page = $("examine");
  page.hidden = false;
  const [diet, predators, size] = fieldFacts[latin];
  page.innerHTML = `<section class="catch-notes" aria-label="Catch details" tabindex="0">
    <h3>✦ &nbsp; ${rarity} &nbsp; / &nbsp; ${completed ? "Goal complete!" : review ? "Field journal" : "Your catch"}</h3>
    <h1>${name}</h1><em>${latin}</em>
    <div class="row"><div><h3>${isStar(kind) ? "Span" : "Length"}</h3>${cm.toFixed(1)} cm</div><div><h3>Weight</h3>${grams > 999 ? (grams / 1000).toFixed(2) + " kg" : grams + " g"}</div></div>
    <table class="facts">
      <caption>In the wild</caption>
      <tbody>
        <tr><th scope="row">Eats</th><td>${diet}</td></tr>
        <tr><th scope="row">Predators</th><td>${predators}</td></tr>
        <tr><th scope="row">Adult size</th><td>${size}</td></tr>
      </tbody>
    </table>
    <h3>Habitat</h3><p>${habitat}</p>
  </section>
  <footer>${review ? '<button id="release">Back to journal</button>' : '<button id="release">Release</button><button class="primary" id="save">Save to sanctuary</button>'}</footer>`;
  function leave(saved) {
    if (!review) {
      if (isPredator(kind)) delayPredator(school[target], travelDistance);
      if (hazards[kind])
        school[target].unlock = travelDistance + (kind === PUFFER ? 90 : 30);
      record[kind] = { factor, saved: saved || !!record[kind]?.saved };
      localStorage.aquaLog = JSON.stringify(record);
    }
    page.hidden = true;
    $("hud").hidden = false;
    state("idle");
    flash();
    if (review) panel(true);
    else
      toast(
        completed
          ? "Goal complete! · " + name
          : saved
            ? "Saved to sanctuary"
            : "Released · Recorded in your journal",
      );
  }
  $("release").onclick = () => leave(false);
  if (!review) $("save").onclick = () => leave(true);
}
function nearest(x = 0, y = 0) {
  let best = Infinity,
    chosen = -1;
  animals.forEach((a, i) => {
    if (
      !a.visible ||
      school[i].meal ||
      school[i].arrival < 0.35 ||
      !inRange(player, a.position)
    )
      return;
    const p = a.position.clone().project(camera);
    const d = Math.hypot((p.x - x) * camera.aspect, p.y - y);
    if (i === tracked && p.z < 1 && d < 0.065) {
      chosen = i;
      best = 0;
      return;
    }
    if (p.z < 1 && d < best) {
      best = d;
      chosen = i;
    }
  });
  return [chosen, best];
}
function press() {
  if (stage !== "idle" || modal.open) return;
  if (park) {
    held = true;
    return;
  }
  if (boat && !sight) {
    scan();
    return;
  }
  // Keep the sight and collision ray on the exact view used to aim.
  camera.getWorldDirection(ray);
  distance = 0;
  net.copy(player);
  toastTime = 0;
  state("firing");
  tone(132, 0.18);
}
let pointer = null;
canvas.onpointerdown = (e) => {
  pointer = { x: e.clientX, y: e.clientY, moved: false, stage };
  if (park && stage === "idle") held = true;
};
window.onpointermove = (e) => {
  if (!pointer) return;
  let dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  if (!pointer.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
  pointer = { x: e.clientX, y: e.clientY, moved: true };
  if (stage === "examine") spin = clamp(spin + dx * 0.006, -0.96, 0.96);
  else if (stage === "idle" && (!boat || sight)) {
    yaw -= dx * 0.003;
    pitch = clamp(pitch + dy * 0.002, -0.67, 0.67);
  }
};
window.onpointerup = () => {
  if (
    pointer &&
    pointer.stage === stage &&
    !pointer.moved &&
    !park &&
    stage === "idle"
  ) {
    press();
  }
  pointer = null;
  held = false;
};
$("action").onpointerdown = () => press();
$("boost").onpointerdown = (e) => {
  if (danger && stage !== "idle") state("idle");
  boosting = true;
  e.currentTarget.setPointerCapture(e.pointerId);
};
$("boost").onlostpointercapture = () => (boosting = false);
window.onpointercancel = () => {
  boosting = held = false;
  pointer = null;
};
window.onblur = () => {
  keys.clear();
  boosting = false;
  pointer = null;
  held = false;
};
window.onkeydown = (e) => {
  if (modal.open || e.repeat) return;
  keys.add(e.code);
  if (danger && stage !== "idle" && e.code.startsWith("Shift")) {
    state("idle");
    boosting = true;
  }
  if (e.code === "Space") {
    e.preventDefault();
    press();
  }
  if (e.code === "KeyQ") scan();
  if (e.code === "KeyB") switchBoat();
  if (e.code === "KeyJ") panel(true);
  if (e.code === "Escape" && stage !== "examine") panel(false);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code.startsWith("Shift")) boosting = false;
  if (e.code === "Space") held = false;
};
window.onwheel = (e) => {
  if (!modal.open && stage === "idle" && !boat)
    moveDiver(player, 0, -e.deltaY * 0.013, 0);
};
function resize() {
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
window.onresize = resize;
resize();
state("idle");
const headings = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
for (let i = -36; i <= 36; i++)
  $("tape").insertAdjacentHTML(
    "beforeend",
    `<span style="left:${i * 16}px">${i % 6 ? "" : headings[(i / 6 + 8) % 8]}</span>`,
  );
function radar() {
  $("tape").style.transform =
    "translateX(" +
    (-((((yaw * 180) / PI + 5400 + 180) % 360) - 180) * 16) / 7.5 +
    "px)";
  ctx.resetTransform();
  ctx.clearRect(0, 0, 300, 300);
  ctx.translate(150, 150);
  function circle(x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * PI);
    fill ? ctx.fill() : ctx.stroke();
  }
  ctx.strokeStyle = "#b2fff953";
  ctx.lineWidth = 1.6;
  for (let r of [48, 96, 143]) circle(0, 0, r);
  ctx.beginPath();
  ctx.moveTo(-150, 0);
  ctx.lineTo(150, 0);
  ctx.moveTo(0, -150);
  ctx.lineTo(0, 150);
  ctx.stroke();
  ctx.save();
  ctx.rotate(t * 0.86);
  let g = ctx.createConicGradient(0, 0, 0);
  g.addColorStop(0.8, "#53ffcf00");
  g.addColorStop(1, "#53ffcf66");
  ctx.fillStyle = g;
  circle(0, 0, 146, true);
  ctx.restore();
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(10, 10);
  ctx.lineTo(0, 6);
  ctx.lineTo(-10, 10);
  ctx.fill();
  for (const a of animals) {
    if (!a.visible && !boat) continue;
    if (a.userData.follower) continue;
    const p = a.position
      .clone()
      .sub(player)
      .applyAxisAngle(new V(0, 1, 0), yaw);
    if (p.length() > LINE_METRES) continue;
    ctx.fillStyle = a.userData.predator
      ? "#ff705f"
      : a.userData.hazard
        ? "#ffb553"
        : "#7dffde";
    ctx.shadowColor = ctx.fillStyle;
    ctx.shadowBlur = 11;
    circle(
      p.x * RADAR_SCALE,
      p.z * RADAR_SCALE,
      a.userData.predator ? 9 : ping ? 7 : 5,
      true,
    );
    ctx.shadowBlur = 0;
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, 2 * PI);
  ctx.clip();
  ctx.rotate(-yaw);
  ctx.strokeStyle = "#ffda77";
  ctx.lineWidth = 4;
  for (const c of nearbyOpenings(player.x, player.z)) {
    if (axisDistance(c, player.x, player.z) > LINE_METRES) continue;
    const x = (c.x - player.x) * RADAR_SCALE,
      z = (c.z - player.z) * RADAR_SCALE;
    const half = c.half * RADAR_SCALE,
      r = MOUTH * RADAR_SCALE;
    ctx.beginPath();
    ctx.roundRect(x - half - r, z - r, 2 * (half + r), 2 * r, r);
    ctx.stroke();
  }
  ctx.restore();
  dangerDots(ctx, player, yaw);
  if (ping) circle(0, 0, 150 * (1 - (ping % 1)));
}
function swim(dt) {
  const k = (key) => +keys.has("Key" + key);
  if (!boat) {
    const forward = boosting || k("W") || (park && held);
    const sprint =
      forward && (boosting || keys.has("ShiftLeft") || keys.has("ShiftRight"));
    const step = new V(k("D") - k("A"), 0, k("S") - Number(forward)).applyEuler(
      camera.rotation,
    );
    step.y += k("E") - k("C");
    swimSpeed = T.MathUtils.damp(
      swimSpeed,
      step.lengthSq() ? (sprint ? 10 : 2.6) : 0,
      8,
      dt,
    );
    step.normalize().multiplyScalar(swimSpeed * dt);
    const { x, z } = player;
    moveDiver(player, step.x, step.y, step.z);
    if (forward) travelDistance += Math.hypot(player.x - x, player.z - z);
    $("boost").classList.toggle("active", !!sprint);
    $("pace").textContent =
      swimSpeed > 0.2 ? swimSpeed.toFixed(1) + " m/s" : "Fast swim";
  }
  $("place").textContent = locationName();
}
const swimView = new T.Frustum();
const viewProjection = new T.Matrix4();
function wildlife(inspect, surface, dt) {
  swimView.setFromProjectionMatrix(
    viewProjection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
  let attacker = null;
  animals.forEach((a, i) => {
    const f = school[i];
    covers[i]?.(f, false);
    if (a.userData.inShade) {
      a.userData.mat.color.setScalar(1);
      a.userData.inShade = false;
    }
    if (f.meal && !inspect) {
      if (f.dig) leaveSand(f);
      if (digest(f, dt)) {
        placeAhead(f, player, yaw);
        f.panic = 0;
      } else {
        const { elapsed, mouth, by } = f.meal;
        a.visible = !surface && elapsed < swallowTime;
        if (a.visible) {
          if (elapsed === dt && toastTime <= 0 && player.distanceTo(mouth) < 16)
            toast(by + " ate " + species[f.i][0], 1.9);
          const u = T.MathUtils.smoothstep(elapsed, 0, swallowTime);
          a.position.lerpVectors(f.position, mouth, u);
          a.scale.setScalar(f.size * (1 - u));
          if (a.userData.shadow) a.userData.shadow.visible = false;
        }
        return;
      }
    }
    a.userData.follower = f.leader !== undefined;
    a.userData.predator = isPredator(f.i) && !park;
    a.userData.hazard = hazards[f.i] && !park;
    const ready = !f.unlock || travelDistance >= f.unlock;
    if (ready && f.unlock) {
      if (f.i === STONEFISH) {
        restOnSand(f, player, yaw, true);
      } else if (!a.userData.follower) placeAhead(f, player, yaw);
      f.touching = false;
      f.unlock = 0;
    }
    a.visible = inspect
      ? target === i
      : !surface &&
        ready &&
        (park ||
          player.y > SAND_Y ||
          f.home.y < CEILING_Y ||
          (i === target && stage === "capture")) &&
        (park
          ? !!record[f.i]
          : Math.abs(f.position.y - player.y) <
            // Keep long depth trips moving beyond the usual 6 m cutoff.
            (f.i >= FIRST_NEW
              ? Math.max(6, depthRange(f) + 4)
              : f.i === 7
                ? 13
                : 11));
    const caught = i === target && stage === "capture";
    if (hunter === f && (!a.visible || boat || park || inspect || caught)) {
      if (caught) stopHunt(f);
      else delayPredator(f, travelDistance);
      hunter = null;
    }
    if (!a.visible) {
      f.touching = false;
      return;
    }
    a.scale.setScalar(park && f.i === 7 ? 2.3 : f.size);
    if (isBottomInvertebrate(f.i)) {
      if (!inspect && !caught) {
        if (isBivalve(f.i)) moveBivalve(f, dt, player);
        else creep(f, dt);
      }
      a.position.copy(f.position);
      a.rotation.set(0, 0, 0);
      if (isBivalve(f.i)) {
        a.rotation.y = i * 2.4;
        a.userData.lid.rotation.x = inspect || caught ? 0 : f.clap || 0;
      } else a.userData.speed.value = f.i === FIRST_STAR ? 0 : f.cruise * 37;
      if (inspect) {
        const narrow = innerWidth <= 650;
        a.position.set(
          narrow ? 0 : 0.195 * camera.aspect,
          narrow ? 0.278 : 0,
          -1,
        );
        a.scale.setScalar(
          Math.min(
            narrow ? 0.86 * camera.aspect : 0.57 * camera.aspect,
            narrow ? 0.48 : 1.05,
          ),
        );
        a.rotation.set(1.23, spin + 0.1 * sin(t * 0.65), 0);
      }
      return;
    }
    const chased = school[MORAY].prey === f || school[OCTOPUS].prey === f;
    const seekingCover =
      !inspect &&
      !caught &&
      !f.dig &&
      (f.i === CRAB || shellfish(f.i)) &&
      takeCover(f, dt, player, chased, school);
    const digging =
      !inspect && !caught && !seekingCover && burrow(f, dt, player, chased);
    if (f.i === CRAB) {
      a.userData.shadow.visible = !inspect && !caught;
      if (!inspect && !caught && !seekingCover && !digging)
        crawl(f, dt, player, yaw, t, i);
    }
    if (!inspect) {
      const inCrack = !caught && !digging && hideInCrack(f, player, school, dt);
      if (!caught && !digging && !inCrack) {
        if (f.i === MORAY || f.i === OCTOPUS) {
          const canHunt = !park && !boat && tracked !== i && f.arrival >= 0.9;
          if (!canHunt || !hunt(f, school, dt)) {
            moveFish(f, dt, player, yaw, swimSpeed, true, swimView);
            if (!park)
              f.position.y =
                f.i === OCTOPUS ? -7.74 : Math.max(-7.8, f.position.y);
          }
        } else if (f.i === STONEFISH) restOnSand(f, player, yaw);
        else if (hazards[f.i]) {
          moveFish(f, dt, player, yaw, swimSpeed, true, swimView);
        } else if (shellfish(f.i)) {
          if (!seekingCover) forage(f, dt, player, yaw, t, i, park);
        } else if (f.i !== CRAB) {
          let attack = null;
          if (
            a.userData.predator &&
            !boat &&
            (!hunter || hunter === f) &&
            f.arrival >= 0.35
          ) {
            if (stage === "firing") {
              f.beforeCharge ??= new V();
              f.beforeCharge.copy(f.position);
            }
            const chasing = hunter === f;
            attack = pursue(f, player, dt);
            if (!attack && (chasing || leftBehind(f, player, yaw, swimSpeed))) {
              delayPredator(f, travelDistance);
              hunter = null;
              a.visible = false;
              return;
            }
            hunter = attack ? f : null;
          }
          if (attack) {
            if (attack === "hit") attacker = f;
          } else {
            if (!park) scatter(f, flee);
            if (a.userData.follower)
              swimInSchool(f, school[f.leader], t, dt, player, swimSpeed, park);
            else moveFish(f, dt, player, yaw, swimSpeed, park, swimView);
          }
        }
      }
      if (inCrack && f.crack) {
        const depth = f.position.distanceTo(f.crack.inside);
        if (depth < 1.6) {
          a.userData.mat.color.setScalar(
            0.14 + 0.86 * T.MathUtils.smoothstep(depth, 0, 1.6),
          );
          a.userData.inShade = true;
        }
      }
      if (!caught && !seekingCover) skirtRock(f);
      pose(a, f);
      if (
        !caught &&
        (f.i === CRAB || shellfish(f.i)) &&
        caveDistance(a.position.x, a.position.z) < MOUTH + 0.25
      )
        a.visible = false;
    }
    if (shellfish(f.i)) {
      const { shadow, stride, flex, speed } = a.userData;
      const shrimp = f.i === SHRIMP;
      shadow.visible = !inspect && !caught && player.y > -8;
      if (!shrimp && !inspect && !caught)
        a.position.y = -8.045 + 0.166 * f.size;
      shadow.position.y = (-8.04 - a.position.y) / f.size;
      shadow.material.uniforms.strength.value =
        (shrimp ? 0.13 : 0.62) * f.arrival;
      stride.value = inspect
        ? 0.32
        : shrimp
          ? 0.44
          : clamp(f.speed * 4, 0.05, 1);
      flex.value = inspect ? 0 : f.flex || 0;
      if (!inspect) speed.value = shrimp ? 6 + f.speed * 6 : 1 + f.speed * 25;
    }
    if (f.i === CRAB || shellfish(f.i)) {
      a.userData.mat.opacity = inspect ? 1 : f.arrival;
      if (shellfish(f.i) && !inspect && !park && !caught)
        a.userData.mat.opacity *=
          1 - T.MathUtils.smoothstep(Math.abs(f.home.y - player.y), 4, 6);
    } else if (!inspect && !caught && f.arrival < 0.35) {
      // Repositioned fish become visible and catchable on the same frame.
      a.visible = false;
    }
    if (inspect) {
      let narrow = innerWidth <= 650,
        aspect = camera.aspect;
      a.position.set(narrow ? 0 : 0.195 * aspect, narrow ? 0.278 : 0, -1);
      a.scale.setScalar(
        Math.min(
          narrow ? 0.88 * aspect : 0.57 * aspect,
          1.47,
          f.i === RAY
            ? narrow
              ? 0.47
              : 0.95
            : shellfish(f.i)
              ? 1.04
              : (narrow ? 0.41 : 0.89) /
                a.children[0].geometry.parameters.height,
        ),
      );
      if (f.i === CRAB) a.scale.multiplyScalar(1.43);
      if (shellfish(f.i)) {
        a.scale.multiplyScalar(0.76);
        a.position.x += 0.116 * a.scale.x;
      }
      a.rotation.set(
        shellfish(f.i) ? 0.51 : 0,
        spin + 0.14 * sin(t * 0.65),
        0.032 * sin(t),
      );
      if (f.i === RAY) {
        a.position.x -= 0.225 * a.scale.x;
        a.rotation.set(1.04, spin * 0.52, 0.04, "XYZ");
      }
      a.userData.speed.value = 2.2;
    }
    if (f.i === RAY) {
      if (!inspect) {
        a.rotation.x = (f.yawRate ?? 0) * 0.49;
        a.userData.speed.value = 1.1 + 5 * f.speed;
      }
      a.userData.animate(dt, inspect ? 0 : f.heading);
    }
    if (digging) covers[i](f, true);
  });
  return attacker;
}
function pose(a, f) {
  a.position.copy(f.position);
  if (f.i === CRAB) {
    a.rotation.set(
      0,
      Math.atan2(player.x - f.position.x, player.z - f.position.z),
      0,
    );
    a.userData.speed.value = 2 + f.speed * 18;
    return;
  }
  a.rotation.set(0, f.heading, -f.incline, "YXZ");
  if (f.i === STONEFISH) {
    a.userData.speed.value = 0;
    return;
  }
  a.userData.speed.value = (f.i === 7 ? 1.65 : 2.2) + Math.min(11, 5 * f.speed);
}
function shoot(dt) {
  if (stage === "firing") {
    const previous = distance;
    const limit = boulders.netLimit(player, ray, LINE_METRES);
    distance = Math.min(limit, distance + dt * 15);
    net.copy(player).addScaledVector(ray, distance);
    let first = Infinity;
    for (const [i, a] of animals.entries()) {
      if (
        !a.visible ||
        school[i].meal ||
        school[i].sheltered ||
        (school[i].buried && school[i].i !== STONEFISH) ||
        a.userData.mat.opacity < 0.35
      )
        continue;
      // Only journal animals are net targets. Sharks patrol separately.
      const fish = school[i];
      const hit = hitDistance(
        player,
        ray,
        previous,
        distance,
        fish,
        hunter === fish ? fish.beforeCharge : undefined,
      );
      if (hit < first) {
        first = hit;
        target = i;
      }
    }
    if (first < Infinity) {
      if (hunter === school[target]) {
        stopHunt(hunter);
        hunter = null;
      }
      origin.copy(animals[target].position);
      if (school[target].dig) leaveSand(school[target]);
      contact.copy(player).addScaledVector(ray, first);
      state("capture");
      tone(520, 0.32);
    } else if (distance >= limit) {
      state("reload");
      toast(
        limit < LINE_METRES ? "Net hit rock" : "Miss · Lead moving fish",
        1.25,
      );
    }
  }
}
function retrieveNet() {
  if (stage === "reload") {
    net
      .copy(player)
      .addScaledVector(ray, LINE_METRES * (1 - clamp(age / 0.46, 0, 1)));
    if (age >= 0.46) state("idle");
  }
  if (stage === "capture") {
    const a = animals[target],
      size = school[target].size;
    const u = clamp(age / (0.85 + distance * 0.035), 0, 1);
    const destination = new V(
      0,
      -0.06,
      -Math.max(1.6, size * 1.34),
    ).applyMatrix4(camera.matrixWorld);
    net.lerpVectors(origin, destination, T.MathUtils.smoothstep(u, 0, 1));
    a.position.copy(net);
    net.lerp(contact, 1 - T.MathUtils.smoothstep(age, 0, 0.14));
    a.rotation.z += 0.09 * sin(age * 17);
    if (u >= 1) examine();
  }
}
function labelFish() {
  const [id] = nearest();
  const selected = tracked >= 0 ? tracked : id;
  const label = $("tag");
  label.hidden = !ping || stage !== "idle" || (boat && !sight) || selected < 0;
  if (label.hidden) return;
  const point = school[selected].dig
    ? school[selected].position
    : animals[selected].position;
  const p = point.clone().project(camera);
  label.hidden = p.z >= 1 || Math.abs(p.x) > 0.8 || Math.abs(p.y) > 0.76;
  label.style.left = (p.x + 1) * 50 + "%";
  label.style.top = (1 - p.y) * 50 + "%";
  label.textContent =
    species[school[selected].i][0] +
    " · " +
    point.distanceTo(player).toFixed(1) +
    " m" +
    (school[selected].buried ? " · Buried" : "") +
    (hazards[school[selected].i] && !park
      ? " · " + hazards[school[selected].i].damage + " damage"
      : school[selected].sheltered
        ? " · Hiding"
        : school[selected].panic
          ? " · Spooked"
          : "");
}
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.08, (now - last) / 1000);
  last = now;
  if (modal.open) return;
  if (cycle && (cycleTime += dt) > 120) {
    cycleTime = 0;
    changeDay((day + 1) % 4);
  }
  t += dt;
  // Keep the same one-second cadence even when another bite lands.
  if (t >= nextHeal) {
    nextHeal += 1;
    setHealth(hp + 1);
  }
  age += dt;
  ping = Math.max(0, ping - dt);
  toastTime -= dt;
  $("toast").style.opacity = toastTime > 0 ? 1 : 0;
  const inspect = stage === "examine";
  const surface = boat && !sight && !inspect;
  currents(t, inspect || surface || -player.y > 11, -1, -LINE_METRES);
  if (!ping) tracked = -1;
  if (stage === "idle") swim(dt);
  camera.position.copy(inspect ? new V() : player);
  if (stage !== "firing" && stage !== "reload")
    camera.rotation.set(
      inspect ? 0 : pitch + 0.006 * sin(t * 0.7),
      inspect ? 0 : -yaw,
      0,
      "YXZ",
    );
  camera.updateMatrixWorld();
  // Protect the tracked specimen and anything currently on the line.
  school.forEach((f, i) => {
    f.available =
      animals[i].visible &&
      !boat &&
      !inspect &&
      !park &&
      tracked !== i &&
      stage !== "firing" &&
      !(i === target && stage === "capture");
  });
  const threat = reefLife(
    t,
    dt,
    player,
    yaw,
    boat || inspect,
    park,
    travelDistance,
    school,
  );
  const attacker = wildlife(inspect, surface, dt);
  // A net intercept on the bite frame stops the attack.
  shoot(dt);
  if (attacker && attacker === hunter) takeDamage(attacker.i);
  if (threat.hit)
    takeDamage(threat.name === SIXGILL ? SIXGILL : "shark", BITE.shark);
  if (!boat && !park && !inspect) {
    for (const id of hazardIds) {
      if (!animals[id].visible || (stage === "capture" && target === id))
        continue;
      const damage = contactDamage(school[id], player);
      if (damage) takeDamage(id, damage);
    }
  }
  if (!hp) {
    const failedGoal = goal;
    if (failedGoal !== null) setGoal(pickGoal(failedGoal));
    boat = true;
    reset();
    showDeath(fatalHit, failedGoal);
    return;
  }
  const warning = $("warning");
  const fishDistance = hunter ? hunter.position.distanceTo(player) : Infinity;
  const closest = Math.min(fishDistance, threat.closest);
  warning.hidden = !Number.isFinite(closest);
  if (!warning.hidden) {
    if (!danger) tone(164, 0.68);
    const fishFirst = fishDistance < threat.closest;
    const name = fishFirst ? species[hunter.i][0] : threat.name;
    const action =
      stage !== "idle"
        ? "Shift to escape"
        : (fishFirst ? hunter.retreat : threat.retreat)
          ? fishFirst
            ? hunter.i === BARRACUDA
              ? "Circling · Fire net"
              : "Backing off · Fire net"
            : "Backing off · Swim away"
          : fishFirst
            ? "Charging · Fire net or flee"
            : "Charging · Swim away";
    const damage = fishFirst ? BITE[hunter.i] : BITE.shark;
    warning.textContent =
      name +
      " · " +
      closest.toFixed(1) +
      " m · " +
      damage +
      " HP per bite · " +
      action;
  }
  danger = !warning.hidden;
  $("boost").hidden = boat || inspect || (stage !== "idle" && !danger);
  retrieveNet();
  if (!inspect && stage === "examine") return;
  ocean(
    t,
    -player.y,
    day,
    yaw,
    pitch,
    surface,
    inspect,
    Math.min(1, ping),
    stage !== "idle",
  );
  gear(
    t,
    !inspect && !park,
    stage,
    age,
    net,
    ray,
    NET_RADIUS,
    school[target].size,
  );
  if (!inspect) {
    $("depth").textContent = surface ? "0.0" : (-player.y).toFixed(1);
    $("aim").classList.toggle("lock", nearest()[1] < 0.19);
    labelFish();
    radar();
  }
  for (const a of animals)
    a.userData.phase.value += dt * a.userData.speed.value;
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
