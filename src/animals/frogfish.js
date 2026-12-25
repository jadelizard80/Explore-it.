import { MathUtils, Vector3 } from "three";
import { coralCrest, patchAt, spacing } from "../world/coral.js";
import { hasCoral, localBoulder, SAND_Y } from "../world/caves.js";

const tangent = new Vector3();

export function perchFrogfish(f) {
  const x = Math.floor(f.position.x / spacing);
  const z = Math.floor(f.position.z / spacing);
  let nearest = Infinity;
  f.perch = null;
  for (let i = x - 1; i <= x + 1; i++) {
    for (let j = z - 1; j <= z + 1; j++) {
      const patch = patchAt(i, j);
      const d = Math.hypot(patch.x - f.position.x, patch.z - f.position.z);
      if (d >= nearest || !hasCoral(patch)) continue;
      const rock = localBoulder(patch.x, patch.z);
      if (
        rock &&
        Math.hypot(rock.x - patch.x, rock.z - patch.z) <
          rock.radius + patch.width * 0.4
      )
        continue;
      nearest = d;
      f.perch = patch;
    }
  }
  if (!f.perch) return;
  f.along = MathUtils.randFloat(0.35, 0.65);
  f.direction = Math.random() < 0.5 ? -1 : 1;
  f.stride = Math.random() * Math.PI * 2;
  f.turnLeft = 0;
  f.arrival = 1;
  f.panic = f.wary = 0;
  crawlOnCoral(f, 0);
  f.home.copy(f.position);
  f.goal.copy(f.position);
}

export function crawlOnCoral(f, dt) {
  // Push forward in short fin strokes, then turn slowly at each end.
  const patch = f.perch;
  f.stride += dt * 4;
  const stroke = 1 - Math.cos(f.stride);
  const turn = Math.max(0, (f.turnLeft ?? 0) - dt);
  f.turnLeft = turn;
  f.speed = turn ? 0 : f.cruise * stroke;
  f.along += (f.direction * dt * f.speed) / patch.width;
  if (!turn && (f.along <= 0.28 || f.along >= 0.72)) {
    f.direction *= -1;
    f.turnLeft = 1.4;
  }
  coralCrest(patch, f.along, SAND_Y, f.position);
  coralCrest(patch, f.along + 0.004, SAND_Y, tangent).sub(f.position);
  const angle = Math.atan2(tangent.z, -tangent.x);
  const progress = MathUtils.smoothstep(f.turnLeft, 0, 1.4);
  f.heading = angle + Math.PI * (f.direction === 1 ? progress : 1 - progress);
  f.incline = MathUtils.damp(
    f.incline,
    f.direction *
      (1 - 2 * progress) *
      Math.atan2(tangent.y, Math.hypot(tangent.x, tangent.z)),
    5,
    dt,
  );
  // Set the belly just inside the branch tips so it rests on the thicker coral.
  f.position.y += f.size * 0.2 - patch.width * 0.032;
}
