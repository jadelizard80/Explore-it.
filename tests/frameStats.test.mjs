import test from "node:test";
import assert from "node:assert/strict";
import { createFrameStats } from "../src/platform/frameStats.js";

test("Frames are summed up once per period, then counting starts again", () => {
  const stats = createFrameStats(1);
  const run = (lengths) => lengths.map((ms) => stats.add(ms / 1000)).filter(Boolean);
  // 90 fast frames, 9 slow ones and a hitch longer than the last slot.
  const lengths = [...Array(90).fill(8), ...Array(9).fill(20), 900];
  const [first, ...rest] = run(lengths);
  assert.deepEqual(rest, []);
  assert.deepEqual(first, {
    fps: 56,
    frame_ms_median: 8,
    frame_ms_p95: 20,
    frame_ms_p99: 20,
    slow_frames: 1,
    frames: 100,
  });
  const [second] = run(Array(63).fill(16));
  assert.equal(second.frame_ms_p99, 16);
  assert.equal(second.slow_frames, 0);
});
