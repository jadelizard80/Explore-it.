import { openAccount, splitSave } from "./platform/accounts.js";
import { besideNest, bodyOf, isLevel, moveAs, nearNest, usesNest, wayOf } from "./gameplay/formMoves.js";
import { dayPart, HOURS } from "./world/daylight.js";
import { depthNow, riseAndSink, settleNight } from "./animals/nightRise.js";
import { journalPage, wireFilters } from "./ui/journal.js";
import { settingsPage, TOUCH } from "./ui/settings.js";
import { shopPage } from "./ui/shop.js";
import { makeBloomJelly, makeBloomLife, makeJelly, moveStreams } from "./models/jellies.js";
import { drift, isJelly, journey, jellies } from "./animals/jellies.js";
import { pinchDamage } from "./animals/crabReaction.js";
import { BLUE_CRAB } from "./data/catalog.js";
import { BOX, MANOWAR, SHARKSUCKER, WHALESUCKER } from "./config/balance.js";
import { createSuckers, isSucker, letGo, moveSuckers } from "./animals/suckers.js";
import { makeSucker } from "./models/suckerModel.js";
import { stingEffect, stingLeft, tickSting } from "./gameplay/hazards.js";
import { crawlOnCoral } from "./animals/frogfish.js";
import {
  reactCrab,
  reactToDanger,
  relaxLobster,
  trackStillness,
} from "./animals/lobsterEscape.js";
import { FROGFISH } from "./data/catalog.js";
import { isSnail } from "./animals/snails.js";
import { makeSnail } from "./models/snailModel.js";
import { SIXGILL } from "./animals/sharkDepth.js";
import { isShark, journalEntry, nameOf, sharks } from "./data/sharks.js";
import { moveMantis, smallFish } from "./animals/mantis.js";
import { makePistol, makeWatchman, makeDen, makeMantis, makeCrevice } from "./models/burrowModels.js";
import { isPartner, updatePairs } from "./animals/burrowPairs.js";
import { snapAtPrey, snapBack, snapTime } from "./animals/pistolSnap.js";
import { FRY, PLANKTON, createBloom, gather, moveBloom } from "./animals/bloom.js";
import { snareFish } from "./animals/tentacles.js";
import { MANTIS, PISTOL, WATCHMAN, TIGER_PISTOL, YELLOW_WATCHMAN, isPistolShrimp } from "./config/balance.js";
import { makeUrchin } from "./models/urchinModel.js";
import { nearbyUrchins, cling } from "./animals/urchins.js";
import { balance, FIRST_DEEP, HORSESHOE_CRAB, URCHIN } from "./config/balance.js";
import {
  createWallet,
  dollars,
  goalPenalty,
  goalReward,
  heal,
  hurt,
  maxHealth,
  netNeeded,
} from "./economy/wallet.js";
import { clearInk, moveInk, sprayInk } from "./gameplay/ink.js";
import { shotEffect, showGun } from "./equipment/guns.js";
import { SHARK, goalChoices, goalInfo, pickGoal } from "./gameplay/goals.js";
import {
  BARNACLE,
  MUSSEL,
  isBottomInvertebrate,
  isBivalve,
  moveBivalve,
} from "./data/bivalves.js";
import { makeBarnacle } from "./models/barnacleModel.js";
import { settle } from "./animals/colonies.js";
import { makeShell } from "./models/shellModel.js";
import { isStar, creep, FIRST_STAR } from "./animals/stars.js";
import { makeStar } from "./models/starModel.js";
import { feedOutside, standOnWall } from "./animals/prawnCrawl.js";
import { hideInCrack, skirtRock } from "./world/boulders.js";
import {
  birds,
  moveBird,
  settleBird,
  standAt,
  startle,
} from "./animals/birds.js";
import { createSailfishHunt, moveSailfish } from "./animals/sailfish.js";
import { makeCrab } from "./models/crabModel.js";
import { makeSailfish } from "./models/sailfishModel.js";
import {
  createPods,
  inPod,
  isWhale,
  movePods,
  whaleContact,
} from "./animals/pods.js";
import { blow, clearSpouts, moveSpouts } from "./world/spouts.js";
import { makeDolphin, makeHumpback } from "./models/cetaceanModels.js";
import { makeDeep, makeWhaleShark } from "./models/deepModels.js";
import { deepLife } from "./data/deepLife.js";
import {
  isGrounded,
  keepInTrench,
  moveOnMud,
  seesDeep,
  settleDeep,
  stayNear,
} from "./animals/deepLife.js";
import {
  MUD_DEPTH,
  MUD_Y,
  deepLimit,
  floorHeight,
  lipAt,
  overTrench,
  plainHeight,
  trenchEdges,
  trenchMiddle,
} from "./world/deepTrench.js";
import { makeBird } from "./models/birdModel.js";
import {
  POND,
  RIM,
  SHORE,
  UNDERWATER_ISLAND_RANGE,
  coastDistance,
  groundAt,
  islandLimit,
  nearestIsland,
  nearestPond,
  surfaceHeight,
} from "./world/islands.js";
import { insideMeadow, nearestMeadow } from "./world/meadows.js";
import { kelpHeight } from "./world/kelp.js";
import { insideForest, nearestForest } from "./world/kelpForests.js";
import {
  movePond,
  settleInPond,
  startlePond,
  waitInPond,
} from "./animals/pondLife.js";
import {
  makeBlobfish,
  makeHorseshoeCrab,
  makeFlyingfish,
  makeFrog,
  makeTadpole,
} from "./models/softModels.js";
import {
  hideCrab,
  moveCrab,
  settleCrab,
  waitOnShore,
} from "./animals/shoreCrabs.js";
import { createChase, moveChase, release } from "./animals/chase.js";
import { fieldFacts } from "./data/fieldFacts.js";
import { abilityOf, isFeared, sparesForm, speedsOf } from "./gameplay/forms.js";
import {
  canBurrow,
  burrow,
  sandCover,
  leaveSand,
} from "./animals/burrowing.js";
import { takeCover, ledgeFade } from "./world/shelters.js";
import { stingray } from "./models/stingray.js";
import { hunt, moveMoray, digest, swallowTime } from "./gameplay/hunting.js";
import {
  hazards,
  MORAY,
  OCTOPUS,
  STONEFISH,
  RAY,
  restOnSand,
  contactDamage,
  sandHeight,
} from "./gameplay/hazards.js";
import {
  BITE,
  BARRACUDA,
  VIPERFISH,
  MAX_HP,
  isPredator,
  kelpBlocks,
  turnFromKelp,
  pursue,
  stopHunt,
  loseInterest,
  outOfSight,
  stayOutOfKelp,
  delayPredator,
} from "./animals/predators.js";
import {
  LINE_METRES,
  RADAR_SCALE,
  inRange,
  hitDistance,
  NET_RADIUS,
} from "./gameplay/line.js";
import {
  nearbyOpenings,
  nearestOpening,
  axisDistance,
  caveDistance,
  moveDiver,
  underCover,
  MOUTH,
  PASSAGE,
  SAND_Y,
  CEILING_Y,
} from "./world/caves.js";
import { crustacean } from "./models/crustaceans.js";
import {
  forage,
  crawl,
  population,
  placeAhead,
  provokeShark,
  swimInSchool,
} from "./gameplay/encounters.js";
import {
  activeShark,
  dangerDots,
  killShark,
  reefLife,
  resetReef,
  scatter,
  sharkModels,
  showShark,
  summonShark,
} from "./animals/reefLife.js";
import { moveFish, flee, leftBehind } from "./animals/behaviors.js";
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
  SunMoon,
  Sunrise,
  Sunset,
  Mouse,
  MousePointer2,
  X,
  ChevronRight,
  ShoppingBag,
  Crosshair,
  Info, ArrowUp, ArrowDown, ChevronUp, ChevronsUp
} from "lucide";
import {
  scene,
  camera,
  renderer,
  boulders,
  deepGround,
  fish,
  V,
  ocean,
  sand,
  common,
  denCenters,
  water,
} from "./world/ocean.js";
import { currents } from "./world/currents.js";
import {
  onSiteMute,
  setPlaying,
  siteMuted,
  storage,
} from "./platform/platform.js";
import { track } from "./platform/analytics.js";
import { createFrameStats } from "./platform/frameStats.js";
import { gear } from "./equipment/gear.js";
import {
  CRAB,
  SHRIMP,
  PRAWN,
  SAILFISH,
  MAHI,
  YELLOWFIN,
  DOLPHIN,
  HUMPBACK,
  WHALE_SHARK,
  deepOf,
  isDeep,
  shellfish,
  species,
  depths,
  additionalSpawns,
  FIRST_NEW,
  FIRST_BIRD,
  FROG,
  TADPOLE,
  BLOBFISH,
  FLYINGFISH,
  habitatDepth,
  isAshore,
  isBird,
  isPondAnimal,
  isCrab,
  isLobster,
} from "./data/catalog.js";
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
      SunMoon,
      Sunrise,
      Sunset,
      Mouse,
      MousePointer2,
      X,
      ChevronRight,
      ShoppingBag,
      Crosshair,
      Info,
      ArrowUp,
      ArrowDown,
      ChevronUp,
      ChevronsUp,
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
const spawn = new V(0, -depths.Reef, 0);
const player = spawn.clone(),
  keys = new Set();
splitSave(storage);
let morphEnabled = storage.aquaMorph !== "off";
let account, record, wallet;
// A goal is finished only by its own method: "net" to catch or "gun" to shoot.
let goal, goalMethod;
// Morph on and Morph off each have their own money, gear, journal and goal.
function loadAccount() {
  account = openAccount(storage, morphEnabled);
  record = JSON.parse(account.aquaLog || "{}");
  wallet = createWallet(account);
  goalMethod = account.aquaGoalMethod === "gun" ? "gun" : "net";
  // Drop a saved goal that this gear can no longer bring in, without a penalty.
  goal =
    goalChoices(wallet, goalMethod).find(
      (id) => String(id) === account.aquaGoal,
    ) ?? null;
}
loadAccount();
// Report something the player did, with the state of the dive.
const log = (event, properties) =>
  track(event, {
    ...properties,
    depth: Math.round(Math.max(0, -player.y)),
    morph: morphEnabled,
    money: wallet.money,
  });
const goalPay = () => goalReward(goal, goalMethod === "gun");
const goalVerb = () => (goalMethod === "gun" ? "Shoot" : "Catch");
function showGoal() {
  const card = $("goal");
  card.hidden = goal === null;
  $("book").setAttribute("aria-disabled", goal !== null);
  for (const method of ["net", "gun"])
    $("goal-" + method).classList.toggle(
      "active",
      goal !== null && goalMethod === method,
    );
  if (card.hidden) return;
  const { name, image, where } = goalInfo(goal, day === 3);
  card.querySelector("img").src = image + ".webp";
  card.querySelector("small").textContent =
    goalVerb() + " · " + dollars(goalPay()) + " · " + where;
  card.title =
    goalVerb() +
    " it for " +
    dollars(goalPay()) +
    ". Dying, switching or closing costs " +
    dollars(goalPenalty(goal)) +
    ".";
  card.querySelector("strong").textContent = name;
}
function setGoal(id, method = goalMethod) {
  goal = id;
  goalMethod = method;
  if (goal === null) delete account.aquaGoal;
  else account.aquaGoal = String(goal);
  account.aquaGoalMethod = method;
  showGoal();
  if (goal !== null) log("goal_started", { method, animal: nameOf(goal) });
}
function newGoal(method) {
  if (stage !== "idle") return;
  const choices = goalChoices(wallet, method);
  if (!choices.length) {
    toast("Buy a gun in the shop to get gun goals");
    return;
  }
  if (goal !== null) logDroppedGoal("switched");
  const lost = loseGoal();
  setGoal(pickGoal(goal, choices), method);
  if (lost) toast("Goal switched · −" + dollars(lost));
}
const logDroppedGoal = (how) =>
  log("goal_dropped", { how, method: goalMethod, animal: nameOf(goal) });
// Give up the goal, which also opens the journal again.
function closeGoal() {
  if (stage !== "idle" || goal === null) return;
  logDroppedGoal("closed");
  const lost = balance.closingCosts ? loseGoal() : 0;
  setGoal(null);
  toast("Goal closed" + (lost ? " · −" + dollars(lost) : ""));
}
$("goal-close").onclick = closeGoal;
$("goal-net").onclick = () => newGoal("net");
$("goal-gun").onclick = () => newGoal("gun");
// Giving up a goal costs money, but never more than the player has.
function loseGoal() {
  const lost = goal === null ? 0 : wallet.lose(goalPenalty(goal));
  showMoney();
  return lost;
}
function showMoney() {
  $("money").textContent = dollars(wallet.money);
}
let day = 1;
showGoal();
showMoney();
let tracked = -1;
let cycle = storage.aquaCycle === "on",
  hour = HOURS[day]; // It moves on by itself while the cycle is on.
let t = 0,
  yaw = 0,
  pitch = 0,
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
let weapon = "net",
  trigger = false,
  nextBullet = 0,
  castRange = wallet.range();
// Each gun keeps refilling while another one is in the slot.
const refills = Object.fromEntries(
  Object.keys(balance.guns).map((id) => [id, 0]),
);
const shotRay = new V();
let distance = 0;
const ray = new V(),
  net = new V(),
  origin = new V(),
  contact = new V();
