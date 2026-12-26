import { addPairs, isPartner } from "../animals/burrowPairs.js";
import { addMantis } from "../animals/mantis.js";
import { deepCopies, isGrounded, settleDeep } from "../animals/deepLife.js";
import { isWhale } from "../animals/pods.js";
import { isJelly } from "../animals/jellies.js";
import { addBloom } from "../animals/bloom.js";
import { addSuckers, isSucker } from "../animals/suckers.js";
import { BOX, MANOWAR, MANTIS, WATCHMAN, WHALESUCKER } from "../config/balance.js";
import { perchFrogfish } from "../animals/frogfish.js";
import { FROGFISH } from "../data/catalog.js";
import { SHARK_LIMIT, inSharkRange, limitShark } from "../animals/sharkDepth.js";
import { BARNACLE, MUSSEL, SCALLOP, isBottomInvertebrate } from "../data/bivalves.js";
import { walkSeabed } from "../animals/crabWalk.js";
import { colonize, settle } from "../animals/colonies.js";
import { pursue, loseInterest, outOfSight, sameWater, stopHunt, isPredator, VIPERFISH } from "../animals/predators.js";
import { hazards, STONEFISH, PUFFER, MORAY, OCTOPUS, RAY } from "./hazards.js";
import { ledgeFade } from "../world/shelters.js";
import { localLedge, prawnLedge, SAND_Y } from "../world/caves.js";
import { MUD_DEPTH } from "../world/deepTrench.js";
import { LINE_METRES } from "./line.js";
import { GOLDEN_KOI, URCHIN, balance, HORSESHOE_CRAB } from "../config/balance.js";
import { KOI_SIZE } from "../animals/pondLife.js";
import { SHORE_CRAB_SIZE, blueCrab } from "../animals/shoreCrabs.js";
import {
  CRAB,
  SARDINE as sardine,
  SAILFISH,
  DOLPHIN,
  HUMPBACK,
  WHALE_SHARK,
  deepOf,
  isDeep,
  SHRIMP,
  PRAWN,
  shellfish,
  FIRST_NEW,
  FIRST_ABYSS,
  habitatDepth,
  BLOBFISH,
  FLYINGFISH,
  FROG,
  BLUE_CRAB,
  TADPOLE,
  isAshore,
  isBird,
  isPondAnimal,
  isCrab,
  isLobster,
  depths,
  species,
  zones,
} from "../data/catalog.js";
import { Vector3 as V, MathUtils } from "three";
import { changeDepth, createSwimmer, flee, moveFish } from "../animals/behaviors.js";
const { randFloat: random, clamp, damp, smoothstep } = MathUtils;
export { sardine };
// Every dive and the sanctuary share these sizes, since each fish keeps its model.
export const sailfishCount = MathUtils.randInt(...balance.sailfish.perSchool);
const podSize = {
  [DOLPHIN]: MathUtils.randInt(...balance.dolphins.perPod),
  [HUMPBACK]: MathUtils.randInt(...balance.whales.perPod),
  [WHALE_SHARK]: MathUtils.randInt(...balance.whaleSharks.perPod),
};
export const schoolSizes = (() => {
  const { schools, perSchool } = balance.sardines;
  const [least, most] = perSchool;
  // Split the range into equal parts, so there is always a big school to find.
  const sizes = Array.from({ length: schools }, (_, k) =>
    Math.round(least + ((most - least) * (k + Math.random())) / schools),
  );
  return sizes.sort(() => Math.random() - 0.5);
})();
const fraction = (n) => n - Math.floor(n);
// Places behind the leader in a long oval that grows with the school.
export function schoolSlot(j, size) {
  const scale = Math.cbrt(size);
  const along = (j - 0.5) / size;
  const across = Math.sqrt(fraction(j * 0.618034)),
    around = 2 * Math.PI * fraction(j * 0.754878);
  const width = across * scale * (0.35 + 0.65 * Math.sin(Math.PI * along));
  return new V(
    1.2 * scale * along + random(-0.1, 0.1),
    0.21 * width * Math.sin(around) + random(-0.07, 0.07),
    0.36 * width * Math.cos(around) + random(-0.1, 0.1),
  );
}
// Keep one stable index per journal species. Additional fish have their own
// positions, temperaments and sizes but share the same journal entry.
export function population(positions, park = false) {
  const list = positions.map(createSwimmer);
  const firstSchool = list[sardine];
  firstSchool.goal.copy(firstSchool.position).add(new V(-3.1, 0.16, 0.34));
  firstSchool.decision = 4;
  if (park) list[7].home.y = list[7].position.y = -4.3;
  for (let row = 1; row <= 5; row++) {
    for (let i = 0; i < sardine; i++) {
      if ((i === 7 && row > 2) || isPondAnimal(i)) continue;
      const [, y, , size] = positions[i];
      const side = (i + row) % 2 ? 1 : -1;
      const f = createSwimmer(
        [
          side * random(2.3, 7.4),
          park && i === 7 ? -4.4 : y + random(-1.5, 1.6),
          -random(6.8, LINE_METRES - 1),
          size * random(0.69, 1.07),
        ],
        i,
      );
      f.cruise *= random(0.73, 1.28);
      f.heading = random(-Math.PI, Math.PI);
      f.unlock = park ? 0 : [0, 0, 6, 14, 25, 40][row];
      list.push(f);
    }
  }
  schoolSizes.forEach((groupSize, group) => {
    let lead = sardine;
    if (group) {
      lead = list.length;
      const f = createSwimmer([group % 2 ? 4 : -4, -5.8, -11, 0.39], sardine);
      f.unlock = park ? 0 : group * 13;
      list.push(f);
    }
    for (let j = 1; j < groupSize; j++) {
      const leader = list[lead];
      const f = createSwimmer(
        [...leader.position.toArray(), random(0.38, 0.49)],
        sardine,
      );
      f.leader = lead;
      f.unlock = leader.unlock;
      f.slot = schoolSlot(j, groupSize);
      f.position.add(f.slot);
      list.push(f);
    }
  });
  for (let j = 1; j < 6; j++) {
    list.push(
      createSwimmer(
        [
          [0, -2.8, 4, -4, 2, -2][j],
          -7.88,
          -4.35 - 1.67 * j,
          SHORE_CRAB_SIZE * (0.9 + 0.1 * (j % 3)),
        ],
        CRAB,
      ),
    );
  }
  for (let i = FIRST_NEW; i < positions.length; i++) {
    const f = list[i];
    if (isJelly(i)) {
      f.absent = !park && (i === BOX || i === MANOWAR);
      if (park) f.position.y = f.home.y = -5.2;
      continue;
    }
    if (isDeep(i)) {
      // The whole group lives around the diver. See deepLife.js.
      for (let j = 0; j < deepCopies(i); j++) {
        const member = j ? createSwimmer(positions[i], i) : f;
        if (j) member.size *= random(0.72, 1.08);
        const { girth } = deepOf(i) ?? {};
        if (girth) member.girth = girth * member.size;
        if (park) {
          member.position.set(random(-9, 9), -6.2 + random(-1.4, 1.4), random(-15, -4));
          member.home.copy(member.position);
          member.goal.copy(member.position);
        } else member.usualY = -habitatDepth(i);
        if (isGrounded(i)) member.depthDelay = Infinity;
        if (j) list.push(member);
      }
      continue;
    }
    if (i === MANTIS || isPartner(i) || isSucker(i) || isBottomInvertebrate(i) || isPondAnimal(i) || i === HORSESHOE_CRAB)
      continue;
    if (isBird(i)) {
      const flock = balance.islands.birds[species[i][2]];
      for (let j = 1; j < flock; j++)
        list.push(createSwimmer([0, 0, 0, f.size * random(0.92, 1.06)], i));
      continue;
    }
    if (i === SAILFISH) {
      // Keep the same number of models on resets and trips to the sanctuary.
      for (let j = 0; j < sailfishCount; j++) {
        const member = j ? createSwimmer(positions[i], i) : f;
        const row = Math.ceil(j / 2),
          side = j % 2 ? -1 : 1;
        member.position.x += row * 1.7;
        member.position.z += side * row * 1.55;
        if (park) member.position.y = -5.8;
        member.position.y += side * row * 0.16;
        member.home.copy(member.position);
        member.heading = 0;
        member.size *= random(0.88, 1.05);
        if (j) list.push(member);
      }
      continue;
    }
    if (podSize[i]) {
      // Both arrive later as a pod. See pods.js.
      for (let j = 0; j < podSize[i]; j++) {
        const member = j ? createSwimmer(positions[i], i) : f;
        member.position.x += j * 2;
        if (park) member.position.y = -5.8;
        member.home.copy(member.position);
        if (j) member.size *= random(0.8, 1);
        // Bullets must hit the whole body of a whale, not only its spine.
        if (isWhale(i)) member.girth = 0.09 * member.size;
        member.absent = true;
        if (j) list.push(member);
      }
      continue;
    }
    if (i === PRAWN) {
      const start = new V(0, -depths.Reef, 0);
      for (let slot = 0; slot < 6; slot++) {
        const member = slot ? createSwimmer(positions[i], i) : f;
        member.prawnSlot = slot;
        member.size *= 1 - 0.035 * slot;
        foragePrawn(member, 0, start, 0, false);
        if (slot) list.push(member);
      }
      continue;
    }
    if (shellfish(i) || isCrab(i)) {
      for (let j = 1; j < 6; j++) {
        const side = (j + i) % 2 ? 1 : -1;
        list.push(
          createSwimmer(
            [
              side * ((i === BLUE_CRAB ? 3.2 : isCrab(i) ? 0.65 : 1.3) + (j % 3)),
              f.home.y,
              -5 - j * 2.1,
              f.size * random(0.8, 1.12),
            ],
            i,
          ),
        );
      }
      continue;
    }
    if (park && i !== STONEFISH)
      f.home.y = f.position.y = -6.2 + Math.sin(i * 1.6) * 1.45;
    if (i === MORAY || i === OCTOPUS) continue;
    if (hazards[i]) {
      if (i === PUFFER && !park) f.unlock = random(45, 95);
      continue;
    }
    f.heading = Math.random() * Math.PI * 2;
    if (isPredator(i)) {
      // Keep a single specimen per species. Vertical dives still have a
      // chance to find a viperfish without swimming far from the cave.
      if (!park)
        f.unlock = i === VIPERFISH && Math.random() < 0.2 ? 0 : random(60, 110);
      continue;
    }
    if (i === FLYINGFISH) {
      for (let j = 1; j < balance.chase.flyingFish; j++) {
        const other = createSwimmer(
          [
            f.position.x + random(-2.5, 2.5),
            f.position.y + random(-0.4, 0.3),
            f.position.z + random(-2.5, 2.5),
            f.size * random(0.85, 1.1),
          ],
          i,
        );
        other.heading = f.heading;
        list.push(other);
      }
      // Birds that follow the hunt at sea instead of living on an island.
      for (const id of balance.chase.birds) {
        const bird = createSwimmer([0, 6, 0, list[id].size], id);
        bird.seabird = true;
        list.push(bird);
      }
      continue;
    }
    if (i >= FIRST_ABYSS) {
      // A dive can be entirely vertical, so these encounters need no forward unlock.
      for (const [x, offset, z] of [
        [-3, -1.2, -19],
        [3, 1.2, -7],
        [-1, 1, -4],
      ]) {
        const depth = park ? 6.2 : habitatDepth(i);
        const other = createSwimmer(
          [
            x,
            -depth + (park ? offset * 0.25 : Math.max(depth - 99, offset)),
            z,
            f.size * 0.83,
          ],
          i,
        );
        other.heading = f.heading + x;
        list.push(other);
        if (species[i][2] === "Legendary") break;
      }
      continue;
    }
    if (species[i][2] !== "Legendary") {
      const other = createSwimmer(
        [
          -f.position.x,
          -depths[zones[i]] + 0.85 * Math.cos(i),
          -f.position.z,
          f.size * 0.81,
        ],
        i,
      );
      other.unlock = park ? 0 : 8 + ((i * 11) % 62);
      if (park) other.home.y = other.position.y = -6.2 + 0.85 * Math.cos(i);
      other.heading = f.heading + Math.PI;
      list.push(other);
    }
  }
  // Ponds hold the only golden koi. The first of each is the journal's own.
  const { koi, frogs, tadpoles } = balance.islands.pond;
  for (const [id, count, size] of [
    [GOLDEN_KOI, koi, KOI_SIZE],
    [FROG, frogs],
    [TADPOLE, tadpoles],
  ]) {
    if (positions.length <= id) continue;
    list[id].size = size ?? list[id].size;
    for (let j = 1; j < count; j++)
      list.push(
        createSwimmer([0, 0, 0, list[id].size * random(0.75, 1.1)], id),
      );
  }
  // Both crab species also have a separate population on shore.
  if (positions.length > BLUE_CRAB) {
    const { blue, reef } = balance.islands.crabs;
    for (let j = 0; j < blue + reef; j++) {
      const [id, size] =
        j < blue ? [BLUE_CRAB, blueCrab.size] : [CRAB, SHORE_CRAB_SIZE];
      const f = createSwimmer([0, 0, 0, size * random(0.8, 1.1)], id);
      f.shore = true;
      list.push(f);
    }
  }
  if (positions.length > HORSESHOE_CRAB) {
    list[HORSESHOE_CRAB].shore = true;
    for (let j = 1; j < balance.islands.crabs.horseshoe; j++) {
      const size = list[HORSESHOE_CRAB].size * random(0.8, 1.1);
      const f = createSwimmer([0, 0, 0, size], HORSESHOE_CRAB);
      f.shore = true;
      list.push(f);
    }
  }
  // Blobfish hang at one depth instead of making long trips up and down.
  for (const f of list) if (f.i === BLOBFISH) f.depthDelay = Infinity;
  if (positions.length > BARNACLE) {
    list.push(createSwimmer([5.6, list[SCALLOP].home.y, -6.4, 0.5], SCALLOP));
    colonize(list, createSwimmer);
    settle(list, new V(0, -habitatDepth(MUSSEL), 0));
  }
  for (const f of list) {
    if (f.i === FROGFISH) {
      perchFrogfish(f);
      continue;
    }
    if (
      park ||
      isAshore(f.i) ||
      isDeep(f.i) ||
      isCrab(f.i) ||
      shellfish(f.i) ||
      isJelly(f.i) ||
      f.i === MANTIS ||
      isPartner(f.i) ||
      isBottomInvertebrate(f.i) ||
      f.i === STONEFISH ||
      f.i === OCTOPUS ||
      f.i === RAY
    )
      continue;
    f.usualY = -habitatDepth(f.i);
    const y = clamp(
      f.home.y,
      Math.max(
        f.usualY - 1.5,
        f.usualY > SAND_Y ? SAND_Y + 0.35 : -MUD_DEPTH + 0.35,
      ),
      f.usualY + 1.5,
    );
    const shift = y - f.home.y;
    f.home.y = f.usualY;
    f.position.y += shift;
    f.goal.y += shift;
  }
  // Reserve the same slots in every habitat so resets reuse the models.
  if (positions.length > URCHIN) {
    for (let slot = 0; slot < balance.urchins.max; slot++) {
      const f = slot ? createSwimmer(positions[URCHIN], URCHIN) : list[URCHIN];
      f.urchinSlot = slot;
      f.absent = !park || slot > 0;
      if (slot) list.push(f);
    }
  }
  if (positions.length > WATCHMAN) addPairs(list, positions, createSwimmer);
  if (positions.length > MANTIS) addMantis(list, positions, createSwimmer);
  if (positions.length > MANOWAR) addBloom(list, createSwimmer);
  if (positions.length > WHALESUCKER) addSuckers(list, createSwimmer, park);
  if (!park) settleDeep(list, new V());
  return list;
}
export function placeAhead(f, player, yaw) {
  f.wary = f.panic = 0;
  f.passPoint = f.returnTrip = null;
  f.crack = null;
  f.refuge = null;
  f.sheltered = f.walking = f.cover = false;
  f.reaction = f.escape = f.display = null;
  f.noticedDiver = false;
  const ahead = random(9, LINE_METRES - 1),
    side = random(-6, 6);
  f.home.x = player.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side;
  f.home.z = player.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side;
  f.position.copy(f.home);
  f.arrival = 0;
  f.decision = 0;
  if (f.i === FROGFISH) perchFrogfish(f);
}
export function swimInSchool(f, leader, time, dt, player, speed, park) {
  const slot = f.slot.clone();
  slot.y += 0.1 * Math.sin(time * 1.7 + slot.x * 4);
  slot.z += 0.21 * Math.cos(time + slot.y * 8);
  slot.applyAxisAngle(new V(0, 1, 0), leader.heading);
  const goal = leader.position.clone().add(slot);
  // Only teleport with a recycled leader. Scattered fish swim back into formation.
  if (leader.arrival < 0.15) {
    f.position.copy(goal);
    f.heading = leader.heading;
    f.arrival = leader.arrival;
    f.wary = f.panic = 0;
  }
  f.arrival = Math.min(1, f.arrival + dt * 1.9);
  if (!park && !f.panic && f.position.distanceTo(player) < 2 + speed * 0.32)
    flee(f, player);
  if (f.panic || f.wary) {
    moveFish(f, dt, player, 0, 0, true);
    return;
  }
  const delta = goal.sub(f.position);
  const desired = delta
    .multiplyScalar(2.6)
    .addScaledVector(
      new V(-Math.cos(leader.heading), 0, Math.sin(leader.heading)),
      leader.speed,
    );
  const error = Math.atan2(desired.z, -desired.x) - f.heading;
  f.heading += clamp(
    Math.atan2(Math.sin(error), Math.cos(error)),
    -dt * 5,
    dt * 5,
  );
  f.speed = damp(f.speed, Math.min(2.7, desired.length()), 7, dt);
  f.incline = damp(
    f.incline,
    Math.atan2(desired.y, Math.hypot(desired.x, desired.z)),
    5,
    dt,
  );
  f.position.addScaledVector(
    new V(
      -Math.cos(f.heading) * Math.cos(f.incline),
      Math.sin(f.incline),
      Math.sin(f.heading) * Math.cos(f.incline),
    ),
    f.speed * dt,
  );
}
export function patrols() {
  return [
    [2, -5.8, -13],
    [-9, -7, -18],
    [3, -30, -16],
  ].map(([x, y, z], index) => ({
    index,
    position: new V(x, y, z),
    home: new V(x, y, z),
    heading: index === 1 ? Math.PI : 0,
    speed: 1.1,
    alert: 0,
    cooldown: 0,
    phase: 0,
    fade: 1,
  }));
}
export function patrol(s, player, dt) {
  const hit = swimPatrol(s, player, dt);
  limitShark(s);
  return hit;
}
// Every bullet that hits a shark makes it attack or flee. Returns which.
export function provokeShark(s, roll = Math.random) {
  s.prey = null;
  stopHunt(s);
  if (roll() < balance.hunters.shotAttack) {
    s.hostile = s.hunting = true;
    s.flee = s.cooldown = 0;
    return "attack";
  }
  s.flee = balance.hunters.flee;
  return "flee";
}
function swimAway(s, player, dt) {
  const p = s.position;
  s.flee -= dt;
  const turn = Math.atan2(p.z - player.z, player.x - p.x) - s.heading;
  s.heading += clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -4 * dt, 4 * dt);
  s.speed = damp(s.speed, balance.hunters.fleeSpeed, 4, dt);
  s.pitch = damp(s.pitch ?? 0, 0, 4, dt);
  p.x -= Math.cos(s.heading) * s.speed * dt;
  p.z += Math.sin(s.heading) * s.speed * dt;
  // It settles down where it stops.
  s.home.copy(p);
}
function swimPatrol(s, player, dt) {
  const p = s.position;
  s.fade = Math.min(1, s.fade + dt);
  s.phase += dt * 0.34;
  if (s.flee > 0) {
    swimAway(s, player, dt);
    return false;
  }
  const inRange = inSharkRange(s, player.y) && sameWater(p, player);
  if (!inRange && s.alert) loseInterest(s, player);
  const hunts = s.hostile && inRange;
  const attack = hunts && pursue(s, player, dt, true);
  // Otherwise pursue() counts this down.
  if (!hunts) s.cooldown = Math.max(0, s.cooldown - dt);
  if (attack) {
    s.prey = null;
    s.pitch = s.incline;
    return attack === "hit";
  }
  if (s.prey) return false;
  if (s.sixgill !== undefined) changeDepth(s, dt);
  const dest = s.home
    .clone()
    .add(
      new V(
        -4 * Math.sin(s.phase),
        (s.depthDelay === Infinity || s.returnDepth || s.swimmingHome
          ? 0
          : 0.54) * Math.sin(s.phase * 2),
        1.65 * Math.cos(s.phase),
      ),
    );
  const d = dest.clone().sub(p);
  const error = Math.atan2(d.z, -d.x) - s.heading;
  const turn = dt * 1.15;
  s.heading += clamp(Math.atan2(Math.sin(error), Math.cos(error)), -turn, turn);
  s.speed = damp(s.speed, 1.16, 2.5, dt);
  s.pitch = clamp(Math.atan2(d.y, Math.hypot(d.x, d.z)), -0.48, 0.48);
  p.addScaledVector(
    new V(
      -Math.cos(s.heading) * Math.cos(s.pitch),
      Math.sin(s.pitch),
      Math.sin(s.heading) * Math.cos(s.pitch),
    ),
    dt * s.speed,
  );
  return false;
}

