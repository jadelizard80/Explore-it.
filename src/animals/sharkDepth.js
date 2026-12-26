import { MUD_DEPTH } from "../world/deepTrench.js";

export const SHARK_LIMIT = 50;
export const SIXGILL = "Bluntnose Sixgill Shark";
export function inSharkRange(s, y) {
  return s.sixgill ? y < -SHARK_LIMIT && y >= -MUD_DEPTH : y >= -SHARK_LIMIT;
}

// Keep the entire silhouette inside its patrol zone, including the nose
// and tail during steep turns. Keep a level course alongside the boundary.
export function limitShark(s) {
  const half = (s.size ?? 4.2) / 2;
  const margin = half * 0.36;
  const low = (s.sixgill ? -MUD_DEPTH : -SHARK_LIMIT) + margin;
  const high = s.sixgill ? -SHARK_LIMIT - margin : Infinity;
  const y = Math.min(high, Math.max(low, s.position.y));
  s.position.y = y;
  const angle = Math.asin(Math.min(1, (y - low) / half, (high - y) / half));
  s.pitch = Math.max(-angle, Math.min(angle, s.pitch ?? 0));
}