const positions = [
  [-1.23, -6.58, -2.7, 0.69],
  [0, 0, 0, 1.12],
  [1.23, -5.92, -3.45, 1.02],
  [-2.6, -7.45, -4.6, 0.54],
  [-0.2, -7.45, -5.6, 1.15],
  [2.9, -7.7, -4.5, 1.3],
  [-1.35, -5.18, -5.3, 0.81],
  [0, -31, -6, 5.2],
  [1.65, -4.58, -6.8, 0.44],
  [0.34, -7.88, -4.35, 0.25],
  ...additionalSpawns(),
];
let checkStillness = trackStillness(player);
let school = population(positions);
let sailfishHunt = createSailfishHunt(school);
let pods = createPods(school);
let bloom = createBloom(school);
const bloomLife = makeBloomLife(PLANKTON, FRY);
scene.add(bloomLife);
const dens = school.pairs.map(() => {
  const den = makeDen();
  scene.add(den);
  return den;
});
const crevices = school.mantis.map(() => {
  const rock = makeCrevice();
  scene.add(rock);
  return rock;
});
const softModels = {
  ...Object.fromEntries(jellies.map(({ id }) => [id, () => makeJelly(id)])),
  [MANTIS]: makeMantis,
  [PISTOL]: () => makePistol(),
  [WATCHMAN]: () => makeWatchman(),
  [TIGER_PISTOL]: () => makePistol(true),
  [YELLOW_WATCHMAN]: () => makeWatchman(true),
  [SAILFISH]: makeSailfish,
  [DOLPHIN]: makeDolphin,
  [HUMPBACK]: makeHumpback,
  [WHALE_SHARK]: makeWhaleShark,
  ...Object.fromEntries(
    deepLife.map((_, k) => [FIRST_DEEP + k, () => makeDeep(FIRST_DEEP + k)]),
  ),
  [SHARKSUCKER]: () => makeSucker(SHARKSUCKER),
  [WHALESUCKER]: () => makeSucker(WHALESUCKER),
  [FROG]: makeFrog,
  [TADPOLE]: makeTadpole,
  [BLOBFISH]: makeBlobfish,
  [FLYINGFISH]: makeFlyingfish,
  [HORSESHOE_CRAB]: makeHorseshoeCrab,
};
const animals = school.map((f, i) => {
  if (f.bloom !== undefined) {
    const model = makeBloomJelly(f.i);
    scene.add(model);
    return model;
  }
  if (softModels[f.i] || isCrab(f.i)) {
    const model = isCrab(f.i) ? makeCrab(f.i, i) : softModels[f.i](i);
    scene.add(model);
    return model;
  }
  if (isBird(f.i)) {
    const model = makeBird(f.i - FIRST_BIRD);
    scene.add(model);
    return model;
  }
  if (f.i === URCHIN) {
    const model = makeUrchin();
    scene.add(model);
    return model;
  }
  if (isBottomInvertebrate(f.i)) {
    const model = isSnail(f.i)
      ? makeSnail(f.i)
      : isStar(f.i)
        ? makeStar(f.i)
        : f.i === BARNACLE
          ? makeBarnacle()
          : makeShell(f.i);
    scene.add(model);
    return model;
  }
  if (f.i === RAY) {
    const ray = stingray();
    scene.add(ray);
    return ray;
  }
  if (!shellfish(f.i)) return fish(f.i);
  const a = crustacean(f.i, i);
  scene.add(a);
  return a;
});
// Get the graphics of the deep trench ready while the game loads, so the dive does
// not stutter when they first come into view. All deep animals share the shaders
// of the first one, so the ground and that animal are enough. The graphics card
// only finishes a shader when it draws, so each is drawn once, too small to see.
const unprepared = [deepGround.group, animals[FIRST_DEEP]];
let preparing = null;
function prepareDeep() {
  if (preparing || !unprepared.length) return;
  const object = unprepared.shift();
  preparing = { object, ready: false };
  renderer
    .compileAsync(object, camera, scene)
    .catch(() => {})
    .then(() => (preparing.ready = true));
}
function drawScene() {
  if (!preparing?.ready) return renderer.render(scene, camera);
  const { object } = preparing;
  const position = object.position.clone(),
    scale = object.scale.clone(),
    parts = [];
  object.traverse((o) => {
    parts.push([o, o.visible, o.frustumCulled]);
    o.visible = true;
    o.frustumCulled = false;
  });
  camera.getWorldDirection(object.position).add(camera.position);
  object.scale.setScalar(1e-6);
  renderer.render(scene, camera);
  for (const [o, shown, culled] of parts) {
    o.visible = shown;
    o.frustumCulled = culled;
  }
  object.position.copy(position);
  object.scale.copy(scale);
  preparing = null;
}
// Everything that suckerfish can hold on to.
const hostModels = { ...sharkModels, whale: animals[HUMPBACK] };
let suckers = createSuckers(school, hostModels);
const covers = animals.map((a, i) =>
  canBurrow(school[i].i) && !school[i].shore
    ? sandCover(scene, a, school[i].i, sand, common, water)
    : null,
);
const hazardIds = Object.keys(hazards).map(Number);
let hp = MAX_HP,
  maxHp = MAX_HP;
