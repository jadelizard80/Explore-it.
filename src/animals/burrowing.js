import * as T from "three";
import {
  CRAB,
  BLUE_CRAB,
  isCrab,
  LOBSTER,
  AMERICAN_LOBSTER,
  isLobster,
} from "../data/catalog.js";
import { STONEFISH, OCTOPUS, RAY, sandHeight } from "../gameplay/hazards.js";
import { SAND_Y, MOUTH, caveDistance, localLedge } from "../world/caves.js";

export function canBurrow(id) {
  return (
    isCrab(id) ||
    isLobster(id) ||
    id === OCTOPUS ||
    id === RAY ||
    id === STONEFISH
  );
}

export function leaveSand(f) {
  if (f.dig) f.position.y = f.dig.start;
  f.dig = null;
  f.buried = false;
  f.digDelay = T.MathUtils.randFloat(8, 16);
}

// Keep the contact and sonar point at the sand surface, even as the
// animal's body sinks below it. Only the exposed stonefish can still be netted.
export function burrow(f, dt, player, chased = false) {
  if (!canBurrow(f.i) || f.refuge || f.prey || f.arrival < 0.9) return false;
  const stone = f.i === STONEFISH,
    ray = f.i === RAY;
  const p = f.position;
  if (!f.dig) {
    if (f.digDelay === undefined)
      f.digDelay = stone ? 2 : T.MathUtils.randFloat(6, 14);
    f.digDelay -= dt;
    const distance = player.distanceTo(p);
    if (distance > 16 || p.y > SAND_Y + 1.65) return false;
    if (f.digDelay > 0 && !(f.digDelay < 6 && (chased || distance < 2.55)))
      return false;
    const rock = localLedge(p.x, p.z);
    if (
      caveDistance(p.x, p.z) < MOUTH + (ray ? 1.55 : stone ? 0.4 : 0.65) ||
      Math.hypot(p.x - rock.x, p.z - rock.z) < (ray ? 2 : 1.15) * rock.scale
    )
      return false;
    f.dig = {
      start: p.y,
      elapsed: 0,
      duration: ray ? 1.65 : stone ? 1.15 : 0.95,
      wait: stone ? 8 : T.MathUtils.randFloat(3, 5),
      depth: 0,
    };
  }
  const b = f.dig;
  b.elapsed += dt;
  const t =
    Math.min(b.elapsed, 2 * b.duration + b.wait - b.elapsed) / b.duration;
  if (t <= 0) {
    leaveSand(f);
    return false;
  }
  b.depth = T.MathUtils.smoothstep(t, 0, 1);
  p.y = T.MathUtils.lerp(
    b.start,
    sandHeight,
    T.MathUtils.smoothstep(t, 0, 0.62),
  );
  f.speed = 0;
  f.buried = b.depth > 0.82;
  return true;
}

// Forward offset, half eye spacing, eye radius and socket colour in model units.
const eyeProfiles = {
  [BLUE_CRAB]: [0.205, 0.077, 0.02, 0x51604f],
  [CRAB]: [0.085, 0.079, 0.018, 0xb74525],
  [LOBSTER]: [0.262, 0.063, 0.017, 0xbb6330],
  [AMERICAN_LOBSTER]: [0.262, 0.063, 0.017, 0x4a3a26],
  [RAY]: [0.155, 0.049, 0.022, 0xb89555],
  [OCTOPUS]: [0.135, 0.084, 0.035, 0xad5630],
  [STONEFISH]: [0.23, 0.069, 0.032, 0x836d48],
};
const sphere = new T.SphereGeometry(1, 16, 12);
const pupil = new T.MeshStandardMaterial({ color: 0x06101b, roughness: 0.2 });
const glint = new T.MeshBasicMaterial({ color: 0xe5ffff });
function peekingEyes(id) {
  const [forward, spread, radius, color] = eyeProfiles[id];
  const skin = new T.MeshStandardMaterial({ color });
  const stalk = isCrab(id) || isLobster(id);
  const iris = stalk
    ? pupil
    : new T.MeshStandardMaterial({
        color: id === RAY ? 0x98cfc4 : 0xf0bc4b,
        roughness: 0.3,
      });
  const pair = new T.Group();
  for (const side of [-1, 1]) {
    const eye = new T.Group();
    pair.add(eye);
    eye.scale.setScalar(radius);
    eye.position.set(-forward, 0, side * spread);
    function oval(mat, x, y, z, w, h, d) {
      mat.clippingPlanes = floor;
      const part = new T.Mesh(sphere, mat);
      part.position.set(x, y, z * side);
      part.scale.set(w, h, d);
      eye.add(part);
    }
    const rise = stalk ? 1.25 : 0.52;
    oval(skin, 0, -0.45, 0, stalk ? 0.82 : 1.38, 1.95, stalk ? 0.8 : 1.18);
    oval(iris, -0.24, rise, 0.19, 1, 1, 1);
    if (!stalk)
      oval(
        pupil,
        -0.43,
        rise + 0.34,
        0.43,
        0.85,
        id === OCTOPUS ? 0.34 : 0.66,
        0.76,
      );
    oval(glint, -0.83, rise + 0.78, 0.46, 0.18, 0.18, 0.18);
  }
  return pair;
}

