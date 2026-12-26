import * as T from "three";

// How the light changes over 24 hours. Between two rows everything blends, so
// the sun and the moon cross the sky and dusk fades slowly into night.
const { clamp, lerp, smoothstep } = T.MathUtils;

// The hour of "Golden hour", "High sun", "Sunset" and "Night".
export const HOURS = [7, 10.5, 18, 1];
// Which of the four an hour belongs to.
export function dayPart(hour) {
  if (hour < 5.5 || hour >= 19) return 3;
  return hour < 9 ? 0 : hour < 16.5 ? 1 : 2;
}

// Hour, colour overhead, colour at the horizon, colour of the light, and how
// dark it is: 0 by day and 1 at night.
const night = [0x050a1c, 0x14284a, [0.09, 0.22, 0.39], 1],
  noon = [0x2b84d8, 0xc6eafb, [1, 1, 1], 0];
const colours = [
  [0, ...night],
  [4.4, ...night],
  [5.2, 0x15234f, 0x5d5478, [0.24, 0.33, 0.5], 0.78],
  [5.9, 0x355292, 0xf2a37c, [0.84, 0.62, 0.6], 0.3],
  [7, 0x5b93cc, 0xffdcae, [1.23, 0.89, 0.68], 0],
  [9, 0x3a8ad4, 0xd6ebf0, [1.06, 0.98, 0.94], 0],
  [10.5, ...noon],
  [15, ...noon],
  [16.8, 0x4386c8, 0xffe0b0, [1.14, 0.92, 0.78], 0],
  [18, 0x4b4f93, 0xff9d6b, [1.18, 0.63, 0.53], 0],
  [18.6, 0x30356f, 0xd0687a, [0.72, 0.46, 0.52], 0.38],
  [19.4, 0x131c45, 0x41406f, [0.24, 0.31, 0.48], 0.8],
  [20.4, ...night],
  [24, ...night],
].map(([hour, top, low, light, dark]) => ({
  hour,
  top: new T.Color().setHex(top, T.LinearSRGBColorSpace),
  low: new T.Color().setHex(low, T.LinearSRGBColorSpace),
  haze: new T.Color(low),
  light: new T.Color(...light),
  dark,
}));
// The sun and the moon rise on the left of the first view and set on the right.
const path = (rows) =>
  rows.map(([hour, ...at]) => ({ hour, at: new T.Vector3(...at).normalize() }));
const sunPath = path([
  [4.6, -0.53, -0.32, -0.85],
  [7, -0.5, 0.24, -0.83],
  [10.5, -0.44, 0.78, -0.44],
  [13, 0.06, 0.88, -0.46],
  [15.6, 0.44, 0.58, -0.68],
  [18, 0.55, 0.11, -0.83],
  [19.6, 0.57, -0.22, -0.82],
]);
// Its hours run on past midnight.
const moonPath = path([
  [18.4, -0.6, -0.2, -0.8],
  [21, -0.44, 0.34, -0.83],
  [25, 0.42, 0.5, -0.75],
  [27, 0.55, 0.28, -0.79],
  [30, 0.62, -0.24, -0.78],
]);
function between(rows, hour) {
  let k = 1;
  while (k < rows.length - 1 && rows[k].hour < hour) k++;
  const a = rows[k - 1],
    b = rows[k];
  return [k - 1, clamp((hour - a.hour) / (b.hour - a.hour), 0, 1)];
}
// A smooth curve through all the points, without a jerk at any of them.
const before = new T.Vector3(),
  after = new T.Vector3();
function follow(rows, hour, out) {
  const [k, u] = between(rows, hour);
  const a = rows[k],
    b = rows[k + 1],
    first = rows[k - 1] ?? a,
    last = rows[k + 2] ?? b;
  const span = b.hour - a.hour;
  before
    .copy(b.at)
    .sub(first.at)
    .multiplyScalar(span / (b.hour - first.hour));
  after
    .copy(last.at)
    .sub(a.at)
    .multiplyScalar(span / (last.hour - a.hour));
  const s = u * u,
    c = s * u;
  return out
    .copy(a.at)
    .multiplyScalar(2 * c - 3 * s + 1)
    .addScaledVector(before, c - 2 * s + u)
    .addScaledVector(b.at, 3 * s - 2 * c)
    .addScaledVector(after, c - s)
    .normalize();
}

// The moon takes over at dusk and the sun at dawn, while both are too low to
// give any light.
const DUSK = 19,
  DAWN = 5;
const UP = new T.Vector3(0, 1, 0);
// In the equirectangular reef reflection, the bright opening is 29.5%
// of the way across. Rotate around Y only so the horizon stays level.
const reefBearing = (0.295 - 0.5) * 2 * Math.PI;
const state = {
  top: new T.Color(),
  low: new T.Color(),
  haze: new T.Color(),
  light: new T.Color(),
  dark: 0,
  sun: new T.Vector3(),
  refracted: new T.Vector3(),
  strength: 1,
  reflectionYaw: 0,
};
// The same object every time, filled in for this hour.
export function daylight(hour) {
  const [k, u] = between(colours, hour);
  const a = colours[k],
    b = colours[k + 1];
  for (const key of ["top", "low", "haze", "light"])
    state[key].lerpColors(a[key], b[key], u);
  state.dark = lerp(a.dark, b.dark, u);
  const isDay = hour >= DAWN && hour < DUSK;
  const { sun, refracted } = state;
  if (isDay) follow(sunPath, hour, sun);
  else follow(moonPath, hour < DUSK ? hour + 24 : hour, sun);
  // Below the horizon it gives no direct light.
  state.strength = smoothstep(sun.y, -0.03, 0.1);
  // Snell's law preserves the compass bearing and bends the light toward
  // the vertical in water. Neither direction depends on the camera.
  const x = sun.x / 1.333,
    z = sun.z / 1.333;
  refracted.set(x, Math.sqrt(1 - x * x - z * z), z);
  // In twilight the whole sky gives light, so it comes from straight above.
  refracted.lerp(UP, 1 - state.strength).normalize();
  // The reflection turns back across the reef while it is too dim to notice.
  const bearing = Math.atan2(-sun.z, sun.x);
  state.reflectionYaw =
    reefBearing + lerp(Math.PI / 2, bearing, state.strength);
  return state;
}
