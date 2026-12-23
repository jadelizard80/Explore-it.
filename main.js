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
import { species } from "./catalog.js";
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
  keys = new Set(),
  animals = species.map((_, i) => fish(i));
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
  tension = 0,
  progress = 0,
  ping = 0,
  drag = 0.55,
  energy = 1,
  display = null,
  history = false,
  sound = null,
  muted = true,
  toastTime = 0,
  spin = 0;
const start = new V(),
  end = new V(),
  hook = new V(),
  origin = new V(),
  dir = new V();
const positions = [
  [-1.23, -6.58, -2.7, 0.69],
  [3.3, -5.3, -7, 1.12],
  [1.23, -5.92, -3.45, 1.02],
  [-2.6, -7.45, -4.6, 0.54],
  [-0.2, -7.45, -5.6, 1.15],
  [2.9, -7.7, -4.5, 1.3],
  [-1.35, -5.18, -5.3, 0.81],
  [0, -31, -6, 5.2],
];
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
      idle: park ? "Swim forward" : "Cast line",
      cast: "Retrieve",
      fight: "Hold to reel",
      examine: "Examine",
    }[stage];
  $("fight").hidden = stage !== "fight";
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
  tracked = -1;
  player.set(0, -depth, 0);
  yaw = pitch = tension = ping = 0;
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
  ping = 6;
  tone(890, 1.4);
  toast(
    boat
      ? "Sonar active · Cast to follow your lure"
      : "Sonar active · Aim at a fish",
    1.5,
  );
}
$("scan").onclick = $("radar").onclick = scan;
function panel(journal) {
  if (stage === "examine") return;
  held = false;
  keys.clear();
  modal.innerHTML =
    '<div class="row"><h2>' +
    (journal ? "Field journal" : "Dive settings") +
    '</h2><button class="round" id="close" aria-label="Close"><i data-lucide="x"></i></button></div>' +
    (journal
      ? `<h3>${Object.keys(record).length} / 8 discovered</h3>` +
        species
          .map(
            ([name, , rarity], i) =>
              `<button class="item" data-id="${i}"><img src="/${i}.webp">${name}<span>${record[i] ? (record[i].saved ? "Saved" : "Released") : rarity}</span></button>`,
          )
          .join("") +
        `<br><button class="pill primary" id="park">${park ? "Return to atoll" : "Enter sanctuary"}</button>`
      : `<h3>Travel</h3><div class="row"><button class="pill" id="reef">Azure Atoll</button><button class="pill" id="trench">Midnight Trench</button></div>
 <h3>Time of day</h3><div class="row">${days.map((d, i) => `<button data-day="${i}">${d}</button>`).join("")}</div>
 <p><label><input type="checkbox" id="cycle" ${cycle ? "checked" : ""}> Cycle daylight every two minutes</label></p>
 <h3>Reel drag</h3><input type="range" id="drag" min=".1" max="1" step=".05" value="${drag}">
 <h3>Controls</h3><p>Drag to look around. Swim with WASD, rise with E or descend with C. Use the wheel to change depth. Press B to board or dive, Q for sonar and J for your journal.</p><p>Aim and click to cast. Once hooked, hold to reel and let go when the line strain turns red. Space also controls the rod.</p>`);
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
            travel(i === 7 ? 31 : 6.2);
            const [x, y, z] = positions[i];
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
    $("drag").oninput = (e) => (drag = +e.target.value);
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
  history = review;
  spin = 0;
  state("examine");
  toastTime = 0;
  flash();
  tone(660, 0.8);
  const [name, latin, rarity, habitat, length, weight] = species[target],
    factor = review ? record[target].factor : 0.84 + Math.random() * 0.27;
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
      record[target] = { factor, saved: saved || !!record[target]?.saved };
      localStorage.aquaLog = JSON.stringify(record);
    }
    page.hidden = true;
    $("hud").hidden = false;
    tension = 0;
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
function nearest() {
  let best = Infinity,
    chosen = -1;
  animals.forEach((a, i) => {
    if (!a.visible) return;
    const p = a.position.clone().project(camera);
    const d = Math.hypot(p.x * camera.aspect, p.y);
    if (p.z < 1 && d < best) {
      best = d;
      chosen = i;
    }
  });
  return [chosen, best];
}
function press() {
  if (modal.open || stage === "examine") return;
  if (stage === "fight" || park) {
    held = true;
    return;
  }
  if (stage === "cast") {
    state("idle");
    return;
  }
  const [id, d] = nearest();
  target = boat
    ? Math.floor(Math.random() * 7)
    : tracked >= 0 && ping
      ? tracked
      : id;
  tracked = -1;
  if (target < 0 || (!boat && d > 1.3)) {
    toast("No fish in reach · Try sonar or return to the reef");
    return;
  }
  if (boat) {
    player.set(0, -6.2, 0);
    yaw = pitch = 0;
    camera.rotation.set(0, 0, 0);
    camera.updateMatrixWorld();
    flash();
  }
  origin.copy(animals[target].position);
  camera.getWorldDirection(dir);
  if (boat) origin.set(0, -6.2, -5);
  start.set(0.1, 0.1, -0.65).applyMatrix4(camera.matrixWorld);
  end.copy(origin);
  end.y -= 0.15;
  state("cast");
  tone(240);
  toast(boat ? "Casting" : "Lure sinking", 1.3);
}
let pointer = null;
canvas.onpointerdown = (e) => {
  pointer = { x: e.clientX, y: e.clientY, moved: false };
  if (stage === "fight" || (park && stage === "idle")) held = true;
};
window.onpointermove = (e) => {
  if (!pointer) return;
  let dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  if (!pointer.moved && Math.abs(dx) + Math.abs(dy) < 4) return;
  pointer = { x: e.clientX, y: e.clientY, moved: true };
  if (stage === "examine") spin = clamp(spin + dx * 0.006, -0.96, 0.96);
  else if (stage === "idle") {
    yaw -= dx * 0.003;
    pitch = clamp(pitch + dy * 0.002, -0.67, 0.67);
  }
};
window.onpointerup = () => {
  if (pointer && !pointer.moved && !park && ["idle", "cast"].includes(stage))
    press();
  pointer = null;
  held = false;
};
$("action").onpointerdown = press;
window.onblur = () => {
  keys.clear();
  pointer = null;
  held = false;
};
window.onkeydown = (e) => {
  if (modal.open || e.repeat) return;
  keys.add(e.code);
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
    const p = a.position
      .clone()
      .sub(player)
      .applyAxisAngle(new V(0, 1, 0), yaw);
    if (p.length() > 11) continue;
    ctx.fillStyle = "#7dffde";
    ctx.shadowColor = "#50ffd9";
    ctx.shadowBlur = 11;
    circle(p.x * 12, p.z * 12, ping ? 7 : 5, true);
    ctx.shadowBlur = 0;
  }
  if (ping) circle(0, 0, 150 * (1 - (ping % 1)));
}
function swim(dt) {
  const k = (key) => +keys.has("Key" + key);
  if (!boat) {
    let step = new V(
      k("D") - k("A"),
      0,
      k("S") - k("W") - (park && held ? 1 : 0),
    ).applyEuler(camera.rotation);
    step.y += k("E") - k("C");
    player
      .addScaledVector(step, dt * 2.3)
      .clamp(new V(-9, -38, -10), new V(9, -1, 6));
  }
  $("place").textContent = park
    ? "Sanctuary"
    : player.y < -19
      ? "Midnight Trench"
      : "Azure Atoll";
}
function wildlife(inspect, surface) {
  animals.forEach((a, i) => {
    const [x, y, z, size] = positions[i],
      oarfish = i === 7;
    a.visible = inspect
      ? target === i
      : !surface &&
        (park ? !!record[i] : Math.abs(y - player.y) < (oarfish ? 13 : 10));
    if (!a.visible) return;
    const speed = i === 0 || i === 3 ? 0.27 : 0.42,
      phase = t * speed + i * 2.2 + (i === 2 ? -1.54 : i === 6 ? -1.2 : 0),
      angle = 0.24 * sin(t * 0.6 + i);
    a.scale.setScalar(park && oarfish ? 2.3 : size);
    a.position.set(
      x + sin(phase) * (i === 0 ? 0.22 : i === 2 ? 0.49 : 0.91),
      park && oarfish ? -4.3 : y + 0.16 * sin(phase * 2),
      z + 0.38 * cos(phase),
    );
    a.rotation.set(
      0,
      PI * (0.5 + 0.5 * Math.tanh(cos(phase) * 9)) + angle,
      0.05 * sin(phase),
    );
    a.userData.speed.value = oarfish ? 2 : 4.3;
    if (inspect) {
      let narrow = innerWidth <= 650,
        aspect = camera.aspect;
      a.position.set(narrow ? 0 : 0.195 * aspect, narrow ? 0.278 : 0, -1);
      a.scale.setScalar(Math.min(narrow ? 0.92 * aspect : 0.59 * aspect, 1.47));
      a.rotation.set(0, spin + 0.14 * sin(t * 0.65), 0.032 * sin(t));
      a.userData.speed.value = 2.2;
    }
  });
}
function angling(dt) {
  if (stage === "cast") {
    let f = clamp(age / 1.2, 0, 1);
    hook.lerpVectors(start, end, f);
    hook.y +=
      sin(f * PI) * 0.85 + 0.35 - f * 0.35 - Math.max(0, age - 1.2) * 0.12;
    const a = animals[target];
    if (boat && age > 1.77 && age - dt <= 1.77) flash();
    a.position.lerp(hook, clamp((age - 0.6) / 1.56, 0, 1));
    if (age > 2.16) {
      state("fight");
      tone(490);
      progress = 0;
      tension = 0.23;
      energy = 1;
      origin.copy(hook);
      toast("Hooked! Hold to reel · Release to ease strain", 2);
    }
  } else if (stage === "fight") {
    const a = animals[target],
      fight = energy * (0.52 + 0.48 * sin(age * 3.6)),
      hard = target === 7 ? 1.35 : 1;
    energy = Math.max(0.12, energy - dt * (held ? 0.095 : 0.026));
    tension = clamp(
      tension +
        dt *
          (held
            ? (0.21 + drag * 0.38 + fight * 0.37) * hard
            : -0.82 + fight * 0.34),
      0.02,
      1,
    );
    progress = clamp(
      progress +
        dt *
          (held ? (0.16 + drag * 0.14 - fight * 0.068) / hard : -0.046 * fight),
      0,
      1,
    );
    const endpoint = new V(
      0,
      -0.09,
      -Math.max(1.32, positions[target][3] * 1.28),
    ).applyMatrix4(camera.matrixWorld);
    hook.lerpVectors(origin, endpoint, progress);
    hook.x += sin(age * 2.8) * energy * 0.61;
    hook.y += energy * (0.35 * cos(age * 4) - 0.16);
    a.position.copy(hook);
    a.rotation.y = 0.52 * sin(age * 3);
    a.rotation.z = 0.3 * cos(age * 3);
    a.userData.speed.value = 10;
    $("strain").textContent =
      "Line strain  " +
      Math.round(tension * 100) +
      "%   ·   " +
      Math.floor(progress * 100) +
      "% reeled";
    $("bar").style.width = tension * 100 + "%";
    $("bar").style.background = tension > 0.75 ? "#ff805e" : "#84ffe5";
    if (tension >= 1) {
      state("idle");
      tension = 0;
      toast("Line snapped · Ease off when strain turns red", 3);
      tone(110);
    } else if (progress >= 1) examine();
  }
}
function labelFish() {
  const [id, d] = nearest();
  const selected = tracked >= 0 ? tracked : id;
  const label = $("tag");
  label.hidden = !ping || stage !== "idle" || boat || selected < 0;
  if (label.hidden) return;
  const a = animals[selected],
    p = a.position.clone().project(camera);
  label.hidden = p.z >= 1 || Math.abs(p.x) > 0.8 || Math.abs(p.y) > 0.76;
  label.style.left = (p.x + 1) * 50 + "%";
  label.style.top = (1 - p.y) * 50 + "%";
  label.textContent =
    species[selected][0] +
    " · " +
    a.position.distanceTo(player).toFixed(1) +
    " m";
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
  const inspect = stage === "examine",
    leap = boat && stage === "fight" && age > 1.1 && age < 2.14;
  const surface =
    boat && (stage === "idle" || (stage === "cast" && age < 1.77) || leap);
  currents(
    t,
    inspect || surface || -player.y > 11,
    boat ? (stage === "cast" ? age - 1.2 : leap ? age - 1.92 : -1) : -1,
  );
  if (!ping) tracked = -1;
  if (stage === "idle") swim(dt);
  if (stage === "cast" && !boat) {
    const p = origin.clone().sub(player);
    const delta = Math.atan2(p.x, -p.z) - yaw;
    yaw += Math.atan2(sin(delta), cos(delta)) * dt * 1.35;
    pitch += (Math.atan2(p.y, Math.hypot(p.x, p.z)) - pitch) * dt * 1.35;
  }
  camera.position.copy(inspect ? new V() : player);
  camera.rotation.set(
    inspect ? 0 : pitch + 0.006 * sin(t * 0.7),
    inspect ? 0 : -yaw,
    0,
    "YXZ",
  );
  camera.updateMatrixWorld();
  wildlife(inspect, surface);
  angling(dt);
  if (leap) {
    const a = animals[target],
      f = (age - 1.1) / 1.04;
    a.visible = true;
    a.position.set(0.75 - f * 1.5, -6.48 + sin(f * PI) * 1.09, -5);
    a.rotation.z = -cos(f * PI) * 1.05;
    hook.copy(a.position);
  }
  if (stage === "fight")
    hook.add(
      animals[target]
        .localToWorld(new V(-0.46, 0, 0))
        .sub(animals[target].position),
    );
  ocean(t, -player.y, day, yaw, pitch, surface, inspect, Math.min(1, ping));
  gear(
    t,
    dt,
    !inspect && !park,
    stage === "cast" || stage === "fight" ? hook : null,
    held,
    tension,
    stage === "cast" ? sin(Math.min(1, age / 0.7) * PI) : 0,
    stage === "fight",
  );
  if (!inspect) {
    $("depth").textContent = surface ? "0.0" : (-player.y).toFixed(1);
    $("aim").classList.toggle("lock", nearest()[1] < 0.19);
    labelFish();
    radar();
  }
  renderer.render(scene, camera);
}
requestAnimationFrame(loop);