export function crawl(f, dt, player, yaw, tracked = false) {
  const p = f.position;
  if (Math.hypot(p.x - player.x, p.z - player.z) > LINE_METRES + 3)
    placeAhead(f, player, yaw);
  f.arrival = Math.min(1, f.arrival + dt * 1.9);
  f.panic = Math.max(0, f.panic - dt);
  walkSeabed(f, dt, tracked);
}
export function scheduleShark(travel = 0) {
  return {
    next: travel + (travel ? random(245, 335) : random(145, 195)),
    active: null,
  };
}
// A shark stays until the diver has left it far behind. Most sharks leave the
// diver alone. The others never give up.
export function rareShark(schedule, travel, player, yaw, roll = Math.random) {
  let s = schedule.active;
  // Nothing hunts in the deep trenches.
  if (!s && travel >= schedule.next && player.y >= -MUD_DEPTH) {
    s = patrols()[0];
    s.hostile = roll() < balance.hunters.sharkChance;
    s.sixgill = player.y < -SHARK_LIMIT;
    s.size = s.sixgill ? 4.6 : player.y < -18 ? 4.2 : 3.4;
    s.home.set(
      player.x + Math.sin(yaw) * 17,
      player.y + 0.4,
      player.z - Math.cos(yaw) * 17,
    );
    s.position.copy(s.home);
    limitShark(s);
    s.home.copy(s.position);
    s.heading = -yaw;
    s.fade = 0;
    s.depthDelay = random(8, 32);
    schedule.active = s;
  }
  if (!s) return null;
  if (outOfSight(s, player)) {
    Object.assign(schedule, scheduleShark(travel));
    return null;
  }
  return s;
}

