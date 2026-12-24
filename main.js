import {
  LINE_METRES,
  RADAR_SCALE,
  inRange,
  hitDistance,
  NET_RADIUS,
} from "./line.js";
import { crustacean } from "./crustaceans.js";
import {
  forage,
  crawl,
  population,
  placeAhead,
  swimInSchool,
} from "./encounters.js";
import { crab, reefLife, dangerDots, resetReef, scatter } from "./reefLife.js";
import { moveFish, flee } from "./behaviors.js";
import * as T from "three";
import {
  createIcons,
  BookOpen,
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
import { scene, camera, renderer, fish, V, ocean } from "./ocean.js";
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
} from "./catalog.js";
const icons = () =>
  createIcons({
    icons: {
      BookOpen,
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
  if (!shellfish(f.i)) return f.i === CRAB ? crab(i) : fish(f.i);
  const a = crustacean(f.i, i);
  scene.add(a);
  return a;
});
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
  $("toast").textContent = text;
  toastTime = duration;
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
  $("action").disabled = stage !== "idle";
  $("boat").innerHTML =
    "<kbd>B</kbd> " + (park ? "Leave" : boat ? "Dive" : "Boat");
  $("place").textContent = park
    ? "Sanctuary"
    : player.y < -19
      ? "Midnight Trench"
      : "Azure Atoll";
  icons();
}
function reset(depth = 6.2) {
  toastTime = 0;
  $("tag").hidden = true;
  $("toast").style.opacity = 0;
  school = population(positions, park);
  travelDistance = 0;
  danger = false;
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
              `<button class="item" data-id="${i}"><img alt="" src="/${i === CRAB ? "crab" : i}.webp"><div>${name}<small>${zones[i]}</small></div><span>${record[i] ? (record[i].saved ? "Saved" : "Released") : rarity}</span></button>`,
          )
          .join("") +
        `<p id="empty" hidden>No matching species</p></div><button class="pill primary" id="park">${park ? "Return to atoll" : "Enter sanctuary"}</button>`
      : `<h3>Travel</h3><div class="row"><button class="pill" id="reef">Azure Atoll</button><button class="pill" id="trench">Midnight Trench</button></div>
 <h3>Time of day</h3><div class="row">${days.map((d, i) => `<button data-day="${i}">${d}</button>`).join("")}</div>
 <p><label><input type="checkbox" id="cycle" ${cycle ? "checked" : ""}> Cycle daylight every two minutes</label></p>
 <h3>Controls</h3><p>Drag to look around. Swim with WASD. Hold Shift + W or the Fast swim button to surge forward. Slow down before approaching fish. Red sonar dots mark sharks. Swim out of range or risk being sent back to the boat. Use E to rise and C to descend. Use the wheel to change depth. Press B to board or dive, Q for sonar and J for your journal.</p><p>Drag to aim the center dot within ${LINE_METRES} m. Click anywhere in the water or press Space to fire straight ahead. The net travels through the water, so lead fast swimmers. A hit retrieves your catch automatically. On the boat, open Net sight first.</p>`);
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
            travel(depths[zones[i]]);
            const f = school[i];
            if (i >= FIRST_NEW && !shellfish(i)) {
              f.position.set(0.42, player.y + 0.12, -4.7);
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
  page.innerHTML = `<h3>✦ &nbsp; ${rarity} &nbsp; / &nbsp; ${review ? "Field journal" : "Precious catch"}</h3><h1>${name}</h1><em>${latin}</em>
 <div class="row"><div><h3>Length</h3>${cm.toFixed(1)} cm</div><div><h3>Weight</h3>${grams > 999 ? (grams / 1000).toFixed(2) + " kg" : grams + " g"}</div></div><h3>Habitat</h3><p>${habitat}</p>
 <footer>${review ? '<button id="release">Back to journal</button>' : '<button id="release">Release</button><button class="primary" id="save">Save to sanctuary</button>'}</footer>`;
  function leave(saved) {
    if (!review) {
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
        saved ? "Saved to sanctuary" : "Released · Recorded in your journal",
      );
  }
  $("release").onclick = () => leave(false);
  if (!review) $("save").onclick = () => leave(true);
}
function nearest(x = 0, y = 0) {
  let best = Infinity,
    chosen = -1;
  animals.forEach((a, i) => {
    if (!a.visible || school[i].arrival < 0.35 || !inRange(player, a.position))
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
    player.y = clamp(player.y - e.deltaY * 0.013, -38, -1);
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
    ctx.fillStyle = "#7dffde";
    ctx.shadowColor = "#50ffd9";
    ctx.shadowBlur = 11;
    circle(p.x * RADAR_SCALE, p.z * RADAR_SCALE, ping ? 7 : 5, true);
    ctx.shadowBlur = 0;
  }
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
    player.addScaledVector(step.normalize(), swimSpeed * dt);
    if (forward) travelDistance += Math.hypot(step.x, step.z) * swimSpeed * dt;
    player.y = clamp(player.y, -38, -1);
    $("boost").classList.toggle("active", !!sprint);
    $("pace").textContent =
      swimSpeed > 0.2 ? swimSpeed.toFixed(1) + " m/s" : "Fast swim";
  }
  $("place").textContent = park
    ? "Sanctuary"
    : player.y < -19
      ? "Midnight Trench"
      : "Azure Atoll";
}
function wildlife(inspect, surface, dt) {
  animals.forEach((a, i) => {
    const f = school[i];
    a.userData.follower = f.leader !== undefined;
    const ready = !f.unlock || travelDistance >= f.unlock;
    if (ready && f.unlock) {
      if (!a.userData.follower) placeAhead(f, player, yaw);
      f.unlock = 0;
    }
    a.visible = inspect
      ? target === i
      : !surface &&
        ready &&
        (park
          ? !!record[f.i]
          : Math.abs(f.home.y - player.y) <
            (f.i >= FIRST_NEW ? 6 : f.i === 7 ? 13 : 11));
    if (!a.visible) return;
    a.scale.setScalar(park && f.i === 7 ? 2.3 : f.size);
    const caught = i === target && stage === "capture";
    if (f.i === CRAB) {
      a.userData.shadow.visible = !inspect && !caught;
      if (!inspect && !caught) crawl(f, dt, player, yaw, t, i);
    }
    if (!inspect) {
      if (!caught) {
        if (shellfish(f.i)) forage(f, dt, player, yaw, t, i, park);
        else if (f.i !== CRAB) {
          if (!park) scatter(f, flee);
          if (a.userData.follower)
            swimInSchool(f, school[f.leader], t, dt, player, swimSpeed, park);
          else moveFish(f, dt, player, yaw, swimSpeed, park);
        }
      }
      pose(a, f);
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
    a.userData.mat.opacity = inspect ? 1 : f.arrival;
    if (f.i >= FIRST_NEW && !inspect && !park && !caught)
      a.userData.mat.opacity *=
        1 - T.MathUtils.smoothstep(Math.abs(f.home.y - player.y), 4, 6);
    if (inspect) {
      let narrow = innerWidth <= 650,
        aspect = camera.aspect;
      a.position.set(narrow ? 0 : 0.195 * aspect, narrow ? 0.278 : 0, -1);
      a.scale.setScalar(
        Math.min(
          narrow ? 0.88 * aspect : 0.57 * aspect,
          1.47,
          shellfish(f.i)
            ? 1.04
            : (narrow ? 0.41 : 0.89) / a.children[0].geometry.parameters.height,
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
      a.userData.speed.value = 2.2;
    }
  });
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
  a.userData.speed.value = (f.i === 7 ? 1.65 : 2.2) + Math.min(11, 5 * f.speed);
}
function shoot(dt) {
  if (stage === "firing") {
    const previous = distance;
    distance = Math.min(LINE_METRES, distance + dt * 15);
    net.copy(player).addScaledVector(ray, distance);
    let first = Infinity;
    for (const [i, a] of animals.entries()) {
      if (!a.visible || a.userData.mat.opacity < 0.35) continue;
      const hit = hitDistance(player, ray, previous, distance, school[i]);
      if (hit < first) {
        first = hit;
        target = i;
      }
    }
    if (first < Infinity) {
      origin.copy(animals[target].position);
      contact.copy(player).addScaledVector(ray, first);
      state("capture");
      tone(520, 0.32);
    } else if (distance >= LINE_METRES) {
      state("reload");
      toast("Miss · Lead moving fish", 1.25);
    }
  }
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
  const a = animals[selected],
    p = a.position.clone().project(camera);
  label.hidden = p.z >= 1 || Math.abs(p.x) > 0.8 || Math.abs(p.y) > 0.76;
  label.style.left = (p.x + 1) * 50 + "%";
  label.style.top = (1 - p.y) * 50 + "%";
  label.textContent =
    species[school[selected].i][0] +
    " · " +
    a.position.distanceTo(player).toFixed(1) +
    " m" +
    (school[selected].panic ? " · Spooked" : "");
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
  const threat = reefLife(
    t,
    dt,
    player,
    yaw,
    boat || inspect,
    park,
    travelDistance,
  );
  const warning = $("warning");
  warning.hidden = !Number.isFinite(threat.closest);
  if (!warning.hidden) {
    if (!danger) tone(164, 0.68);
    warning.textContent =
      "Shark  ·  " +
      threat.closest.toFixed(1) +
      " m   —   " +
      (stage === "idle" ? "Swim away" : "Shift to drop net and escape");
  }
  danger = !warning.hidden;
  $("boost").hidden = boat || inspect || (stage !== "idle" && !danger);
  if (threat.hit) {
    boat = true;
    reset();
    tone(85, 0.8);
    toast("Shark encounter · Back aboard. Press B to dive again.", 4);
    return;
  }
  wildlife(inspect, surface, dt);
  shoot(dt);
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
