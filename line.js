// Casting and sonar ranges are measured from the diver or boat in world metres.
export const LINE_METRES = 20;
export const RADAR_SCALE = 132 / LINE_METRES;
export function inRange(player, point) {
  return player.distanceToSquared(point) <= LINE_METRES ** 2;
}
export function limitCast(player, point) {
  return point.sub(player).clampLength(0, LINE_METRES).add(player);
}