// Three prawns face out of each end of the gap under a ledge. Their feeding
// trips are staggered so most of the group stays under the stone.
function foragePrawn(f, dt, player, time, tracked, moray, calm) {
  const ledge = localLedge(player.x, player.z);
  const relocating = f.home.x !== ledge.x || f.home.z !== ledge.z;
  if (relocating) {
    f.home.set(ledge.x, SAND_Y + 0.1, ledge.z);
    f.crossing = 0;
    f.fleeing = false;
  }
  const second = prawnLedge(ledge);
  if (second && moray && !moray.meal) {
    const p = moray.position;
    const near = (rock) =>
      Math.hypot(p.x - rock.x, p.y - SAND_Y, p.z - rock.z) < 1.9;
    if (near(ledge)) f.fleeing = true;
    else if (near(second)) f.fleeing = false;
  }
  // Stay at the new shelter during the eel's hunting trips.
  f.crossing = clamp(f.crossing + (f.fleeing ? dt : -dt) * 0.52, 0, 1);
  const u = f.crossing;
  const moving = u > 0 && u < 1;
  const rock = u > 0.5 ? second : ledge;
  const slot = f.prawnSlot;
  const side = slot % 2 ? -1 : 1;
  const angle = rock.angle;
  const phase = time * 0.46 + (slot * Math.PI) / 3;
  const across =
    (Math.floor(slot / 2) - 1) * 0.174 + 0.016 * Math.sin(phase * 4);
  const startled =
    !calm && !tracked && !relocating && player.distanceTo(f.position) < 1.8;
  const feed = tracked
    ? 1
    : startled
      ? 0
      : smoothstep(Math.cos(phase), 0.54, 0.94);
  // Slip out of the tunnel before crossing sideways around the supports.
  const travel = smoothstep(u, 0.17, 0.83);
  const clearance = smoothstep(Math.min(u, 1 - u), 0, 0.17);
  const along =
    side *
    (0.43 + 0.045 * Math.sin(phase * 3) + 0.68 * Math.max(feed, clearance));
  const centerX = ledge.x + travel * ((second?.x ?? ledge.x) - ledge.x);
  const centerZ = ledge.z + travel * ((second?.z ?? ledge.z) - ledge.z);
  const scale =
    ledge.scale + travel * ((second?.scale ?? ledge.scale) - ledge.scale);
  const x =
    centerX + scale * (across * Math.cos(angle) + along * Math.sin(angle));
  const z =
    centerZ + scale * (along * Math.cos(angle) - across * Math.sin(angle));
  const y =
    SAND_Y +
    0.102 +
    0.023 * Math.sin(phase * 6) +
    0.052 * feed +
    0.22 * clearance;
  const p = f.position;
  if (relocating) p.set(x, y, z);
  const { x: px, y: py, z: pz } = p;
  const rate = moving || startled ? 12 : 4;
  p.set(damp(p.x, x, rate, dt), damp(p.y, y, rate, dt), damp(p.z, z, rate, dt));
  f.speed = dt ? Math.hypot(p.x - px, p.y - py, p.z - pz) / dt : 0;
  f.flex = Math.min(1, f.speed * 0.8);
  f.heading = angle + (side * Math.PI) / 2 + 0.14 * Math.sin(phase * 3);
  if (moving && f.speed > 0.1) f.heading = Math.atan2(p.z - pz, px - p.x);
  f.sheltered = Math.hypot(p.x - rock.x, p.z - rock.z) < 0.72 * rock.scale;
  f.arrival = ledgeFade(Math.hypot(player.x - centerX, player.z - centerZ));
}

