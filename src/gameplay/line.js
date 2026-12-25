// Sonar range and encounter spacing in world metres. Net and gun ranges are
// set in balance.js.
export const LINE_METRES = 20;
export const RADAR_SCALE = 132 / LINE_METRES;
export function inRange(player, point, range = LINE_METRES) {
  return player.distanceToSquared(point) <= range ** 2;
}

// Sweep the opening along the sight ray so fast shots also work at low frame rates.
// Sample along the fish's spine to account for its heading and length.
export const NET_RADIUS = 0.37;
export function hitDistance(
  player,
  ray,
  from,
  to,
  f,
  previousPosition,
  range = LINE_METRES,
  opening = NET_RADIUS,
) {
  if (!inRange(player, f.position, range)) return Infinity;
  const center = f.position.clone().sub(player);
  // Solve the crossing in the moving fish's frame. A charging fish may
  // already be behind the previous net position by the end of this frame.
  const motion = previousPosition
    ? f.position.clone().sub(previousPosition)
    : null;
  const advance = motion ? motion.dot(ray) : 0;
  const radius = opening + (f.girth ?? Math.min(0.23, 0.12 * f.size));
  let first = Infinity;
  for (let i = -2; i <= 2; i++) {
    const offset = i * f.size * 0.16;
    const point = center.clone();
    point.x -= offset * Math.cos(f.heading) * Math.cos(f.incline);
    point.y += offset * Math.sin(f.incline);
    point.z += offset * Math.sin(f.heading) * Math.cos(f.incline);
    if (motion) {
      const relativeSpeed = to - from - advance;
      if (relativeSpeed <= 0) continue;
      const remaining = (to - point.dot(ray)) / relativeSpeed;
      if (remaining < 0 || remaining > 1) continue;
      point.addScaledVector(motion, -remaining);
    }
    const depth = point.dot(ray);
    if (depth < 0.25 || depth < from || depth > to) continue;
    if (point.lengthSq() - depth * depth <= radius * radius)
      first = Math.min(first, depth);
  }
  return first;
}