let fatalHit;
const jellyRoute = journey();
let stingStatus = null;
const tangled = () => stingStatus?.id === MANOWAR;
let nextHeal = Infinity;
let hunter = null;
function setHealth(value, max = maxHp) {
  maxHp = max;
  hp = clamp(value, 0, maxHp);
  if (hp === maxHp || !hp) nextHeal = Infinity;
  else if (nextHeal === Infinity) nextHeal = t + 1;
  $("max-hp").textContent = maxHp;
  $("health").setAttribute("aria-valuemax", maxHp);
  $("hp").textContent = hp;
  $("health").setAttribute("aria-valuenow", hp);
  $("health").classList.toggle("low", hp <= maxHp / 3);
  $("health-fill").style.transform = "scaleX(" + hp / maxHp + ")";
}
function attackerName(id) {
  return nameOf(id);
}
function takeDamage(id, damage = BITE[id]) {
  if (!hp) return; // Keep the first lethal hit if two animals strike together.
  const name = attackerName(id);
  setHealth(hp - damage);
  // Bites follow each other faster than this, so nobody heals in an attack.
  if (hp) nextHeal = t + balance.health.healDelay;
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
// A weaker sting never replaces a stronger one.
function startSting(sting) {
  if (!hp || stingLeft(sting) < stingLeft(stingStatus)) return;
  stingStatus = sting;
  if (tangled()) {
    releaseControls();
    state("idle");
  }
}
let travelDistance = 0,
  danger = false;
const islandBird = (f) => isBird(f.i) && !f.seabird;
const flock = school.filter(islandBird);
let chase = createChase();
const birdStyle = (f) => birds[f.i - FIRST_BIRD];
// Afloat at the surface or driving on an island.
const isAbove = () => player.y > 0;
// Floating over deep enough water for predators to reach the hull. Beaches and
// islands are safe.
const isAfloat = () => isAbove() && !form && groundAt(player.x, player.z) < -1.2;
const hull = new V();
// Where animals bite and sting: the diver, or the hull below the waterline.
const exposedPoint = () =>
  form ? player : hull.copy(player).setY(Math.min(player.y, -0.35));

const days = ["Golden hour", "High sun", "Sunset", "Night"];
// Without an hour, the time jumps to the usual one for that part of the day.
function changeDay(d, at = HOURS[d]) {
  hour = at;
  const wasNight = day === 3;
  day = d;
  showGoal();
  if (!park && wasNight !== (day === 3))
    toast(wasNight ? "Deep-water fish swim back down" : "Night · Deep-water fish swim up", 3);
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
function deathCause(id) {
  const name = attackerName(id).toLowerCase();
  const animal = (/^[aeiou]/.test(name) ? "an " : "a ") + name;
  if (isPistolShrimp(id)) return "a snap from " + animal;
  if (id === BLUE_CRAB) return "a pinch from " + animal;
  return hazards[id] ? "touching " + animal : "a bite from " + animal;
}
function showDeath(id, failedGoal, lost) {
  const cause = deathCause(id);
  const title = document.createElement("strong");
  title.textContent = "You died";
  const recovery = document.createElement("small");
  recovery.textContent = "Back at Azure Atoll with " + MAX_HP + " HP";
  const message = $("toast");
  message.classList.add("death");
  message.replaceChildren(title, "You ran out of health after " + cause + ".");
  if (failedGoal !== null) {
    const result = document.createElement("small");
    result.textContent =
      "Goal failed · " +
      goalInfo(failedGoal).name +
      (lost ? " · −" + dollars(lost) : "");
    const next = document.createElement("div");
    next.textContent = "New goal · " + goalVerb() + " " + goalInfo(goal).name;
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
  applySound();
  $("sound").innerHTML =
    '<i data-lucide="' + (muted ? "volume-x" : "volume-2") + '"></i>';
  icons();
}
$("sound").onclick = audio;
const silent = () => muted || siteMuted();
function applySound() {
  if (sound) silent() ? sound.suspend() : sound.resume();
}
onSiteMute(applySound);
function tone(freq, d = 0.25) {
  if (silent()) return;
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
function fireLabel() {
  if (weapon === "net") return "Fire net";
  return trigger ? "Stop firing" : "Fire " + gunInSlot().name.toLowerCase();
}
function state(next) {
  stage = next;
  trigger = false;
  age = 0;
  held = false;
  $("action").innerHTML =
    '<i data-lucide="mouse"></i>' +
    {
      idle: park ? "Swim forward" : fireLabel(),
      firing: "Net away",
      capture: "Retrieving",
      reload: "Reloading",
      examine: "Examine",
    }[stage];
  $("boost").hidden = stage !== "idle";
  swimSpeed = 0;
  boosting = false;
  $("goal-net").disabled =
    $("goal-gun").disabled =
    $("goal-close").disabled =
    $("shop").disabled =
      stage !== "idle";
  showSlots();
  $("action").disabled = stage !== "idle";
  $("leave-park").hidden = !park;
  icons();
  $("place").textContent = placeText();
}
const gunInSlot = () => balance.guns[wallet.gun];
function weaponRange() {
  return weapon === "net" ? wallet.range() : gunInSlot().range;
}
let slotText;
function showSlots() {
  const gun = gunInSlot();
  const wait = gun ? refills[wallet.gun] : 0;
  const status = !gun
    ? "Gun slot"
    : wait > 0
      ? "Refill " + wait.toFixed(1) + " s"
      : wallet.ammo[wallet.gun] +
        (wallet.ammo[wallet.gun] === 1 ? " bullet" : " bullets");
  const text = [weapon, wallet.range(), gun?.name, status].join();
  if (text === slotText) return;
  slotText = text;
  $("slot-net").innerHTML =
    `<kbd>1</kbd><span>Net<small>${wallet.range()} m range</small></span>`;
  $("slot-gun").innerHTML =
    `<kbd>2</kbd><span>${gun?.name ?? "Empty"}<small>${status}</small></span>`;
  $("slot-net").classList.toggle("active", weapon === "net");
  $("slot-gun").classList.toggle("active", weapon === "gun");
  $("slot-gun").classList.toggle("empty", !gun);
}
function choose(next) {
  if (stage !== "idle" || modal.open) return;
  if (next === "gun" && !wallet.gun) {
    toast("Your gun slot is empty · Visit the shop");
    return;
  }
  weapon = next;
  state("idle");
}
$("slot-net").onclick = () => choose("net");
$("slot-gun").onclick = () => choose("gun");
const placeText = () => (form ? form.name + " · " : "") + locationName();
function locationName() {
  if (form && inCover()) return inCover();
  if (form?.way === "fly" || form?.way === "pond" || form?.way === "hop") {
    const island = nearestIsland(player.x, player.z);
    const r = coastDistance(island, player.x, player.z);
    return r > SHORE ? "Open sea" : island.pond && r < POND ? "Pond" : "Island";
  }
  if (isAbove())
    return groundAt(player.x, player.z) > -0.5
      ? "Island"
      : "Open sea · C to dive";
  if (!park && player.y < MUD_Y + 6) {
    if (overTrench(player.x, player.z))
      return "Deep trench" + (player.y >= -MUD_DEPTH ? " · C to dive" : "");
    return "Mud plain";
  }
  if (!park && player.y <= -39) return "Abyss";
  if (player.y > -19 && caveDistance(player.x, player.z) <= PASSAGE + 1e-6) {
    const kind = nearestOpening(player.x, player.z).half ? "Trench" : "Cave";
    if (player.y > SAND_Y) return kind + " · C to dive";
    if (player.y < CEILING_Y) return kind + " · E to rise";
    return kind === "Trench" ? "Reef trench" : "Reef cave";
  }
  return park
    ? "Sanctuary"
    : player.y < -19
      ? "Midnight Trench"
      : insideMeadow(player.x, player.z) > 0
        ? "Seagrass Plain"
        : insideForest(player.x, player.z) > 0
          ? "Kelp Forest"
          : "Azure Atoll";
}
function reset(depth = -spawn.y) {
  leaveForm();
  unseen = 0;
  toastTime = 0;
  $("tag").hidden = true;
  $("toast").style.opacity = 0;
  school = population(positions, park);
  if (day === 3 && !park) settleNight(school);
  sailfishHunt = createSailfishHunt(school);
  pods = createPods(school);
  bloom = createBloom(school);
  suckers = createSuckers(school, hostModels);
  flock.splice(0, Infinity, ...school.filter(islandBird));
  chase = createChase();
  travelDistance = 0;
  danger = false;
  hunter = null;
  resetReef();
  clearInk();
  clearSpouts();
  $("warning").hidden = true;
  tracked = -1;
  player.copy(spawn).setY(-depth);
  checkStillness = trackStillness(player);
  yaw = pitch = ping = 0;
  state("idle");
  flash();
}
function leaveSanctuary() {
  if (!park || stage !== "idle") return;
  park = false;
  reset();
}
$("leave-park").onclick = leaveSanctuary;
function scan() {
  if (stage === "examine" || modal.open) return;
  ping = 6;
  tone(890, 1.4);
  toast("Sonar active · Aim at a fish", 1.5);
}
$("scan").onclick = $("radar").onclick = scan;
function releaseControls() {
  held = false;
  keys.clear();
  boosting = false;
  setPad(null);
  if (trigger) state("idle");
}
let product = "net-1"; // The one on the shop's counter.
function shop() {
  if (tangled()) return;
  if (stage !== "idle") return;
  releaseControls();
  modal.className = "shop";
  log("shop_opened");
  if (!modal.open) product = wallet.net < balance.nets.length - 1 ? "net-" + (wallet.net + 1) : "gun-pistol";
  function draw() {
    // Keep the place on the shelves while the page changes.
    const scrollTop = modal.querySelector(".shop-floor")?.scrollTop ?? 0;
    modal.innerHTML = shopPage(wallet, product);
    modal.querySelector(".shop-floor").scrollTop = scrollTop;
    $("close").onclick = () => modal.close();
    for (const el of modal.querySelectorAll("[data-product]"))
      el.onclick = () => {
        product = el.dataset.product;
        draw();
        modal.querySelector(`[data-product="${product}"]`).focus();
      };
    const button = modal.querySelector("[data-buy]");
    button.onclick = () => {
      const [kind, id] = button.dataset.buy.split(":");
      const done = {
        net: () => wallet.buyNet(Number(id)),
        gun: () => wallet.buyGun(id),
        ammo: () => wallet.buyAmmo(id),
        equip: () => wallet.equip(id),
      }[kind]();
      if (!done) return;
      if (kind !== "equip") log("item_bought", { item: kind + "-" + id });
      tone(660, 0.3);
      showMoney();
      showGoal();
      // Refresh the action button and slots behind the dialog.
      state("idle");
      draw();
      modal.querySelector("[data-buy]").focus();
    };
    icons();
  }
  draw();
  modal.showModal();
}
$("shop").onclick = shop;
function story() {
  if (tangled()) return;
  if (stage === "examine") return;
  releaseControls();
  modal.className = "";
  modal.innerHTML = `<div class="row"><h2>Your story</h2><button class="round" id="close" aria-label="Close"><i data-lucide="x"></i></button></div>
    <p>You are alone in a small submarine, deep in the waters of the Azure Atoll, and you are trying to survive. Your submarine can also go on land. Rise to the surface and look for small islands, where palm trees grow, seabirds roost and golden koi swim in ponds.</p>
    <p>Sharks, barracudas and venomous fish are all around you. If your health runs out, you respawn at your starting point with full health. You keep your gear, ammunition and journal. If you have an active goal, you pay its penalty and get a new goal.</p>
    <p>Catch or shoot goal fish to earn money. Spend it on longer nets, underwater guns and bullets, then dive deeper. The strangest and most dangerous animals live in the dark, in trenches that go down to 250 m.</p>
    <p><strong>How long can you survive?</strong></p>
    <button class="pill primary" id="dive">Keep exploring</button>`;
  $("close").onclick = $("dive").onclick = () => modal.close();
  icons();
  modal.showModal();
}
$("story").onclick = story;
function panel(journal) {
  if (tangled()) return;
  if (stage === "examine") return;
  // The journal travels straight to any species, which would give goals away.
  if (journal && goal !== null) {
    toast("Close your goal to open the journal", 2.5);
    return;
  }
  releaseControls();
  modal.className = journal ? "journal" : "settings";
  modal.innerHTML = journal
    ? journalPage(record, park, morphEnabled)
    : settingsPage({ days, day, cycle, range: wallet.range(), morph: morphEnabled, sound: !muted });
  $("close").onclick = () => modal.close();
  const travel = (d, s = false) => {
    modal.close();
    park = s;
    reset(d);
    if (s && !Object.keys(record).length)
      toast("Catch a fish at the atoll to populate your sanctuary.", 4);
  };
  // Land on the open south beach, looking across the island.
  function visitIsland(island = nearestIsland(player.x, player.z)) {
    travel(0);
    const z = island.z + SHORE - 2.5;
    player.set(island.x, 0, z);
    moveDiver(player, 0, 1, 0);
    return island;
  }
  // Arrive in the middle of the deep trench, or on the mud beside it.
  function visitDeep(depth, plain = false) {
    travel(depth);
    player.z = trenchMiddle(player.x, player.z) + (plain ? lipAt(player.x, 1) + 4 : 0);
    moveDiver(player, 0, 0, 0);
    settleDeep(school, player);
    yaw = PI / 2;
  }
  if (journal) {
    wireFilters(modal, record);
    $("park").onclick = () => travel(6.2, !park);
    modal.querySelectorAll("[data-id]").forEach((el) => {
      el.onclick = () => {
        const i = journalId(el.dataset.id);
        leaveForm();
        modal.close();
        examine((morph) => (morph ? becomeHere(i) : teleportTo(i)), i);
      };
    });
    modal.querySelectorAll("[data-become]").forEach((el) => {
      el.onclick = () => becomeHere(journalId(el.dataset.become));
    });
    function look(at) {
      const { x, y, z } = at.clone().sub(player);
      yaw = Math.atan2(x, -z);
      pitch = Math.atan2(y, Math.hypot(x, z));
    }
    // Travel to a species and turn into it, whether it has been caught or not.
    function becomeHere(i) {
      leaveForm();
      if (teleportTo(i) === false) return;
      become(isShark(i) ? { fish: activeShark(), index: -1 } : { fish: school[i], index: i });
    }

    function teleportTo(i) {
      if (isShark(i)) {
        travel(sharks[i].depth);
        look(summonShark(player, yaw).position);
        toast(nameOf(i) + " · " + sharks[i].entry[2]);
        return;
      }
      if (isJelly(i)) {
        travel(habitatDepth(i));
        const f = school[i];
        f.absent = false;
        f.position.set(0, i === MANOWAR ? -0.08 : player.y, i === MANOWAR ? -4 : i === BOX ? -3.5 : -2.4);
        f.home.copy(f.position);
      } else if (i === MANTIS) {
        travel(6.65);
        const rock = school[i].home;
        player.x = rock.x - 1.5;
        player.z = rock.z + 2.8;
        moveDiver(player, 0, 0, 0);
      } else if (isPartner(i)) {
        travel(6.3);
        const center = school.pairs[school[i].denSlot].center;
        player.x = center.x + 0.72;
        player.z = center.z + 2.45;
        moveDiver(player, 0, 0, 0);
      } else if (i === URCHIN) {
        const forest = nearestForest(player.x, player.z);
        travel(5);
        const site = nearbyUrchins(forest)[0];
        cling(school[i], site, t, player);
        player.copy(school[i].position);
        player.z += 3;
      } else if (i === WHALESUCKER) {
        travel(habitatDepth(i));
        // Bring a whale that surely carries some.
        const whale = school[HUMPBACK];
        whale.position.set(1, player.y + 0.5, -6.2);
        whale.heading = PI;
        whale.absent = false;
        whale.riders = 3;
        moveSuckers(suckers, null, whale, player, 0);
      } else if (isBird(i)) {
        const island = visitIsland();
        standAt(school[i], island, island.x + 0.5, player.z - 4.8);
      } else if (school[i].shore) {
        const island = visitIsland();
        player.z = island.z + (i === HORSESHOE_CRAB ? 9.4 : 7.6);
        moveDiver(player, 0, 0, 0);
        waitOnShore(school[i], island);
      } else if (isPondAnimal(i)) {
        const island = nearestPond(player.x, player.z);
        if (!island) {
          modal.close();
          toast("No island has a pond");
          return false;
        }
        visitIsland(island);
        player.z = island.z + 4.6;
        moveDiver(player, 0, 0, 0);
        waitInPond(school[i], island, i === FROG);
      } else if (isDeep(i)) {
        visitDeep(habitatDepth(i), deepOf(i)?.plain);
        const f = school[i];
        // It is a few metres ahead, along the trench.
        const { size } = f;
        f.position.set(player.x + 2.6 + 1.1 * size, player.y - 0.1, player.z - 0.3);
        if (isGrounded(i)) {
          const { plain, stand } = deepOf(i);
          const ground = plain ? plainHeight : floorHeight;
          f.position.y = ground(f.position.x, f.position.z) + stand * size;
          f.rest = 8;
        }
        f.home.copy(f.position);
        f.goal.copy(f.position);
        f.goal.z -= 3;
        f.heading = 0.35 - PI / 2;
        f.stroll = null;
        f.arrival = 1;
        f.decision = 3;
      } else travel(depthNow(i, day === 3 && !park));
      const f = school[i];
      if (i === PRAWN) feedOutside(f, player);
      if (i === SHARKSUCKER) {
        f.free = true;
        f.absent = false;
      }
      if (isPredator(i) || hazards[i]) f.unlock = 0;
      if (
        i >= FIRST_NEW &&
        !isDeep(i) &&
        !f.host &&
        !shellfish(i) &&
        !isCrab(i) &&
        !isJelly(i) &&
        i !== MANTIS &&
        !isPartner(i) &&
        !isBottomInvertebrate(i) &&
        !isAshore(i)
      ) {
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
        // A whale needs more room.
        if (isWhale(i)) f.position.set(1, player.y - 0.4, -12);
        f.home.copy(f.position);
        // It swims away from the giant rock beside the start.
        f.heading = isWhale(i) ? PI : 0;
        f.goal.copy(f.position).add(new V(-2, 0, 0));
        f.decision = 3;
      }
      // Aim a little above a prawn, so the net clears whatever lies on the sand.
      look(i === PRAWN ? f.position.clone().setY(f.position.y + 0.15) : f.position);
      scan();
      tracked = i;
      toast(species[i][0] + " · " + species[i][2]);
    }
  } else {
    $("reef").onclick = () => travel(6.2);
    $("trench").onclick = () => travel(31);
    $("deep").onclick = () => {
      visitDeep(MUD_DEPTH - 1);
      pitch = -0.6;
      toast("Deep trench · Dive down to 250 m", 3);
    };
    $("island").onclick = () => visitIsland();
    $("seagrass").onclick = () => visitHabitat(nearestMeadow(player.x, player.z));
    $("kelp").onclick = () => visitHabitat(nearestForest(player.x, player.z), true);
    $("bloom").onclick = () => {
      travel(4);
      // Open water north-east of the start, clear of the giant boulder.
      gather(bloom, player.x + 3, player.z - 9.5, day === 3);
      toast("Jellyfish bloom · Harmless moon and crystal jellies", 3);
    };
    function visitHabitat({ x, z }, kelp = false) {
      travel(6.2);
      // Arrive near the middle, away from any opening.
      let clear = -1;
      const spot = player.clone();
      for (let k = 0; k < 40; k++) {
        const a = x + 14 * Math.sin(k * 2.4),
          b = z + 14 * Math.cos(k * 2.4);
        const d = caveDistance(a, b);
        if (d <= PASSAGE) continue;
        // The diver faces north after travel. Favor open lanes ahead.
        let score = d;
        if (kelp)
          for (let dx = -1; dx <= 1; dx++)
            for (let dz = 0; dz <= 3; dz++)
              if (!kelpHeight(a + dx, b - dz)) score += 2;
        if (score > clear) {
          clear = score;
          spot.set(a, player.y, b);
        }
      }
      player.copy(spot);
      moveDiver(player, 0, 0, 0);
      // Bring the free swimmers along, so the habitat is not empty.
      const move = new V(player.x, 0, player.z);
      for (const f of school)
        if (f.i !== FROGFISH && f.i !== MANTIS && !isPartner(f.i) && !isAshore(f.i) && !isBottomInvertebrate(f.i))
          for (const p of [f.home, f.position, f.goal]) p.add(move);
    }
    // The same buttons as on a large screen, which has room for them.
    for (const id of ["morph", "sound"])
      $("option-" + id).onclick = () => {
        $(id).click();
        const on = id === "morph" ? morphEnabled : !muted;
        $("option-" + id).setAttribute("aria-pressed", String(on));
      };
    $("option-story").onclick = () => {
      modal.close();
      story();
    };
    $("cycle").onclick = () => {
      cycle = !cycle;
      storage.aquaCycle = cycle ? "on" : "off";
      $("cycle").setAttribute("aria-pressed", String(cycle));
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
// Sharks have a name in the journal, and every other animal has a number.
const journalId = (id) => (isShark(id) ? id : Number(id));
$("book").onclick = () => panel(true);
$("settings").onclick = () => panel(false);
let exhibit = null; // A shark on its journal page.
// The journal passes its own way to travel and the animal to show. Otherwise
// the diver looks at a catch.
function examine(onTeleport = null, id = null) {
  const review = !!onTeleport;
  if (isShark(id)) exhibit = id;
  else if (review) target = id;
  const kind = exhibit ?? school[target].i;
  const completed = !review && kind === goal && goalMethod === "net";
  const reward = completed ? wallet.earn(goalReward(kind)) : 0;
  if (completed) {
    log("goal_completed", { method: "net", animal: nameOf(kind), reward });
    setGoal(null);
    showMoney();
  }
  spin = 0;
  state("examine");
  toastTime = 0;
  flash();
  tone(660, 0.8);
  const { name, latin, rarity, habitat, length, weight, zone, catchable } = journalEntry(kind),
    factor = review ? record[kind]?.factor : 0.84 + Math.random() * 0.27;
  const grams = Math.round(weight * factor ** 3),
    cm = length * factor;
  $("hud").hidden = true;
  const morphCatch = !review && morphEnabled;
  const page = $("examine");
  page.hidden = false;
  const [diet, predators, size] = fieldFacts[latin];
  page.innerHTML = `<section class="catch-notes" aria-label="Catch details" tabindex="0">
    <h3>✦ &nbsp; ${rarity} &nbsp; / &nbsp; ${completed ? "Goal complete! +" + dollars(reward) : review ? "Field journal" : "Your catch"}</h3>
    <h1>${name}</h1><em>${latin}</em>
    ${factor == null
      ? `<div class="row">${zone} · ${catchable ? "Undiscovered" : "Too big to net"}</div>`
      : `<div class="row"><div><h3>${isStar(kind) || kind === URCHIN ? "Span" : "Length"}</h3>${cm.toFixed(1)} cm</div><div><h3>Weight</h3>${grams > 999 ? (grams / 1000).toFixed(2) + " kg" : grams + " g"}</div></div>`}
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
  <footer>${
    review
      ? `<button id="release">Back to journal</button>${morphEnabled ? '<button id="become">Become it</button>' : ""}<button class="primary" id="teleport">Teleport to ${name}</button>`
      : morphCatch
        ? '<button id="release">Become it</button><button class="primary" id="save">Save and become it</button>'
        : '<button id="release">Release</button><button class="primary" id="save">Save to sanctuary</button>'
  }</footer>`;
  function leave(saved) {
    exhibit = null;
    if (!review) {
      const f = school[target];
      f.hp = undefined;
      if (saved) moveToSanctuary(f);
      else {
        // It stays where it was caught. Dangerous animals leave the diver
        // alone for a moment.
        if (isPredator(kind)) {
          stopHunt(f);
          f.cooldown = 12;
        }
        f.touching = true;
      }
      log("animal_caught", {
        animal: nameOf(kind),
        saved,
        first: !record[kind],
        goal: completed,
      });
      record[kind] = { factor, saved: saved || !!record[kind]?.saved };
      account.aquaLog = JSON.stringify(record);
    }
    page.hidden = true;
    $("hud").hidden = false;
    state("idle");
    flash();
    if (review) modal.showModal();
    else if (morphCatch)
      become(
        { fish: school[target], index: target },
        saved,
        completed ? "Goal complete! +" + dollars(reward) + " · " : "",
      );
    else
      toast(
        completed
          ? "Goal complete! · " + name + " · +" + dollars(reward)
          : saved
            ? "Saved to sanctuary"
            : "Released · Recorded in your journal",
      );
  }
  $("release").onclick = () => leave(false);
  if (review) {
    const go = (morph) => () => {
      exhibit = null;
      page.hidden = true;
      $("hud").hidden = false;
      state("idle");
      onTeleport(morph);
    };
    $("teleport").onclick = go(false);
    if (morphEnabled) $("become").onclick = go(true);
  } else $("save").onclick = () => leave(true);
}
function nearest(x = 0, y = 0) {
  let best = Infinity,
    chosen = -1;
  animals.forEach((a, i) => {
    if (
      !a.visible ||
      school[i].meal ||
      school[i].arrival < 0.35 ||
      !inRange(player, a.position, weaponRange())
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
  if (tangled()) return;
  if (stage !== "idle" || modal.open) return;
  if (park) {
    held = true;
    return;
  }
  if (weapon === "gun") {
    pullTrigger();
    return;
  }
  castRange = wallet.range();
  // Keep the sight and collision ray on the exact view used to aim.
  camera.getWorldDirection(ray);
  distance = 0;
  inked = false;
  net.copy(player);
  toastTime = 0;
  state("firing");
  tone(132, 0.18);
}
// One press fires a single bullet, or starts and stops an automatic gun.
function pullTrigger() {
  const gun = gunInSlot();
  if (!trigger && !wallet.ammo[wallet.gun]) {
    toast("No bullets · Buy more in the shop");
    return;
  }
  if (!trigger && refills[wallet.gun] > 0) return;
  trigger = !trigger;
  nextBullet = 0;
  if (gun.round > 1) $("action").lastChild.textContent = fireLabel();
}
function fireGun(dt) {
  for (const id in refills) refills[id] = Math.max(0, refills[id] - dt);
  if (trigger && stage === "idle") {
    const gun = gunInSlot();
    nextBullet -= dt;
    while (trigger && nextBullet <= 0) {
      nextBullet += 1 / gun.bulletsPerSecond;
      wallet.useBullet();
      const left = wallet.ammo[wallet.gun];
      const roundOver = left % gun.round === 0;
      if (roundOver) refills[wallet.gun] = gun.refill;
      if (roundOver || !left || gun.round === 1) trigger = false;
      shootBullet(gun);
    }
    if (!trigger && gun.round > 1)
      $("action").lastChild.textContent = fireLabel();
  }
  showSlots();
}
// Rock and islands stop nets and bullets.
function castLimit(ray, range) {
  return Math.min(
    boulders.netLimit(player, ray, range),
    deepLimit(player, ray, range),
    islandLimit(player, ray, range),
  );
}
// Animals on a surface count as just in front of it.
const onGround = (f) =>
  f.pose || f.shore || isPondAnimal(f.i) || (isBird(f.i) && !f.flying);
// A shot that touches a suckerfish hits it before the host under it.
const lead = (f) => (f.host ? 0.12 * f.host.size : 0);
function shootBullet(gun) {
  camera.getWorldDirection(shotRay);
  tone(gun.round > 1 ? 210 : 120, 0.12);
  let end = castLimit(shotRay, gun.range),
    hit = null,
    index = -1;
  const reach = (f, previous) =>
    hitDistance(
      player,
      shotRay,
      0,
      onGround(f) ? end + 0.6 : end,
      f,
      previous,
      gun.range,
      balance.bulletRadius,
    );
  school.forEach((f, i) => {
    if (!canHit(i)) return;
    // Something on the rock counts as just in front of its surface.
    const d = reach(f) - lead(f);
    if (d < end || (onGround(f) && !hit && d < end + 0.6)) {
      end = Math.min(end, d);
      hit = f;
      index = i;
    }
  });
  const shark = activeShark();
  if (shark) {
    const d = reach({ ...shark, incline: shark.pitch ?? 0 });
    if (d < end) {
      end = d;
      hit = shark;
      index = -1;
    }
  }
  shotEffect(wallet.gun, player.clone().addScaledVector(shotRay, end));
  if (!hit) return;
  const name =
    index < 0
      ? attackerName(hit.sixgill ? SIXGILL : SHARK)
      : species[hit.i][0];
  if (!hurt(hit, gun.damage)) {
    const reaction =
      index >= 0 ? "" : provokeShark(hit) === "attack" ? " · It attacks!" : " · It swims away";
    toast(name + " · " + Math.ceil(hit.hp) + " / " + maxHealth(hit) + " HP" + reaction);
    if (index >= 0) scare(hit);
    return;
  }
  if (index < 0) {
    killShark(travelDistance);
    finishKill(hit.sixgill ? SIXGILL : SHARK, name);
  } else killFish(hit, index, name);
}
function scare(f) {
  f.display = null;
  if (f.chase || f.seabird || f.i === FROGFISH) return;
  if (f.i === MANTIS) {
    f.panic = 1;
    return;
  }
  if (isPartner(f.i) || isJelly(f.i)) return;
  if (f.shore) {
    hideCrab(f);
    return;
  }
  if (isBird(f.i)) startle(f, player);
  else if (isPondAnimal(f.i)) startlePond(f, f.i === FROG, player);
  else if (!isPredator(f.i) && !isBottomInvertebrate(f.i)) flee(f, player);
}
// Reuse the eaten-fish animation and recovery, so a shot animal also keeps
// its slot and comes back later somewhere else.
function killFish(f, i, name) {
  detach(f, i);
  const mouth = f.position.clone();
  // A shot bird drops to the ground or the sea.
  if (isBird(f.i)) mouth.y = Math.max(0, groundAt(mouth.x, mouth.z));
  else mouth.y -= 0.35;
  f.meal = { mouth, elapsed: 0, shot: true };
  finishKill(f.i, name);
}
// End whatever an animal is doing before it leaves the reef.
function detach(f, i) {
  f.display = null;
  letGo(f);
  if (f.dig) leaveSand(f);
  if (hunter === f) {
    stopHunt(f);
    hunter = null;
  }
  if (tracked === i) tracked = -1;
  if (f.chase) release(f);
  f.hp = undefined;
  f.prey = null;
}
function finishKill(id, name) {
  log("animal_shot", { animal: name, gun: wallet.gun });
  if (id !== goal || goalMethod !== "gun") {
    toast("Killed · " + name);
    return;
  }
  const reward = wallet.earn(goalReward(goal, true));
  log("goal_completed", { method: "gun", animal: name, reward });
  setGoal(null);
  showMoney();
  toast("Goal complete! · Shot " + name + " · +" + dollars(reward), 3);
}
// Use the eaten-fish recovery again, without its animation. The slot returns
// later as another animal, somewhere else.
function moveToSanctuary(f) {
  if (f.dig) leaveSand(f);
  f.prey = null;
  tracked = -1;
  f.meal = {
    mouth: f.position.clone(),
    // Shellfish and stars keep their place on a rock, so leave it empty until
    // the diver reaches another one.
    elapsed: f.colony || isPartner(f.i) || f.i === URCHIN ? -Infinity : swallowTime,
    saved: true,
  };
}
function respawn(f) {
  if (f.meal) return;
  if (isPredator(f.i)) delayPredator(f, travelDistance);
  // It comes back with the next pod.
  else if (isJelly(f.i) || inPod(f.i)) f.absent = true;
  // It comes back with the next shark or whale.
  else if (isSucker(f.i)) {
    f.free = false;
    f.absent = true;
  }
  else if (f.seabird) f.position.y = 6;
  else if (f.shore) settleCrab(f, f.island);
  else if (isBird(f.i)) settleBird(f, birdStyle(f), f.island, flock);
  else if (isPondAnimal(f.i)) settleInPond(f, f.island, f.i === FROG);
  else if (f.i === STONEFISH) restOnSand(f, player, yaw, true);
  else if (f.i === MANTIS) {
    f.position.copy(f.home);
    f.hide = 1;
    f.prey = null;
  } else if (isPartner(f.i)) return;
  else if (isBottomInvertebrate(f.i)) {
    f.position.copy(f.home);
    f.hop = null;
    f.clap = 0;
  } else if (isDeep(f.i)) {
    f.position.x = Infinity;
    stayNear(f, player);
  } else placeAhead(f, player, yaw);
  f.panic = 0;
}
function canHit(i) {
  const f = school[i],
    a = animals[i];
  return (
    a.visible &&
    !f.meal &&
    !f.sheltered &&
    (!f.buried || f.i === STONEFISH) &&
    a.userData.mat.opacity >= 0.35
  );
}
// The animal leaves its school slot while the player controls it.
let form = null,
  unseen = 0; // Seconds left in which predators do not notice the player.
// Predators cannot find a small animal in these places.
const inCover = () =>
  player.sunk > 0.1 ? "In the nest" : underCover(player, form.body);
const hidden = () =>
  unseen > 0 || (!!form && (isFeared(form.fish) || !!inCover()));
// Fish are not afraid of one of their own. As an animal, the player seems to be
// far above each of them.
const calmPoint = new V();
const eyes = (f) => (form ? calmPoint.copy(f.position).setY(f.position.y + 12) : player);
// The animal under a point on the screen, given from -1 to 1.
function animalAt(x, y) {
  const aim = new V(x, y, 0.5).unproject(camera).sub(player).normalize();
  let end = castLimit(aim, balance.forms.range),
    found = null;
  const check = (f, index) => {
    const d = -lead(f) + hitDistance(
      player,
      aim,
      0,
      end + (onGround(f) || isCrab(f.i) || shellfish(f.i) ? 0.6 : 0),
      f,
      undefined,
      balance.forms.range,
      0.25,
    );
    if (d >= (found?.distance ?? Infinity)) return;
    found = { fish: f, index, distance: d };
  };
  school.forEach((f, i) => canHit(i) && check(f, i));
  const shark = activeShark();
  if (shark) check({ ...shark, incline: shark.pitch ?? 0 }, -1);
  return found;
}
// "saved" sends it to the sanctuary afterwards. "news" comes first in the message.
function become({ fish: f, index }, saved = false, news = "") {
  leaveForm();
  const shark = index < 0;
  const health = f.hp ?? maxHealth(f);
  form = {
    fish: f,
    index,
    size: clamp(f.size, 0.35, 2.2),
    body: bodyOf(f),
    way: wayOf(f),
    name: shark ? attackerName(f.sixgill ? SIXGILL : SHARK) : species[f.i][0],
    ability: abilityOf(f),
    speeds: speedsOf(f),
    from: f.position.clone(),
    diverHp: hp,
    diverSting: stingStatus,
    saved,
    wait: 0,
    dart: 0,
  };
  // Start where the animal is, at its size.
  player.copy(f.position);
  player.sunk = 0;
  if (usesNest(f) && school.pairs[f.denSlot].center) {
    const { center } = school.pairs[f.denSlot];
    yaw = besideNest(center, player, form.body);
    pitch = -0.4;
  }
  moveAs(form.way, player, new V(), 0, form.body);
  if (shark) killShark(travelDistance);
  else {
    animals[index].visible = false;
    detach(f, index);
    f.absent = false;
    f.meal = { mouth: form.from, elapsed: -Infinity, saved: true, controlled: true };
  }
  // The sting is the diver's, so it waits until the player switches back.
  stingStatus = null;
  setHealth(Math.ceil(health), maxHealth(f));
  log("became_animal", { animal: form.name });
  showForm();
  state("idle");
  flash();
  tone(520, 0.4);
  toast(
    news +
      "Now you are: " +
      form.name +
      (matchMedia(TOUCH).matches
        ? ""
        : " · F " + form.ability.name + " · J switches back") +
      (usesNest(f) ? " · Swim down into the hole to enter the nest" : ""),
    usesNest(f) ? 6 : 4,
  );
}
// Become the diver again. The animal returns to the reef, unless it died.
function leaveForm(died = false) {
  if (!form) return;
  const { fish: f, index, from, diverHp, diverSting, saved, way } = form;
  if (index >= 0) {
    if (saved) moveToSanctuary(f);
    else if (died) {
      f.meal = { mouth: from, elapsed: swallowTime, saved: true };
    } else {
      f.hp = hp < maxHp ? hp : undefined;
      f.meal = null;
      f.panic = 0;
      f.touching = true;
      f.position.copy(from);
      if (isPredator(f.i)) {
        stopHunt(f);
        f.cooldown = 12;
      }
      if (inPod(f.i))
        f.absent = true; // It swims off to find a pod.
      else if (isSucker(f.i)) {
        f.free = false;
        f.absent = true; // It comes back with the next shark or whale.
      } else if (
        way === "swim" &&
        ![STONEFISH, MORAY, OCTOPUS, RAY, FROGFISH].includes(f.i) &&
        !isDeep(f.i) &&
        !isCrab(f.i) &&
        f.i !== MANTIS &&
        !isPartner(f.i) &&
        !shellfish(f.i)
      ) {
        // It swims on from where the player left it.
        f.position.copy(player);
        f.position.x += 2 * sin(yaw);
        f.position.z -= 2 * cos(yaw);
        f.goal?.copy(f.position);
      }
    }
  }
  form = null;
  makeRoom();
  stingStatus = diverSting;
  setHealth(diverHp, MAX_HP);
  showForm();
}
// The submarine does not fit into a nest, a crack or the gap under a rock, so
// it appears above. Over land and water it appears on the surface.
function makeRoom() {
  player.sunk = 0;
  const { x, y, z } = player;
  if (y > 0 || coastDistance(nearestIsland(x, z), x, z) < RIM)
    player.y = surfaceHeight(x, z);
  else if (y > CEILING_Y + 0.8 && y < SAND_Y + 1.2 && caveDistance(x, z) > PASSAGE)
    player.y = SAND_Y + 1.2;
  moveDiver(player, 0, 0, 0);
}
function switchBack() {
  if (tangled()) return;
  if (!form || stage !== "idle" || modal.open) return;
  becomeDiver();
}
function becomeDiver() {
  leaveForm();
  unseen = Math.max(unseen, balance.forms.recover);
  flash();
  tone(330, 0.4);
  toast("You are the diver again");
}
function showForm() {
  $("switch-back").hidden = $("ability").hidden = !form;
  $("ability").lastElementChild.textContent = form?.ability.name ?? "";
  $("ability").disabled = false;
  $("place").textContent = placeText();
}
function hideFromPredators(seconds) {
  unseen = seconds;
  if (hunter) stopHunt(hunter);
  hunter = null;
}
function useAbility() {
  if (tangled()) return;
  if (!form || form.wait > 0 || stage !== "idle" || modal.open) return;
  const { kind, name, damage } = form.ability;
  const { wait, hideTime, dart } = balance.forms;
  if (kind === "punch") {
    if (park) return toast("Everyone is a friend in the sanctuary");
    const ahead = camera.getWorldDirection(new V());
    const prey = targetsWithin(1.5).find(({ f, d }) =>
      smallFish(f) && f.position.clone().sub(player).dot(ahead) > .75*d);
    if (!prey) return toast("Aim at a small fish within 1.5 m");
    strike(prey, damage, false);
    toast("Punched " + animalName(prey) + " · " + damage + " damage");
  } else if (kind === "bite") bite(damage);
  else if (kind === "sting") sting(name, damage);
  else if (kind === "sonar") scan();
  else if (kind === "dart") form.dart = dart.seconds;
  else {
    if (kind === "ink") sprayInk(player.clone().add(new V(0, -0.5, 0)));
    if (kind === "flash") flash();
    hideFromPredators(hideTime);
    toast(name + " · Predators lose you for " + hideTime + " s");
  }
  tone(kind === "sonar" ? 700 : 240, 0.3);
  form.wait = wait;
  $("ability").disabled = true;
}
$("ability").onclick = useAbility;
$("switch-back").onclick = switchBack;
function showMorph() {
  $("morph").setAttribute("aria-pressed", String(morphEnabled));
  $("morph").lastElementChild.textContent = morphEnabled ? "On" : "Off";
}
showMorph();
$("morph").onclick = () => {
  if (tangled()) return;
  // A catch belongs to the account that fired the net.
  if (stage !== "idle") return toast("Wait for the net to return");
  if (form) becomeDiver();
  morphEnabled = !morphEnabled;
  storage.aquaMorph = morphEnabled ? "on" : "off";
  loadAccount();
  log("morph_switched");
  if (!wallet.gun) weapon = "net";
  state("idle");
  showMorph();
  showMoney();
  showGoal();
  toast("Morph " + (morphEnabled ? "on" : "off") + " account · " + dollars(wallet.money), 3);
};
// Animals that a bite or sting can reach, nearest first.
function targetsWithin(range) {
  const list = [];
  school.forEach((f, index) => canHit(index) && list.push({ f, index }));
  const shark = activeShark();
  if (shark) list.push({ f: shark, index: -1 });
  for (const item of list) item.d = item.f.position.distanceTo(player);
  return list.filter(({ d }) => d < range).sort((a, b) => a.d - b.d);
}
// Returns true when the animal dies.
function strike({ f, index }, damage, eaten) {
  if (!hurt(f, damage)) {
    if (index >= 0) scare(f);
    return false;
  }
  if (index < 0) killShark(travelDistance);
  else {
    detach(f, index);
    const mouth = eaten ? player : f.position.clone();
    f.meal = { mouth, elapsed: 0, shot: true };
  }
  return true;
}
const animalName = ({ f, index }) =>
  index < 0 ? attackerName(f.sixgill ? SIXGILL : SHARK) : species[f.i][0];
function bite(damage) {
  if (park) return toast("Everyone is a friend in the sanctuary");
  const ahead = camera.getWorldDirection(new V());
  const prey = targetsWithin(balance.forms.reach + form.size / 2).find(
    ({ f, d }) => f.position.clone().sub(player).dot(ahead) > 0.6 * d,
  );
  if (!prey) return toast("Nothing to bite · Get closer");
  const name = animalName(prey);
  if (strike(prey, damage, true)) {
    setHealth(hp + balance.forms.meal);
    toast("You ate " + name + " · +" + balance.forms.meal + " HP");
  } else
    toast(
      name + " · " + Math.ceil(prey.f.hp) + " / " + maxHealth(prey.f) + " HP",
    );
}
function sting(name, damage) {
  if (park) return toast("Everyone is a friend in the sanctuary");
  const hit = targetsWithin(balance.forms.stingRadius);
  for (const animal of hit) strike(animal, damage, false);
  toast(
    hit.length
      ? name +
          " · Hit " +
          hit.length +
          (hit.length > 1 ? " animals" : " animal")
      : name + " · Nothing close enough",
  );
}
// Every move of the player goes through here, as the diver or as an animal.
function movePlayer(step, dt = 0) {
  if (form)
    moveAs(form.way, player, step, dt, form.body, usesNest(form.fish) ? school.pairs : []);
  else moveDiver(player, step.x, step.y, step.z);
}
// Player is the animal's eye position, shared by the camera, aim and abilities.
function moveForm(dt, inspect) {
  unseen = Math.max(0, unseen - dt);
  if (!form) return;
  form.dart = Math.max(0, form.dart - dt);
  if (form.wait > 0 && (form.wait -= dt) <= 0) $("ability").disabled = false;
  if (inspect) return;
  // Shells and jellies get a new place while the player travels.
  form.fish.meal ??= { mouth: form.from, elapsed: -Infinity, saved: true, controlled: true };
  form.fish.position.copy(player);
  form.fish.heading = -yaw - PI / 2;
}
window.oncontextmenu = (e) => {
  e.preventDefault();
  if (tangled() || e.target !== canvas || stage !== "idle" || modal.open) return;
  pointer = null;
  held = false;
  if (!morphEnabled) return toast("Turn Morph on to become an animal");
  const found = animalAt(
    (2 * e.clientX) / innerWidth - 1,
    1 - (2 * e.clientY) / innerHeight,
  );
  if (!found) return toast("Right-click an animal to become it");
  become(found);
};
// The finger or mouse that looks around, and the one that holds the button to
// swim in the sanctuary. Other fingers can use the swim pad meanwhile.
let pointer = null,
  holder = null;
canvas.onpointerdown = (e) => {
  // Other buttons, and Control-click on a Mac, open the context menu.
  if (e.button || e.ctrlKey || pointer) return;
  pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, stage };
  if (park && stage === "idle") {
    held = true;
    holder = e.pointerId;
  }
};
window.onpointermove = (e) => {
  if (e.pointerId !== pointer?.id) return;
  let dx = e.clientX - pointer.x,
    dy = e.clientY - pointer.y;
  // A tap with a finger is less steady than a click.
  const still = e.pointerType === "touch" ? 10 : 4;
  if (!pointer.moved && Math.abs(dx) + Math.abs(dy) < still) return;
  pointer = { id: pointer.id, x: e.clientX, y: e.clientY, moved: true };
  if (stage === "examine") spin = clamp(spin + dx * 0.006, -0.96, 0.96);
  else if (stage === "idle") {
    yaw -= dx * 0.003;
    pitch = clamp(pitch + dy * 0.002, -0.67, 0.67);
  }
};
window.onpointerup = (e) => {
  if (e.pointerId === holder) held = false;
  if (e.pointerId !== pointer?.id) return;
  if (
    pointer.stage === stage &&
    !pointer.moved &&
    !park &&
    stage === "idle"
  ) {
    press();
  }
  pointer = null;
};
$("action").onpointerdown = (e) => {
  holder = e.pointerId;
  press();
};
$("boost").onpointerdown = (e) => {
  if (danger && stage !== "idle") state("idle");
  boosting = true;
  e.currentTarget.setPointerCapture(e.pointerId);
};
$("boost").onlostpointercapture = () => (boosting = false);
window.onpointercancel = (e) => {
  if (e.pointerId === holder) held = false;
  if (e.pointerId === pointer?.id) pointer = null;
};
// Hold a swim button on a touch screen. The thumb can slide between them.
let padMode = null;
function setPad(mode) {
  if (mode === padMode) return;
  padMode = mode;
  for (const el of $("swim-pad").children)
    el.classList.toggle("active", el.dataset.swim === mode);
  if (mode === "fast" && danger && stage !== "idle") state("idle");
}
$("swim-pad").onpointerdown = (e) => {
  const button = e.target.closest("[data-swim]");
  if (!button) return;
  $("swim-pad").setPointerCapture(e.pointerId);
  setPad(button.dataset.swim);
};
$("swim-pad").onpointermove = (e) => {
  if (!padMode) return;
  const under = document
    .elementFromPoint(e.clientX, e.clientY)
    ?.closest("[data-swim]");
  if (under) setPad(under.dataset.swim);
};
$("swim-pad").onlostpointercapture = () => setPad(null);
window.onblur = () => {
  keys.clear();
  boosting = false;
  setPad(null);
  pointer = null;
  held = false;
  if (trigger) state("idle");
};
window.onkeydown = (e) => {
  if (modal.open || e.repeat) return;
  keys.add(e.code);
  if (danger && stage !== "idle" && e.code.startsWith("Shift")) {
    state("idle");
    boosting = true;
  }
  // Keep the page around the game from scrolling.
  if (e.code.startsWith("Arrow")) e.preventDefault();
  if (e.code === "Space") {
    e.preventDefault();
    press();
  }
  if (e.code === "KeyQ") scan();
  if (e.code === "KeyF") useAbility();
  if (e.code === "KeyB") leaveSanctuary();
  if (e.code === "KeyJ") form ? switchBack() : panel(true);
  if (e.code === "KeyP") shop();
  if (e.code === "KeyI") story();
  if (e.code === "Digit1") choose("net");
  if (e.code === "Digit2") choose("gun");
  if (e.code === "Escape" && stage !== "examine") panel(false);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code.startsWith("Shift")) boosting = false;
  if (e.code === "Space") held = false;
};
let scrollDive = 0; // Keep sinking for a moment after scrolling down.
window.onwheel = (e) => {
  if (tangled()) return;
  if (modal.open || stage !== "idle") return;
  if (e.deltaY > 0 && isAbove() && !form) scrollDive = t + 0.5;
  else movePlayer(new V(0, -e.deltaY * (form ? 0.013 * Math.min(1, form.body / 0.3) : 0.013), 0));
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
function pointToIsland() {
  const { x, z } = nearestIsland(player.x, player.z);
  const away = Math.hypot(x - player.x, z - player.z) - SHORE;
  const sign = $("isle");
  sign.hidden = away < 1 || player.y < SAND_Y;
  if (sign.hidden) return;
  const turn = Math.atan2(x - player.x, player.z - z) - yaw;
  sign.firstElementChild.style.transform = "rotate(" + turn + "rad)";
  sign.lastElementChild.textContent = "Island " + Math.round(away) + " m";
}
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
  // A kelp forest is a green area under the rings and dots.
  if (insideForest(player.x, player.z) > -LINE_METRES && player.y > SAND_Y) {
    const forest = nearestForest(player.x, player.z),
      side = balance.kelp.size * RADAR_SCALE;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, 146, 0, 2 * PI);
    ctx.clip();
    ctx.rotate(-yaw);
    ctx.fillStyle = "#2fc94f80";
    ctx.fillRect(
      (forest.x - player.x) * RADAR_SCALE - side / 2,
      (forest.z - player.z) * RADAR_SCALE - side / 2,
      side,
      side,
    );
    ctx.restore();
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
    if (!a.visible) continue;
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
      a.userData.predator ? 9 : a.userData.big ? 13 : ping ? 7 : 5,
      true,
    );
    ctx.shadowBlur = 0;
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 146, 0, 2 * PI);
  ctx.clip();
  ctx.rotate(-yaw);
  ctx.lineWidth = 4;
  // Below 50 m, blue lines show the edges of the deep trenches. Near the bottom
  // they matter more than the yellow outlines of the way back up.
  const bottom = player.y < MUD_Y + 20;
  ctx.strokeStyle = "#4db2ff";
  if (player.y < -50)
    for (const edge of trenchEdges(player.x, player.z, LINE_METRES + 4)) {
      ctx.beginPath();
      for (const [x, z] of edge)
        ctx.lineTo((x - player.x) * RADAR_SCALE, (z - player.z) * RADAR_SCALE);
      ctx.stroke();
    }
  ctx.strokeStyle = "#ffda77";
  for (const c of bottom ? [] : nearbyOpenings(player.x, player.z)) {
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
  if (tangled()) return;
  const k = (key) => +keys.has("Key" + key);
  const darting = !!form?.dart;
  const fast = boosting || padMode === "fast";
  const forward =
    darting || fast || padMode === "swim" || k("W") || (park && held);
  const sprint =
    forward &&
    (darting || fast || keys.has("ShiftLeft") || keys.has("ShiftRight"));
  const speeds = form?.speeds ?? { swim: 2.6, sprint: 10 };
  // Take it slowly around the narrow opening of a nest.
  const limit =
    form && usesNest(form.fish) && nearNest(player, school.pairs)
      ? balance.forms.nestSpeed
      : Infinity;
  const fastest = speeds.sprint * (darting ? balance.forms.dart.boost : 1);
  // Only the submarine drives on the surface. Animals move in every direction.
  const above = isAbove() && !form;
  const up = k("E") || +(padMode === "up"),
    down = k("C") || +(padMode === "down");
  const step = new V(k("D") - k("A"), 0, k("S") - Number(forward));
  // Drive level at the surface. Over open water, looking down while moving
  // forward dives, and so does C or the scroll wheel.
  const canDive = above && groundAt(player.x, player.z) < -0.5;
  const dive =
    canDive && (down || t < scrollDive || (forward && pitch < -0.2));
  if ((above && !dive) || (form && isLevel(form.way))) step.applyAxisAngle(new V(0, 1, 0), -yaw);
  else step.applyEuler(camera.rotation);
  step.y += up - down;
  if (dive) step.y = Math.min(step.y, -1);
  swimSpeed = T.MathUtils.damp(
    swimSpeed,
    step.lengthSq() ? Math.min(limit, sprint ? fastest : speeds.swim) : 0,
    8,
    dt,
  );
  step.normalize().multiplyScalar(swimSpeed * dt);
  const { x, z } = player;
  movePlayer(step, dt);
  if (above && !dive) moveDiver(player, 0, 3 * dt, 0);
  if (!park && (!above || isAfloat())) jellyRoute.metres += Math.hypot(player.x - x, player.z - z);
  if (forward) travelDistance += Math.hypot(player.x - x, player.z - z);
  $("boost").classList.toggle("active", !!sprint);
  $("pace").textContent =
    swimSpeed > 0.2 ? swimSpeed.toFixed(1) + " m/s" : "Fast swim";
  $("place").textContent = placeText();
}
const swimView = new T.Frustum();
const viewProjection = new T.Matrix4();
function wildlife(inspect, dt, still) {
  swimView.setFromProjectionMatrix(
    viewProjection.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    ),
  );
  let attacker = null;
  const above = isAbove() && !inspect,
    afloat = above && isAfloat(),
    island = nearestIsland(player.x, player.z);
  // Horseshoe crabs live on submerged sand and can be seen from either side
  // of the waterline. Keep them within the island terrain's draw range.
  const nearShore =
    player.y > SAND_Y &&
    Math.hypot(player.x - island.x, player.z - island.z) < UNDERWATER_ISLAND_RANGE;
  if (!inspect && !above && player.y > SAND_Y) {
    const threats = [school[MORAY], school[OCTOPUS], school[BARRACUDA], school[VIPERFISH], activeShark()]
      .filter(f => f && !f.meal && !f.sheltered && !f.unlock && !f.absent)
      .map(f => f.position);
    updatePairs(school.pairs, player, dt, threats, park, record, !!form);
    for (const pair of park ? [] : school.pairs) {
      if (!pair.center || pair.center.distanceTo(player) > 14) continue;
      const hit = snapAtPrey(pair, school, dt);
      if (!hit) continue;
      detach(hit, school.indexOf(hit));
      if (pair.center.distanceTo(player) > 10) continue;
      tone(1500, 0.06);
      if (toastTime <= 0)
        toast("Pistol shrimp snapped its claw and killed " + species[hit.i][0]);
    }
  }
  dens.forEach((den,k)=>{
    const pair=school.pairs[k];
    den.visible=!!pair.center && !inspect && !above && player.y>SAND_Y &&
      pair.center.distanceTo(player)<14 && (!park || !!record[pair.shrimp.i] || !!record[pair.goby.i]);
    if(!den.visible) denCenters[k].set(1e6,1e6);
    else {
      denCenters[k].set(pair.center.x,pair.center.z);
      den.position.copy(pair.center);
      den.userData.animate(pair, !park || !!record[pair.shrimp.i]);
      // The eyes get used to the dark inside.
      den.userData.mat.color.setScalar(form && player.sunk > 0.1 ? 4 : 1);
    }
  });
  for (const [k, f] of school.mantis.entries()) {
    const rock = crevices[k];
    rock.visible = !inspect && !above && player.y > SAND_Y && (!park || !!record[MANTIS]);
    if (!rock.visible) continue;
    const hit = moveMantis(f, school, player, dt, park, !!form);
    rock.visible = !f.absent && f.home.distanceTo(player) < 15;
    rock.position.set(f.home.x, SAND_Y, f.home.z);
    if (hit?.meal) detach(hit, school.indexOf(hit));
    if (hit && player.distanceTo(f.position) < 10) {
      tone(170, 0.09);
      if (toastTime <= 0) toast("Mantis shrimp punched " + species[hit.i][0]);
    }
  }
  if (!inspect) {
    const war = school[MANOWAR];
    for (const f of snareFish(war, school, dt, !park)) {
      detach(f, school.indexOf(f));
      if (toastTime <= 0 && f.position.distanceTo(player) < 16)
        toast("Man o’ war caught " + species[f.i][0]);
    }
  }
  if (!inspect) {
    const eaten = moveBloom(bloom, player, yaw, jellyRoute, dt, day === 3, !park, !!form);
    if (eaten) detach(eaten, school.indexOf(eaten));
  }
  bloomLife.visible = bloom.here && !inspect && !above && player.y > SAND_Y;
  if (bloomLife.visible) {
    bloomLife.userData.update(bloom, t);
    moveStreams(t);
  }
  const sites = park || inspect ? [] : nearbyUrchins(player);
  animals.forEach((a, i) => {
    const f = school[i];
    if (isJelly(f.i) && f.bloom === undefined && !inspect && !(stage === "capture" && i === target))
      drift(f, player, yaw, t, jellyRoute, park);
    if (
      f.i === URCHIN &&
      f !== form?.fish &&
      !inspect &&
      !park &&
      !(target === i && stage === "capture")
    ) {
      const site = sites[f.urchinSlot];
      if (f.site !== site) {
        f.site = site;
        f.meal = null;
        f.hp = undefined;
      }
      f.absent = !site;
      if (
        !site ||
        Math.hypot(site.plant[0] - player.x, site.plant[1] - player.z) > LINE_METRES
      ) {
        a.visible = false;
        return;
      }
      cling(f, site, t, player);
    }
    covers[i]?.(f, false);
    heal(f, dt);
    if (a.userData.inShade) {
      a.userData.mat.color.setScalar(1);
      a.userData.inShade = false;
    }
    if (f === form?.fish && !inspect) {
      a.visible = false;
      return;
    }
    // Nobody near the reef can see the deep trenches.
    const deepHere = isDeep(f.i) && !park && !inspect;
    if (deepHere && !seesDeep(player) && !(i === target && stage === "capture")) {
      a.visible = false;
      return;
    }
    const shoreVisible = above || (f.i === HORSESHOE_CRAB && nearShore);
    if (f.meal && !inspect) {
      if (f.dig) leaveSand(f);
      if (f.chase) release(f);
      if (digest(f, dt)) {
        respawn(f);
      } else {
        const { elapsed, mouth, by, shot, saved } = f.meal;
        a.visible =
          !saved &&
          elapsed < swallowTime &&
          (f.shore ? shoreVisible : isPondAnimal(f.i) ? above : above === mouth.y > 0);
        if (a.visible) {
          if (
            !shot &&
            elapsed === dt &&
            toastTime <= 0 &&
            player.distanceTo(mouth) < 16
          )
            toast(by + " ate " + species[f.i][0], 1.9);
          const u = T.MathUtils.smoothstep(elapsed, 0, swallowTime);
          a.position.lerpVectors(f.position, mouth, u);
          a.scale.setScalar(f.size * (1 - u));
          if (a.userData.shadow) a.userData.shadow.visible = false;
        }
        return;
      }
    }
    if (isSucker(f.i)) a.userData.mat.opacity = 1;
    if (f.host && !inspect) {
      const host = suckers.models[f.i === WHALESUCKER ? "whale" : f.host.sixgill ? "sixgill" : "shark"];
      a.visible = host.visible;
      a.position.copy(f.position);
      a.quaternion.copy(f.grip);
      a.scale.setScalar(f.size);
      a.userData.mat.opacity = host.userData.mat?.opacity ?? 1;
      a.userData.speed.value = f.sliding ? 9 : 3 + 2 * (f.host.speed ?? 0);
      // The host already has a sonar dot.
      a.userData.follower = f.rider > 0;
      return;
    }
    if (f.snare && !inspect) {
      a.visible = !above && f.position.distanceTo(player) < LINE_METRES;
      a.scale.setScalar(f.size);
      pose(a, f);
      a.userData.speed.value = 12;
      return;
    }
    if ((f.chase || f.seabird) && !inspect) {
      const caught = i === target && stage === "capture";
      a.visible =
        caught ||
        (f.chase &&
          above === f.position.y > 0 &&
          f.position.distanceTo(player) < 70 &&
          (above || player.y > SAND_Y));
      if (!a.visible) return;
      a.scale.setScalar(f.size);
      if (!caught) {
        a.position.copy(f.position);
        a.rotation.set(0, f.heading, -f.incline, "YXZ");
      }
      const { setFlight, setWings, beat, speed, mat } = a.userData;
      if (f.seabird) {
        // Wings stay half folded while the bird stoops.
        setFlight(true, f.dive ? 0.12 : beat < 3 ? 0.35 : 0.8);
        speed.value = beat;
      } else {
        // Wings open on take-off and fold again before the fish swims.
        setWings?.(T.MathUtils.smoothstep(f.position.y, 0, 0.3));
        speed.value = f.position.y > 0 && setWings ? 1 : 11;
        mat.opacity = 1;
      }
      return;
    }
    a.userData.setWings?.(inspect ? 1 : 0);
    if (isBird(f.i)) {
      const caught = i === target && stage === "capture";
      a.visible = inspect
        ? target === i && !exhibit
        : caught || (above && (!park || !!record[f.i]));
      if (a.visible) showBird(a, f, dt, island, inspect, caught, tracked === i);
      return;
    }
    const oldX = f.position.x,
      oldZ = f.position.z;
    if (f.shore && !inspect) {
      const caught = i === target && stage === "capture";
      a.visible = caught || (shoreVisible && (!park || !!record[f.i]));
      if (!a.visible || caught) return;
      moveCrab(f, dt, eyes(f), island, tracked === i);
      if (isCrab(f.i)) stepCrab(a, f, oldX, oldZ, dt);
      a.visible = !f.sheltered;
      a.scale.setScalar(f.size);
      pose(a, f);
      a.userData.mat.opacity = 1;
      if (a.userData.shadow) a.userData.shadow.visible = true;
      return;
    }
    if (isPondAnimal(f.i) && !inspect) {
      const caught = i === target && stage === "capture";
      a.visible = caught || (above && island.pond && (!park || !!record[f.i]));
      if (!a.visible || caught) return;
      movePond(f, dt, eyes(f), island, f.i === FROG, tracked === i);
      a.scale.setScalar(f.size);
      pose(a, f);
      if (f.i === TADPOLE) a.userData.speed.value = 4 + 14 * f.speed;
      return;
    }
    // One sonar dot stands for a whole school or colony.
    a.userData.follower =
      f.leader !== undefined || f.colony?.member > 0 || f.bloom > 0;
    a.userData.predator = isPredator(f.i) && !park;
    a.userData.hazard = hazards[f.i] && !park;
    const caught = i === target && stage === "capture";
    // Travelling between the day and night depths replaces normal swimming.
    f.trek =
      !park && !inspect && !caught && tracked !== i && !f.held && !f.unlock &&
      riseAndSink(f, day === 3, dt, player, a.visible, !!form);
    if (deepHere && !caught && tracked !== i) stayNear(f, player);
    const ready = !f.unlock || travelDistance >= f.unlock;
    if (ready && f.unlock) {
      if (f.i === STONEFISH) {
        restOnSand(f, player, yaw, true);
      } else if (!a.userData.follower) placeAhead(f, player, yaw);
      f.touching = false;
      f.unlock = 0;
    }
    a.visible = inspect
      ? target === i && !exhibit
      : // Dolphins and whales can be seen from above while they breathe.
        (!above || f.i === MANOWAR || (afloat && isPredator(f.i)) || (inPod(f.i) && f.position.y > -0.11 * f.size - 0.2)) &&
        ready &&
        (!f.absent || (i === target && stage === "capture")) &&
        (park ||
          player.y > SAND_Y ||
          f.home.y < CEILING_Y ||
          f.trek ||
          (i === target && stage === "capture")) &&
        (park
          ? !!record[f.i]
          : Math.abs(f.position.y - player.y) <
            // Keep long depth trips moving beyond the usual 6 m cutoff.
            (f.trek
              ? LINE_METRES
              : inPod(f.i) || f.i === BARRACUDA
              ? 12
              : f.i >= FIRST_NEW
                ? // Abyss fish keep their long range at night, when they live higher.
                  habitatDepth(f.i) > 40 && player.y < SAND_Y ? 24 : 6
                : f.i === 7
                  ? 13
                  : 11));
    if (hunter === f && (!a.visible || park || inspect || caught)) {
      if (caught) stopHunt(f);
      else if (f.i === BARRACUDA) loseInterest(f, player);
      else delayPredator(f, travelDistance);
      hunter = null;
    }
    if (!a.visible) {
      f.touching = false;
      return;
    }
    a.scale.setScalar(park && f.i === 7 ? 2.3 : f.size * (f.fade ?? 1));
    if (isJelly(f.i)) {
      if (caught && !inspect) return;
      if (inspect) {
        const narrow = innerWidth <= 650;
        const long = !!hazards[f.i];
        const scale = Math.min(narrow ? 0.8 * camera.aspect : 0.52 * camera.aspect,
          long ? (narrow ? 0.16 : 0.38) : (narrow ? 0.32 : 0.72));
        a.scale.setScalar(scale);
        a.position.set(narrow ? 0 : 0.195 * camera.aspect,
          (narrow ? 0.278 : 0) + scale * (long ? 0.66 : 0.09), -1);
        a.rotation.set(long ? 0.05 : 0.36, spin + 0.32, 0);
      } else {
        a.position.copy(f.position);
        a.rotation.set(0, f.heading, f.lean ?? 0);
      }
      a.userData.animate(t, inspect ? null : f);
      return;
    }
    if (f.i === MANTIS && !inspect) {
      if (caught) return;
      a.visible = !f.sheltered && crevices[f.rockSlot].visible;
      pose(a, f);
      a.userData.animate(t, f);
      return;
    }
    if (isPartner(f.i) && !inspect) {
      if (caught) {
        if (f.snap) a.userData.animate(t, f);
        return;
      }
      if (f.sheltered || !dens[f.denSlot].visible) {
        a.visible = false;
        return;
      }
      pose(a, f);
      // Daylight fades inside the tunnel.
      a.userData.mat.color.setScalar(0.1 + 0.9 * f.shade);
      a.userData.inShade = true;
      const guard = school.pairs[f.denSlot].lookout;
      a.userData.animate(t, f, guard && !guard.sheltered ? guard : null);
      return;
    }
    if (f.i === FROGFISH && !inspect) {
      if (!caught) {
        // Recycle only after the old coral has disappeared into the fog.
        if (Math.hypot(f.position.x - player.x, f.position.z - player.z) > 21)
          placeAhead(f, player, yaw);
        if (!f.perch || player.y <= -8) {
          a.visible = false;
          return;
        }
        crawlOnCoral(f, dt);
      }
      pose(a, f);
      a.userData.speed.value = f.speed * 5;
      return;
    }
    if (isBottomInvertebrate(f.i)) {
      if (!inspect && !caught) {
        if (f.pose || f.i === URCHIN) f.speed = 0;
        else if (isBivalve(f.i)) moveBivalve(f, dt, eyes(f));
        else creep(f, dt);
      }
      a.position.copy(f.position);
      a.rotation.set(0, 0, 0);
      if (f.pose && !inspect) a.quaternion.copy(f.pose);
      a.userData.setFine?.(inspect);
      if (f.pose) {
        // Mussels and barnacles hold on to their rock.
      } else if (isSnail(f.i)) {
        a.userData.crawl(t);
        // Face the tangent of the figure-eight path followed by creep().
        const phase = f.trail ?? 0;
        a.rotation.y = -Math.atan2(0.9 * cos(2 * phase), cos(phase));
      } else if (isBivalve(f.i)) {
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
        a.rotation.set(
          isSnail(f.i) ? 0.25 : f.i === BARNACLE ? 0.6 : 1.23,
          spin + 0.1 * sin(t * 0.65),
          0,
        );
        if (isSnail(f.i)) {
          a.scale.multiplyScalar(0.84);
          a.position.y -= 0.26 * a.scale.y;
        }
      }
      return;
    }
    const chased = school[MORAY].prey === f || school[OCTOPUS].prey === f;
    if (chased) f.display = null;
    // Claws are down in the journal.
    if (inspect && isCrab(f.i)) a.userData.walk(0, 1, t);
    if (!inspect && !caught && isLobster(f.i)) relaxLobster(f, eyes(f), still);
    const escaping =
      !inspect &&
      !caught &&
      (isCrab(f.i)
        ? reactCrab(f, dt, eyes(f))
        : isLobster(f.i) &&
          reactToDanger(f, dt, [
            ...(f.diverStill || form ? [] : [player]),
            ...[MORAY, OCTOPUS]
              .filter((id) => animals[id].visible && !school[id].sheltered)
              .map((id) => school[id].position),
          ]));
    const seekingCover =
      !inspect &&
      !escaping &&
      !caught &&
      !f.dig &&
      f.reaction !== "burrow" &&
      f.i !== PRAWN &&
      (isCrab(f.i) || shellfish(f.i)) &&
      takeCover(f, dt, eyes(f), chased, school);
    const digging =
      !inspect &&
      !caught &&
      !escaping &&
      !seekingCover &&
      burrow(f, dt, eyes(f), chased);
    if (isCrab(f.i)) {
      if (a.userData.shadow) a.userData.shadow.visible = !inspect && !caught;
      if (!inspect && !caught && !escaping && !seekingCover && !digging)
        crawl(f, dt, player, yaw, tracked === i);
    }
    if (!inspect) {
      const inCrack = !caught && !digging && hideInCrack(f, eyes(f), school, dt);
      if (!caught && !digging && !inCrack) {
        if (f.i === MORAY || f.i === OCTOPUS) {
          const canHunt = !park && tracked !== i && f.arrival >= 0.9;
          if (f.i === MORAY && !park && tracked !== i) {
            moveMoray(f, school, player, dt, canHunt);
          } else if (!canHunt || !hunt(f, school, dt)) {
            moveFish(f, dt, player, yaw, swimSpeed, true, swimView);
            if (!park)
              f.position.y =
                f.i === OCTOPUS ? -7.74 : Math.max(-7.8, f.position.y);
          }
        } else if (f.i === YELLOWFIN) {
          if (!park) scatter(f, flee);
          const canHunt =
            !park && !f.held && !f.panic && !f.wary && f.arrival >= 0.9;
          if (!canHunt) f.prey = null;
          if (!canHunt || !hunt(f, school, dt))
            moveFish(f, dt, player, yaw, swimSpeed, park || !!form, swimView);
        } else if (f.i === STONEFISH) restOnSand(f, player, yaw);
        else if (isGrounded(f.i)) {
          moveOnMud(f, dt, eyes(f), park);
          a.userData.walk.value = clamp(8 * f.speed, 0, 1);
        }
        else if (hazards[f.i]) {
          if (!f.trek) moveFish(f, dt, player, yaw, swimSpeed, true, swimView);
        } else if (shellfish(f.i)) {
          if (!seekingCover && !escaping)
            forage(
              f,
              dt,
              player,
              yaw,
              t,
              i,
              park || !!form,
              tracked === i,
              animals[MORAY].visible ? school[MORAY] : null,
            );
        } else if (!isCrab(f.i) && f.i !== SAILFISH && !inPod(f.i)) {
          let attack = null;
          if (
            a.userData.predator &&
            (!hunter || hunter === f) &&
            !hidden() &&
            f.arrival >= 0.35
          ) {
            if (stage === "firing") {
              f.beforeCharge ??= new V();
              f.beforeCharge.copy(f.position);
            }
            const chasing = hunter === f;
            const spares =
              !!form &&
              f.i === BARRACUDA &&
              sparesForm(form, f, f.position.distanceTo(player), dt);
            if (spares && f.alert) loseInterest(f, player);
            // From "eyes", an animal is too far away to notice.
            attack = pursue(f, spares ? eyes(f) : exposedPoint(), dt);
            // Fish stay below the waves while they attack a floating diver.
            f.position.y = Math.min(f.position.y, -0.15 * f.size);
            // The barracuda stays when a chase ends, until it is out of sight.
            const gone =
              f.i === BARRACUDA
                ? outOfSight(f, player, swimView)
                : chasing || leftBehind(f, player, yaw, swimSpeed);
            if (!attack && gone) {
              delayPredator(f, travelDistance);
              hunter = null;
              a.visible = false;
              return;
            }
            hunter = attack ? f : null;
          }
          if (attack) {
            f.prey = null;
            if (attack === "hit") attacker = f;
          } else {
            if (!park) scatter(f, flee);
            const canHunt =
              f.i === BARRACUDA && !park && !f.held && !f.panic && !f.wary && f.arrival >= 0.9;
            const hunting = canHunt && hunt(f, school, dt);
            if (a.userData.follower)
              swimInSchool(f, school[f.leader], t, dt, player, swimSpeed, park || !!form);
            else if (!f.trek && !hunting)
              moveFish(f, dt, player, yaw, swimSpeed, park || !!form, swimView);
            if (deepHere) keepInTrench(f);
          }
        }
      }
      const shelter =
        f.i === MORAY ? f.refuge?.goal : inCrack && f.crack?.inside;
      if (!caught && shelter) {
        const depth = f.position.distanceTo(shelter);
        if (depth < 1.6) {
          if (f.i === MORAY) {
            const fade = ledgeFade(player.distanceTo(shelter));
            a.scale.multiplyScalar(T.MathUtils.lerp(fade, 1, depth / 1.6));
            if (!fade && depth < 0.01) a.visible = false;
          }
          a.userData.mat.color.setScalar(
            0.14 + 0.86 * T.MathUtils.smoothstep(depth, 0, 1.6),
          );
          a.userData.inShade = true;
        }
      }
      if (!caught && !seekingCover && !isWhale(f.i)) skirtRock(f);
      if (isCrab(f.i) && !caught) stepCrab(a, f, oldX, oldZ, dt);
      if (!caught && !park && f.i === MAHI) turnFromKelp(f, player);
      if (!caught && a.userData.predator && f.i === BARRACUDA && f.arrival >= 0.35) {
        if (stayOutOfKelp(f, player) && hunter === f) hunter = null;
      } else if (!caught && a.userData.predator && kelpBlocks(f, player)) {
        if (hunter === f) hunter = null;
        delayPredator(f, travelDistance);
        a.visible = false;
        return;
      }
      pose(a, f);
      if (
        !caught &&
        (isCrab(f.i) || shellfish(f.i)) &&
        caveDistance(a.position.x, a.position.z) < MOUTH + 0.25
      )
        a.visible = false;
    }
    if (shellfish(f.i)) {
      const { shadow, stride, flex, speed } = a.userData;
      const shrimp = f.i === SHRIMP || f.i === PRAWN;
      if (f.i === PRAWN) {
        if (!inspect && !caught && !f.arrival) a.visible = false;
        a.userData.mat.color.setScalar(!inspect && f.sheltered ? 0.54 : 1);
      }
      // On a wall, the shadow on the sand is not below the body.
      const walks = f.i === PRAWN && f.onFoot;
      shadow.visible = !inspect && !caught && player.y > -8 && (f.i !== PRAWN || f.up.y > 0.95);
      if (!shrimp && !inspect && !caught)
        a.position.y =
          -8.045 + 0.166 * f.size + (f.escape ? f.position.y - f.home.y : 0);
      shadow.position.y = (-8.04 - a.position.y) / f.size;
      shadow.material.uniforms.strength.value =
        (shrimp ? 0.13 : 0.62) * f.arrival;
      const pace = f.speed / f.size;
      stride.value = inspect
        ? 0.45
        : caught
          ? 0
          : shrimp && !walks
            ? 0.5
            : clamp(pace * 5, 0, 1);
      flex.value = inspect ? 0 : f.flex || 0;
      if (!inspect)
        speed.value = shrimp && !walks ? 6 + f.speed * 6 : Math.min(24, pace * 32);
    }
    if (isCrab(f.i) || shellfish(f.i)) {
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
            : shellfish(f.i) || a.userData.soft
              ? 1.04
              : (narrow ? 0.41 : 0.89) /
                a.children[0].geometry.parameters.height,
        ),
      );

      if (a.userData.soft) a.scale.multiplyScalar(0.86);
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
      if (a.userData.soft) a.rotation.set(a.userData.tilt ?? 0.24, spin + 0.55, 0);
      if (f.i === HORSESHOE_CRAB) a.rotation.x = 0.65;
      if (f.i === MANTIS) {
        a.rotation.set(.43, spin + .45, 0);
        a.userData.animate(t, {});
      }
      if (isPartner(f.i)) {
        a.rotation.set(isPistolShrimp(f.i) ? 0.77 : 0.18, spin + 0.28, 0);
        if(isPistolShrimp(f.i)) a.scale.multiplyScalar(0.8);
        a.userData.animate(t, { ...f, tuck: 0, snap: 0 });
      }
      if (isCrab(f.i)) {
        a.userData.walk(0.62, 1, t);
        a.userData.speed.value = 5;
        // Its legs reach far to both sides, so face the viewer and shrink.
        a.scale.multiplyScalar(0.68);
        a.rotation.set(0.6, spin + 1.15, 0, "XYZ");
      }
      a.userData.speed.value = 2.2;
    }
    if (f.i === BLOBFISH) a.userData.animate();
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
// The shark on its journal page turns with the pointer, like any other animal.
function poseExhibit(dt) {
  const a = showShark(exhibit);
  if (!a) return;
  const narrow = innerWidth <= 650;
  a.position.set(narrow ? 0 : 0.195 * camera.aspect, narrow ? 0.278 : 0, -1);
  a.scale.setScalar(Math.min((narrow ? 0.88 : 0.57) * camera.aspect, 1.2));
  a.rotation.set(0.08, spin + 0.25 + 0.14 * sin(t * 0.65), 0.032 * sin(t));
  a.userData.phase.value += dt * 2.2;
}
function showBird(a, f, dt, island, inspect, caught, held) {
  const { setFlight, beat, speed } = a.userData;
  if (inspect) {
    const narrow = innerWidth <= 650;
    a.position.set(
      narrow ? 0 : 0.195 * camera.aspect,
      narrow ? 0.278 : 0.03,
      -1.1,
    );
    a.scale.setScalar(
      Math.min(narrow ? 0.8 * camera.aspect : 0.52 * camera.aspect, 0.95),
    );
    a.rotation.set(0.12, spin + 0.35 + 0.1 * sin(t * 0.65), 0);
    setFlight(false);
    speed.value = 0;
    return;
  }
  a.scale.setScalar(f.size);
  if (!caught) {
    moveBird(f, birdStyle(f), dt, eyes(f), island, flock, held);
    a.position.copy(f.position);
    a.rotation.set(0, f.heading, -f.incline, "YXZ");
  }
  const flying = f.flying || caught;
  speed.value = flying ? beat * (f.panic || caught ? 1.6 : 1) : 0;
  setFlight(flying, beat < 3 && !f.panic ? 0.35 : 1);
}
// Walk sideways in either direction without spinning at each reversal.
function stepCrab(a, f, oldX, oldZ, dt) {
  const dx = f.position.x - oldX,
    dz = f.position.z - oldZ;
  const distance = Math.hypot(dx, dz);
  const pace = dt && distance < 0.5 ? distance / (dt * f.size) : 0;
  if (f.display) f.walkHeading = f.heading;
  else if (pace > 0.01) {
    const turn = Math.atan2(dx, dz) - (f.walkHeading ?? Math.PI / 2);
    const delta = Math.atan2(sin(2 * turn), cos(2 * turn)) * 0.5;
    f.walkHeading =
      (f.walkHeading ?? Math.PI / 2) + clamp(delta, -6 * dt, 6 * dt);
  }
  f.heading = f.walkHeading ?? Math.PI / 2;
  const direction = dx * sin(f.heading) + dz * cos(f.heading) < 0 ? -1 : 1;
  a.userData.speed.value = Math.min(23, 19 * pace);
  a.userData.walk(Math.min(1, pace * 2), direction, t, f.display);
  if (!f.pinched) return;
  f.pinched = false;
  tone(900, 0.05);
  // You are safe on land and in the sanctuary.
  const damage = park || f.shore ? 0 : pinchDamage();
  if (damage) takeDamage(f.i, damage);
}
function pose(a, f) {
  a.position.copy(f.position);
  if (isCrab(f.i)) {
    if (!f.shore) a.position.y = SAND_Y + 0.17 * f.size;
    else if (f.sandDepth) a.position.y -= f.sandDepth * f.size;
    // It rears up to look bigger.
    const rear = 0.2 * (f.display?.raise ?? 0);
    a.position.y += 0.12 * rear * f.size;
    a.rotation.set(0, f.heading, -rear, "YXZ");
    return;
  }
  if (f.i === PRAWN) return standOnWall(a, f);
  a.rotation.set(0, f.heading, -f.incline, "YXZ");
  if (f.i === STONEFISH) {
    a.userData.speed.value = 0;
    return;
  }
  if (inPod(f.i)) {
    a.userData.speed.value = a.userData.pace * (0.6 + f.speed);
    a.userData.big = isWhale(f.i);
    return;
  }
  a.userData.speed.value = (f.i === 7 ? 1.65 : 2.2) + Math.min(11, 5 * f.speed);
}
let inked = false; // One cloud per net.
function startleOctopus() {
  const { position } = school[OCTOPUS];
  if (
    inked ||
    !canHit(OCTOPUS) ||
    net.distanceTo(position) > balance.ink.distance ||
    shotRay.copy(position).sub(player).dot(ray) < 0
  )
    return;
  inked = true;
  sprayInk(position);
}
function shoot(dt) {
  if (stage === "firing") {
    const previous = distance;
    const limit = castLimit(ray, castRange);
    distance = Math.min(limit, distance + dt * 15);
    net.copy(player).addScaledVector(ray, distance);
    startleOctopus();
    let first = Infinity,
      touch = Infinity;
    for (let i = 0; i < animals.length; i++) {
      if (!canHit(i)) continue;
      // Only journal animals are net targets. Sharks patrol separately.
      const fish = school[i];
      const hit = hitDistance(
        player,
        ray,
        previous,
        // The rock stops the net at its surface, where these animals live.
        distance + (onGround(fish) && distance >= limit ? 0.6 : lead(fish)),
        fish,
        hunter === fish ? fish.beforeCharge : undefined,
        castRange,
        // Neighbours sit close together, so aim decides which one is caught.
        isPartner(fish.i) ? 0.14 : fish.colony && fish.size < 0.5 ? 0.1 : undefined,
      );
      if (hit - lead(fish) < first) {
        first = hit - lead(fish);
        touch = hit;
        target = i;
      }
    }
    if (first < Infinity && !wallet.canNet(school[target].i)) {
      // The net slips off. A predator keeps coming and other fish bolt.
      const f = school[target];
      scare(f);
      state("reload");
      toast(species[f.i][0] + " " + netAdvice(f.i), 2.5);
    } else if (first < Infinity) {
      if (hunter === school[target]) {
        stopHunt(hunter);
        hunter = null;
      }
      origin.copy(animals[target].position);
      if (school[target].dig) leaveSand(school[target]);
      contact.copy(player).addScaledVector(ray, touch);
      letGo(school[target]);
      state("capture");
      tone(520, 0.32);
      const snap = !park && snapBack(school[target].i);
      if (snap) {
        school[target].snap = snapTime;
        school[target].snapAt = null;
        tone(1500, 0.06);
        takeDamage(school[target].i, snap.damage);
        startSting(snap.sting);
      }
    } else if (distance >= limit) {
      state("reload");
      toast(
        limit < castRange
          ? "Net hit " + (isAbove() ? "the ground" : "rock")
          : "Miss · Lead moving " + (isAbove() ? "birds" : "fish"),
        1.25,
      );
    }
  }
}
function netAdvice(id) {
  const range = netNeeded(id);
  return range
    ? "needs a " + range + " meter long net to catch"
    : "cannot be netted";
}
function retrieveNet() {
  if (stage === "reload") {
    net
      .copy(player)
      .addScaledVector(ray, castRange * (1 - clamp(age / 0.46, 0, 1)));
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
  label.hidden = !ping || stage !== "idle" || selected < 0;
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
    (school[selected].hp === undefined
      ? ""
      : " · " +
        Math.ceil(school[selected].hp) +
        " / " +
        maxHealth(school[selected]) +
        " HP") +
    (weapon === "gun" || wallet.canNet(school[selected].i)
      ? ""
      : " · " + netAdvice(school[selected].i)) +
    (school[selected].eating
      ? " · Eating a mussel, " +
        Math.ceil(school[selected].eating / 60) +
        " min left"
      : "") +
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
document.addEventListener("visibilitychange", () => {
  // A suspended tab may otherwise add the entire pause to the next frame.
  last = performance.now();
});
const frameStats = createFrameStats();
log("game_started", {
  discoveries: Object.keys(record).length,
  touch: matchMedia(TOUCH).matches,
});
function loop(now) {
  requestAnimationFrame(loop);
  // The first frame's timestamp can be slightly older than the script's.
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(elapsed, 0.08);
  last = now;
  setPlaying(!modal.open);
  if (modal.open) return;
  const frames = frameStats.add(elapsed);
  if (frames)
    log("performance", {
      ...frames,
      pixel_ratio: renderer.getPixelRatio(),
      width: innerWidth,
      height: innerHeight,
    });
  if (cycle) {
    hour = (hour + (dt * 24) / (60 * balance.dayMinutes)) % 24;
    if (dayPart(hour) !== day) changeDay(dayPart(hour), hour);
  }
  t += dt;
  if (stingStatus) {
    nextHeal = Math.max(nextHeal, t + 1);
    if (stage !== "examine") {
      const damage = tickSting(stingStatus, elapsed);
      if (damage) takeDamage(stingStatus.id, damage);
      if (stingStatus.ticks >= stingStatus.duration) stingStatus = null;
    }
  } else if (t >= nextHeal) {
    nextHeal += 1;
    setHealth(hp + 1);
  }
  age += dt;
  ping = Math.max(0, ping - dt);
  toastTime -= dt;
  $("toast").style.opacity = toastTime > 0 ? 1 : 0;
  const inspect = stage === "examine";
  currents(t, inspect || isAbove() || -player.y > 11, -1, -LINE_METRES);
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
      !isAshore(f.i) &&
      !f.shore &&
      !f.host &&
      !inspect &&
      !park &&
      tracked !== i &&
      stage !== "firing" &&
      !(i === target && stage === "capture");
  });
  if (hidden()) {
    const shark = activeShark();
    if (shark) stopHunt(shark);
    if (hunter) stopHunt(hunter);
    hunter = null;
  }
  // A shark cannot follow you onto land. A hostile one waits in the water.
  if (isAbove() && !isAfloat() && activeShark()?.alert)
    loseInterest(activeShark(), player);
  const threat = reefLife(
    t,
    dt,
    exposedPoint(),
    yaw,
    inspect || (isAbove() && !isAfloat()),
    park,
    travelDistance,
    school,
  );
  if (stage === "idle") {
    const fed = settle(school, player, dt);
    if (fed && toastTime <= 0 && fed.position.distanceTo(player) < 16)
      toast(species[fed.i][0] + " ate " + species[MUSSEL][0], 2.5);
  }
  school.forEach((f, i) => {
    f.held = tracked === i || (i === target && stage === "capture") ||
      // The whale waits while the journal points at a suckerfish on it.
      (isWhale(f.i) && school[tracked]?.host === f);
    if (f.held && f.chase) release(f);
  });
  moveChase(
    chase,
    school,
    player,
    yaw,
    dt,
    !park && !inspect && player.y > SAND_Y,
  );
  if (!inspect && !isAbove() && player.y > SAND_Y)
    moveSailfish(sailfishHunt, player, yaw, dt, !park);
  if (!inspect && player.y > SAND_Y) {
    movePods(pods, player, yaw, travelDistance, dt, park, (x, z, height) =>
      blow({ x, z }, height),
    );
    for (const f of school) {
      if (!isWhale(f.i) || park || f.absent || f.meal) continue;
      const push = whaleContact(f, player, new V());
      // A diver afloat is only pushed aside, not under the water.
      if (push && !tangled()) movePlayer(new V(push.x, isAbove() ? 0 : push.y, push.z));
    }
  }
  moveForm(dt, inspect);
  if (!inspect) {
    const whale = school[HUMPBACK];
    moveSuckers(suckers, activeShark(), whale.absent || whale.meal || park ? null : whale, player, dt);
  }
  poseExhibit(dt);
  const still = checkStillness(inspect || document.hidden ? 0 : elapsed);
  const attacker = wildlife(inspect, dt, still);
  // A net intercept on the bite frame stops the attack.
  shoot(dt);
  fireGun(dt);
  moveInk(dt, inspect || isAbove());
  moveSpouts(dt, inspect || player.y < SAND_Y);
  if (attacker && attacker === hunter) takeDamage(attacker.i);
  const barracuda = school[BARRACUDA];
  if (barracuda.gaveUp) {
    barracuda.gaveUp = false;
    if (hp && !inspect) toast(species[BARRACUDA][0] + " lost interest in you", 2);
  }
  if (threat.hit && activeShark())
    takeDamage(threat.name === SIXGILL ? SIXGILL : SHARK, BITE.shark);
  if (!park && !inspect) {
    for (const id of hazardIds) {
      // Venomous animals do not hurt their own kind.
      if (school[id].meal || form?.fish.i === id) continue;
      if (!animals[id].visible || (stage === "capture" && target === id))
        continue;
      const damage = contactDamage(school[id], exposedPoint());
      if (damage) {
        takeDamage(id, damage);
        if (hazards[id].perSecond) startSting(stingEffect(id));
      }
    }
  }
  if (!hp) stingStatus = null;
  if (!hp && form) {
    const { name } = form;
    log("player_died", { as: name, cause: nameOf(fatalHit) });
    leaveForm(true);
    hideFromPredators(balance.forms.recover);
    flash();
    toast(
      "Your " +
        name +
        " died after " +
        deathCause(fatalHit) +
        " · You are the diver again",
      4,
    );
  }
  if (!hp) {
    const failedGoal = goal;
    log("player_died", {
      as: "Diver",
      cause: nameOf(fatalHit),
      goal_failed: goal !== null,
    });
    const lost = loseGoal();
    if (failedGoal !== null)
      setGoal(pickGoal(failedGoal, goalChoices(wallet, goalMethod)));
    releaseControls();
    pointer = null;
    scrollDive = 0;
    setHealth(MAX_HP);
    reset();
    showDeath(fatalHit, failedGoal, lost);
    return;
  }
  const warning = $("warning");
  const fishDistance = hunter ? hunter.position.distanceTo(player) : Infinity;
  const closest = Math.min(fishDistance, threat.closest);
  warning.hidden = !Number.isFinite(closest);
  if (!warning.hidden) {
    const fire =
      weapon === "gun"
        ? "Shoot"
        : hunter && !wallet.canNet(hunter.i)
          ? "Swim away"
          : "Fire net";
    if (!danger) tone(164, 0.68);
    const fishFirst = fishDistance < threat.closest;
    const name = fishFirst ? species[hunter.i][0] : threat.name;
    const action =
      stage !== "idle"
        ? (matchMedia(TOUCH).matches ? "Fast swim" : "Shift") + " to escape"
        : (fishFirst ? hunter.retreat : threat.retreat)
          ? fishFirst
            ? hunter.i === BARRACUDA
              ? "Circling · " + fire
              : "Backing off · " + fire
            : "Backing off · Swim away"
          : fishFirst
            ? "Charging · " + fire + (fire === "Swim away" ? "" : " or flee")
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
  if (stingStatus) {
    warning.hidden = false;
    const { perSecond, duration } = stingStatus;
    warning.textContent = tangled()
      ? "Tangled in man o’ war tentacles · −" + perSecond + " HP/s"
      : attackerName(stingStatus.id) + (isPistolShrimp(stingStatus.id) ? " snap" : " sting") + " · −" + perSecond + " HP/s · " + (duration - stingStatus.ticks) + " s left";
  }
  danger = !warning.hidden;
  $("boost").hidden = inspect || (stage !== "idle" && !danger);
  retrieveNet();
  if (!inspect && stage === "examine") return;
  ocean(
    t,
    -player.y,
    hour,
    inspect,
    Math.min(1, ping),
    stage !== "idle",
    isAbove() && !inspect,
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
    weapon === "net" && !form,
  );
  showGun(wallet.gun, weapon === "gun" && !inspect && !park && !form, t, dt);
  if (!inspect) {
    $("depth").textContent = Math.max(0, -player.y).toFixed(1);
    $("aim").classList.toggle("lock", nearest()[1] < 0.19);
    labelFish();
    radar();
    pointToIsland();
  }
  for (const a of animals)
    a.userData.phase.value += dt * a.userData.speed.value;
  // Inside a nest, the eyes are below the player's place in the reef.
  if (player.sunk && !inspect) camera.position.y -= player.sunk;
  drawScene();
  prepareDeep();
}
requestAnimationFrame(loop);