// Lobsters walk along the bottom like crabs. Cleaner shrimp hover and tail-flip.
export function forage(
  f,
  dt,
  player,
  yaw,
  time,
  id,
  park,
  tracked = false,
  moray,
) {
  if (f.i === PRAWN) return foragePrawn(f, dt, player, time, tracked, moray, park);
  if (isLobster(f.i)) return crawl(f, dt, player, yaw, tracked);
  if (Math.hypot(f.home.x - player.x, f.home.z - player.z) > LINE_METRES + 3)
    placeAhead(f, player, yaw);
  f.arrival = Math.min(1, f.arrival + dt * 2);
  const p = f.position,
    x = p.x,
    z = p.z;
  const a = time * 1.1 + id * 2.3;
  f.panic = Math.max(0, f.panic - dt);
  if (!park && !f.panic && player.distanceTo(p) < 1.55) f.panic = 1.5;
  const burst = Math.max(0, Math.cos(a * 1.26)) ** 28;
  f.flex = Math.max(burst, Math.max(0, (f.panic - 1.22) / 0.28));
  const escape = Math.min(1, f.panic * 1.75);
  p.x = damp(
    p.x,
    f.home.x + 0.18 * Math.sin(a) + 0.28 * burst + 0.56 * escape,
    7,
    dt,
  );
  p.z = damp(p.z, f.home.z + 0.14 * Math.cos(a) - 0.4 * escape, 6, dt);
  p.y = f.home.y + 0.068 * Math.sin(a * 2) + 0.084 * burst;
  f.heading = damp(f.heading, 0.27 * Math.sin(a) + escape * 0.43, 3, dt);
  f.incline = 0.06 * Math.cos(a * 2) - burst * 0.2;
  f.speed = Math.hypot(p.x - x, p.z - z) / Math.max(dt, 0.001);
}
