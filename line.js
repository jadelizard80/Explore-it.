// Net and sonar ranges are measured from the diver or boat in world metres.
export const LINE_METRES = 20;
export const RADAR_SCALE = 132 / LINE_METRES;
export function inRange(player, point) {
  return player.distanceToSquared(point) <= LINE_METRES ** 2;
}

// Sweep the opening along the sight ray so fast shots also work at low frame rates.
// Sample along the fish's spine to account for its heading and length.
export const NET_RADIUS = 0.37;
export function hitDistance(player, ray, from, to, f) {
  if (!inRange(player, f.position)) return Infinity;
  const center = f.position.clone().sub(player);
  const radius = NET_RADIUS + Math.min(0.23, 0.12 * f.size);
  let first = Infinity;
  for (let i = -2; i <= 2; i++) {
    const offset = i * f.size * 0.16;
    const point = center.clone();
    point.x -= offset * Math.cos(f.heading) * Math.cos(f.incline);
    point.y += offset * Math.sin(f.incline);
    point.z += offset * Math.sin(f.heading) * Math.cos(f.incline);
    const depth = point.dot(ray);
    if (depth < 0.25 || depth < from || depth > to) continue;
    if (point.lengthSq() - depth * depth <= radius * radius)
      first = Math.min(first, depth);
  }
  return first;
}
