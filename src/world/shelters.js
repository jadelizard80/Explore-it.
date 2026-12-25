import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  caveDistance,
  MOUTH,
  SAND_Y,
  ledgeAt,
  localLedge,
  prawnLedge,
  ledgeSpacing,
} from "./caves.js";
import { balance } from "../config/balance.js";
import { waitsForDiver } from "../animals/burrowing.js";
import { isCrab, isLobster, SHRIMP, walkerStyle } from "../data/catalog.js";

export { ledgeAt };
export const pebbleSpacing = 5;
export function pebbleAt(i, j) {
  const phase = i * 17.32 + j * 27.94;
  const x = i * pebbleSpacing + 0.95 + Math.sin(phase) * 0.86;
  const z = j * pebbleSpacing + 1.55 + Math.sin(phase * 1.71) * 0.83;
  const rock = localLedge(x, z);
  if (
    caveDistance(x, z) < MOUTH + 0.28 ||
    Math.hypot(x - rock.x, z - rock.z) < 1.55
  )
    return null;
  return { x, z, angle: phase, scale: 0.092 + 0.028 * Math.sin(phase * 2.47) };
}

function nearbyRock(p, range) {
  const rock = localLedge(p.x, p.z);
  if (Math.hypot(rock.x - p.x, rock.z - p.z) > range) return null;
  return rock;
}

// Crabs and lobsters share a ledge, each in a row of their own. Every other
// animal needs it to itself. Returns a free place, or -1 when it is taken.
function freeSlot(f, rock, school) {
  const taken = new Set();
  const style = walkerStyle(f.i);
  for (const other of school) {
    if (other === f || !other.refuge || other.meal) continue;
    const { x, z } = other.refuge.rock ?? other.refuge.goal;
    if (x !== rock.x || z !== rock.z) continue;
    const others = walkerStyle(other.i);
    if (!style || !others) return -1;
    if (style === others) taken.add(other.refuge.slot);
  }
  for (let k = 0; k < (style?.perRock ?? 1); k++) if (!taken.has(k)) return k;
  return -1;
}
// Distance along and across the tunnel from its middle.
function slotOffset(f, slot) {
  if (isCrab(f.i)) return [[0, 0.28, -0.28, 0.56, -0.56][slot % 5], -0.13];
  if (isLobster(f.i)) return [slot % 2 ? -0.34 : 0.34, 0.15];
  return [0, 0];
}

// A bolt for cover can be intercepted right up to the edge of the ledge.
export function takeCover(f, dt, player, chased, school = []) {
  const p = f.position;
  f.rest = Math.max(0, (f.rest ?? 0) - dt);
  // A crab or lobster that walked here on its own goes in without being scared.
  const calm = !!f.cover && !f.diverStill;
  f.cover = false;
  // Lobsters dart or run from danger instead. See lobsterEscape.js.
  const scared =
    !isLobster(f.i) &&
    (chased || (!f.noticedDiver && p.distanceTo(player) < 2.65));
  if (!f.refuge && !f.rest && f.arrival > 0.9 && (calm || scared)) {
    const rock = nearbyRock(p, chased ? 1.55 : 2.4);
    const slot = rock ? freeSlot(f, rock, school) : -1;
    if (slot >= 0 && caveDistance(p.x, p.z) > MOUTH + 0.35) {
      // Approach from the nearer open end, below the lip of the cap.
      const axis = new T.Vector3(Math.sin(rock.angle), 0, Math.cos(rock.angle));
      const center = new T.Vector3(rock.x, SAND_Y + 0.15, rock.z);
      const across = new T.Vector3(axis.z, 0, -axis.x);
      const [along, aside] = slotOffset(f, slot);
      const style = walkerStyle(f.i);
      const side = p.dot(axis) >= center.dot(axis) ? 1 : -1;
      f.refuge = {
        entrance: center
          .clone()
          .addScaledVector(axis, side * 0.86 * rock.scale),
        passing: true,
        goal: center
          .clone()
          .addScaledVector(axis, along * rock.scale)
          .addScaledVector(across, aside * rock.scale),
        rock,
        slot,
        start: p.clone(),
        wait: style
          ? T.MathUtils.randFloat(...style[calm ? "rest" : "hide"])
          : 3 + 2 * Math.random(),
      };
    }
  }
  const r = f.refuge;
  if (!r) return false;
  if (f.sheltered) {
    r.wait -= dt;
    if (waitsForDiver(f, player))
      r.wait = Math.max(r.wait, balance.lobsters.comeOut);
    f.speed = 0;
    if (r.wait > 0) return true;
    f.sheltered = false;
    r.leaving = true;
    r.passing = true;
  }
  const goal = r.passing ? r.entrance : r.leaving ? r.start : r.goal;
  const d = p.distanceTo(goal);
  f.speed = r.leaving ? 0.88 : f.i === SHRIMP ? 2.6 : 1.65;
  const step = Math.min(d, f.speed * dt);
  if (!isCrab(f.i)) {
    const heading = Math.atan2(goal.z - p.z, p.x - goal.x);
    const delta = heading - f.heading;
    f.heading += T.MathUtils.clamp(
      Math.atan2(Math.sin(delta), Math.cos(delta)),
      -dt * 9,
      dt * 9,
    );
    // Lobsters walk in with a straight tail. Shrimp flick theirs.
    f.flex = isLobster(f.i) ? 0 : r.leaving ? 0.15 : 0.9;
    f.incline = 0;
  }
  if (d > 0) p.lerp(goal, step / d);
  if (d <= step) {
    if (r.passing) r.passing = false;
    else if (r.leaving) {
      f.refuge = null;
      f.rest = 6;
      f.walking = false;
    } else f.sheltered = true;
  }
  return true;
}

