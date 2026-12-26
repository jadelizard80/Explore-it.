import test from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { dayPart, daylight, HOURS } from "../src/world/daylight.js";

const copy = ({
  sun,
  refracted,
  light,
  top,
  low,
  dark,
  strength,
  reflectionYaw,
}) => ({
  sun: sun.clone(),
  refracted: refracted.clone(),
  colours: [light, top, low].flatMap((c) => c.toArray()),
  dark,
  strength,
  reflectionYaw,
});

test("The four times of day keep their own light and place in the sky", () => {
  assert.deepEqual(HOURS.map(dayPart), [0, 1, 2, 3]);
  const lights = [
    [1.23, 0.89, 0.68],
    [1, 1, 1],
    [1.18, 0.63, 0.53],
    [0.09, 0.22, 0.39],
  ];
  const places = [
    [-0.5, 0.24, -0.83],
    [-0.44, 0.78, -0.44],
    [0.55, 0.11, -0.83],
    [0.42, 0.5, -0.75],
  ];
  HOURS.forEach((hour, k) => {
    const now = daylight(hour);
    now.light
      .toArray()
      .forEach((v, n) => assert.ok(Math.abs(v - lights[k][n]) < 1e-9));
    assert.ok(now.sun.distanceTo(new Vector3(...places[k]).normalize()) < 1e-9);
    assert.equal(now.dark, +(k === 3));
    assert.equal(now.strength, 1);
  });
});

test("A whole day passes without a jump in the light", () => {
  const minute = 1 / 60;
  let last = copy(daylight(0));
  const order = [3];
  for (let n = 1; n <= 24 * 60; n++) {
    const hour = (n * minute) % 24;
    const now = copy(daylight(hour));
    now.colours.forEach((v, k) =>
      assert.ok(Math.abs(v - last.colours[k]) < 0.02, "colour at " + hour),
    );
    assert.ok(Math.abs(now.dark - last.dark) < 0.02, "darkness at " + hour);
    assert.ok(
      Math.abs(now.strength - last.strength) < 0.08,
      "strength at " + hour,
    );
    assert.ok(
      now.refracted.distanceTo(last.refracted) < 0.07,
      "light in the water at " + hour,
    );
    assert.ok(
      Math.abs(now.reflectionYaw - last.reflectionYaw) < 0.12,
      "reflection at " + hour,
    );
    // The moon replaces the sun only while both are below the horizon.
    if (now.sun.distanceTo(last.sun) > 0.03) {
      assert.ok(now.sun.y < 0 && last.sun.y < 0, "swap at " + hour);
      assert.equal(now.strength, 0);
      assert.equal(last.strength, 0);
    }
    last = now;
    if (order.at(-1) !== dayPart(hour)) order.push(dayPart(hour));
  }
  assert.deepEqual(order, [3, 0, 1, 2, 3]);
});

test("The sun rises on one side, stands high at noon and sets on the other side", () => {
  const at = (hour) => daylight(hour).sun.clone();
  assert.ok(at(5.3).y < 0 && at(6.5).y > 0 && at(17.8).y > 0 && at(18.9).y < 0);
  assert.ok(at(6.5).x < -0.3 && at(17.8).x > 0.3);
  assert.ok(at(12.5).y > at(9).y && at(12.5).y > at(16).y);
  // The moon follows the same way at night.
  assert.ok(at(20.5).x < 0 && at(20.5).y > 0 && at(3).x > 0 && at(3).y > 0);
});
