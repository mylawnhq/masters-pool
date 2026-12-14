"use strict";
// Map wall time to the original physics clock. Scoring always uses the original shot.
const Moments = (() => {
  function timeline(course, from, result, reduced = false) {
    const rate = result.put ? 1.12 : 1.65,
      path = result.path,
      end = path.at(-1)[3];
    let gap = Infinity,
      when = 0;
    const pin = course.pin,
      level = course.height(pin.x, pin.z);
    for (const [x, y, z, t] of path) {
      const d = Math.hypot(x - pin.x, z - pin.z, y - level);
      if (d < gap) {
        gap = d;
        when = t;
      }
    }
    const close =
      !result.bad &&
      (!result.put || course.distance(from) >= 2) &&
      gap <= (result.put ? 0.24 : 1) &&
      when > 0.45;
    // The entire airborne window has the same clock for every spin choice.
    const contact = (result.landing?.t || 0) / rate;
    const duration =
      close && !reduced
        ? Math.min(1.05, Math.max(0, when / rate - contact))
        : 0;
    const slow = duration > 0;
    const entry = when / rate - duration;
    const reach = entry + duration * 2.25;
    const speed = duration ? 1 / 2.25 : 1;
    function at(sec) {
      const elapsed =
        rate *
        (sec <= entry
          ? sec
          : sec <= reach
            ? entry + (sec - entry) * speed
            : entry + duration + sec - reach);
      const progress = slow
        ? Math.min(1, Math.max(0, (sec - entry) / (reach - entry)))
        : 0;
      const zoom = progress * progress * (3 - 2 * progress);
      return {
        elapsed,
        zoom,
        drop: result.sunk
          ? Math.min(1, Math.max(0, (elapsed - end) / 0.19))
          : 0,
        done: elapsed > end + rate * (close ? 0.75 : 0.32),
      };
    }
    let beats = [];
    if (close)
      for (let s = Math.max(0, reach - 2.35); s < reach - 0.11;) {
        const pct = 1 - (reach - s) / 2.35;
        beats.push({ s, pct });
        s += 0.73 - 0.34 * pct;
      }
    return { at, close, beats, reach, slow };
  }
  return { timeline };
})();
if (typeof module !== "undefined") module.exports = Moments;