const floor = [new T.Plane(new T.Vector3(0, 1, 0), -SAND_Y)];
export function sandCover(scene, animal, id, sand, common, water) {
  animal.traverse((part) => {
    if (!part.isMesh || part === animal.userData.shadow) return;
    for (const mat of [part.material].flat()) mat.clippingPlanes = floor;
  });
  const geometry = new T.PlaneGeometry(2, 2, 24, 24).rotateX(-Math.PI / 2);
  const material = new T.ShaderMaterial({
    uniforms: { ...common, sand: { value: sand }, digging: { value: 0 } },
    transparent: true,
    vertexShader: `uniform float digging,time;
      varying vec3 world; varying float radius;
      void main(){
        vec3 p=position;
        radius=length(p.xz);
        float ripple=sin(29.*radius-time*8.)*digging;
        p.y=(1.-smoothstep(.15,1.,radius))*(.85+.12*sin(8.*p.x+4.*p.z)+.23*ripple);
        world=(modelMatrix*vec4(p,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:
      water +
      `
      uniform sampler2D sand;
      varying vec3 world; varying float radius;
      void main(){
        if(radius>=1.)discard;
        vec2 hit=world.xz;
        float shimmer=rippleLight(world);
        vec3 color=texture2D(sand,hit*.22).rgb*vec3(.63,.96,1.12)*(.9+.46*shimmer);
        color*=light*(1.14-.44*smoothstep(.15,.75,radius));
        float d=distance(cameraPosition,world);
        gl_FragColor=vec4(color,(1.-smoothstep(.62,1.,radius))*(1.-smoothstep(7.,15.,d)));
      }`,
  });
  const mound = new T.Mesh(geometry, material);
  mound.visible = false;
  const eyes = peekingEyes(id);
  eyes.visible = false;
  scene.add(mound, eyes);
  const ray = id === RAY,
    stone = id === STONEFISH;
  return (f, show) => {
    mound.visible = !!(show && f.dig && animal.visible);
    eyes.visible = false;
    if (!mound.visible) return;
    const depth = f.dig.depth;
    const sink = T.MathUtils.smoothstep(depth, ray ? 0.39 : 0, 1);
    animal.position.y -=
      sink * (stone ? 0.26 : 0.16 + (ray ? 0.125 : 0.24) * f.size);
    animal.userData.speed.value *= 1 - depth;
    if (animal.userData.shadow) animal.userData.shadow.visible = false;
    const radius =
      (ray ? 0.54 : id === BLUE_CRAB ? 0.85 : id === CRAB ? 0.47 : 0.65) *
      f.size *
      Math.sqrt(sink);
    mound.position.set(f.position.x, SAND_Y + 0.005, f.position.z);
    mound.rotation.y = isCrab(id)
      ? animal.rotation.y + (id === CRAB ? Math.PI / 2 : 0)
      : f.heading;
    mound.scale.set(
      radius,
      (stone ? 0.046 : 0.115) * sink,
      radius * (ray ? 1 : 0.64),
    );
    material.uniforms.digging.value = 4 * sink * (1 - sink);
    // Keep the eyes above the moving sand while the body is clipped below it.
    const reveal = T.MathUtils.smoothstep(sink, stone ? 0.62 : 0.42, 0.83);
    if (!reveal) return;
    eyes.visible = true;
    eyes.rotation.y = mound.rotation.y;
    eyes.scale.setScalar(f.size);
    const [forward, , eyeSize] = eyeProfiles[id];
    for (const eye of eyes.children) {
      const x = (-forward * f.size) / radius;
      const z = (eye.position.z * f.size) / mound.scale.z;
      const r = Math.hypot(x, z);
      const height =
        (1 - T.MathUtils.smoothstep(r, 0.15, 1)) *
        (0.85 + 0.12 * Math.sin(8 * x + 4 * z));
      eye.position.y = (mound.scale.y * height) / f.size;
    }
    eyes.position.copy(mound.position);
    eyes.position.y -= eyeSize * f.size * 2.5 * (1 - reveal);
  };
}
