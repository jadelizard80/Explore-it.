// Counts frames by their length in milliseconds, so that a frame costs one
// addition and no memory. The last slot holds every longer frame.
const SLOTS = 251;

export function createFrameStats(period = 60) {
  const counts = new Uint32Array(SLOTS);
  let frames = 0,
    seconds = 0;
  // The length that "share" of the frames do not exceed.
  function within(share) {
    let left = Math.ceil(frames * share),
      ms = 0;
    while ((left -= counts[ms]) > 0) ms++;
    return ms;
  }
  return {
    // Call once per frame. Returns a summary after each period, otherwise null.
    add(elapsed) {
      counts[Math.min(SLOTS - 1, Math.round(elapsed * 1000))]++;
      frames++;
      seconds += elapsed;
      if (seconds < period) return null;
      const summary = {
        fps: Math.round(frames / seconds),
        frame_ms_median: within(0.5),
        frame_ms_p95: within(0.95),
        frame_ms_p99: within(0.99),
        // Frames long enough to notice as a stutter.
        slow_frames: counts.subarray(50).reduce((sum, n) => sum + n, 0),
        frames,
      };
      counts.fill(0);
      frames = seconds = 0;
      return summary;
    },
  };
}