// A low, uneven cap rests on two stones, leaving an open crevice.
function stone(x, y, z, w, h, d, tilt) {
  const g = new T.DodecahedronGeometry(1, 1);
  const p = g.attributes.position,
    colors = [];
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i),
      b = p.getY(i),
      c = p.getZ(i);
    const noise =
      Math.sin(a * 8 + 3 * c) * Math.sin(c * 6 + b * 5) +
      0.55 * Math.sin(a * 19 - b * 17 + c * 14);
    const k = 1 + 0.089 * noise;
    p.setXYZ(
      i,
      x + w * a * k,
      y + h * (Math.sign(b) * Math.abs(b) ** 0.68 + 0.12 * noise) + tilt * a,
      z + d * c * k,
    );
    const tint = new T.Color(0x75665a).lerp(
      new T.Color(0x788653),
      T.MathUtils.smoothstep(b + 0.27 * noise, 0.27, 0.95),
    );
    tint.multiplyScalar(
      (0.79 + 0.22 * noise + 0.18 * b) *
        T.MathUtils.smoothstep(p.getY(i) + 0.17, 0, 0.68),
    );
    colors.push(tint.r, tint.g, tint.b);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
export function ledgeGeometry() {
  return mergeGeometries([
    stone(-0.68, 0.12, -0.06, 0.34, 0.39, 0.56, 0.05),
    stone(0.66, 0.13, -0.12, 0.36, 0.4, 0.53, -0.04),
    stone(0, 0.54, 0, 1, 0.19, 0.7, 0.032),
    stone(0.76, 0.03, 0.39, 0.23, 0.17, 0.26, -0.04),
    stone(-0.89, 0, 0.42, 0.29, 0.14, 0.23, 0),
    stone(-0.28, 0.7, -0.08, 0.42, 0.11, 0.37, 0.01),
  ]);
}

export function ledgeFade(distance) {
  return 1 - T.MathUtils.smoothstep(distance, 11, 16);
}

export function createShelters(scene, sand) {
  const rocks = ledgeGeometry();
  const mesh = new T.InstancedMesh(
    rocks,
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 1,
      bumpMap: sand,
      bumpScale: 0.045,
    }),
    18,
  );
  const pebbles = new T.InstancedMesh(
    stone(0, 0.09, 0, 1, 0.62, 0.8, 0.09),
    mesh.material,
    81,
  );
  const shadow = new T.InstancedMesh(
    new T.PlaneGeometry(2.65, 2.15).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.012,.062,.065,.84*(1.-smoothstep(.17,.5,length(v-.5))));}`,
    }),
    99,
  );
  shadow.renderOrder = -3;
  scene.add(mesh, pebbles, shadow);
  const obj = new T.Object3D();

  return (camera, hide) => {
    mesh.visible =
      pebbles.visible =
      shadow.visible =
        !hide && camera.position.y > SAND_Y;
    if (!mesh.visible) return;
    shadow.count = 0;
    function scatter(layer, spacing, radius, at) {
      const i = Math.round(camera.position.x / spacing),
        j = Math.round(camera.position.z / spacing);
      layer.count = 0;
      for (let a = i - radius; a <= i + radius; a++)
        for (let b = j - radius; b <= j + radius; b++) {
          const rock = at(a, b);
          if (!rock) continue;
          draw(layer, rock);
          if (layer === mesh) {
            const small = prawnLedge(rock);
            if (small) draw(layer, small);
          }
        }
    }
    function draw(layer, rock) {
      obj.position.set(rock.x, SAND_Y + 0.009, rock.z);
      const distance = camera.position.distanceTo(obj.position);
      if (distance >= 16) return;
      obj.rotation.y = rock.angle;
      const fade = ledgeFade(distance);
      const size = rock.scale * fade;
      obj.scale.set(size, layer === mesh ? 0.92 * fade : size, size);
      obj.updateMatrix();
      layer.setMatrixAt(layer.count++, obj.matrix);
      shadow.setMatrixAt(shadow.count++, obj.matrix);
    }
    scatter(mesh, ledgeSpacing, 1, ledgeAt);
    scatter(pebbles, pebbleSpacing, 4, pebbleAt);
    for (const m of [mesh, pebbles, shadow]) {
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  };
}
