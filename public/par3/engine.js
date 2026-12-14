"use strict";
const Golf = (() => {
  const grids =
    typeof GreenTerrain !== "undefined"
      ? GreenTerrain
      : require("./terrain.js");
  // Separable Catmull–Rom gives continuous first derivatives across samples.
  function cubic(a, b, c, d, t) {
    return (
      b +
      0.5 *
        t *
        (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
    );
  }
  function row(v, j, t) {
    return cubic(v[j - 1], v[j], v[j + 1], v[j + 2], t);
  }
  function interpolate(v, x, z) {
    x += 25;
    z += 25;
    const k = Math.floor(x),
      l = Math.floor(z),
      j = k + 51 * l,
      t = x - k;
    return cubic(
      row(v, j - 51, t),
      row(v, j, t),
      row(v, j + 51, t),
      row(v, j + 102, t),
      z - l,
    );
  }
  // Hole, name, stock yardage, wind reference bearing.
  const holes = [
    [4, "Flowering Crab Apple", 240, 320],
    [6, "Juniper", 180, 150],
    [12, "Golden Bell", 155, 225],
    [16, "Redbud", 170, 345],
  ];
  // Thu–Sun practice marker estimates and pin translations, see COURSE.md.
  const setups = [
    [
      [236, 13, -7.5],
      [177, -7, -10.75],
      [155, -1, -1],
      [170, 12, 3],
    ],
    [
      [240, 4, -0.5],
      [181, -9, 7.5],
      [152, 6, -7],
      [172, -4, 0],
    ],
    [
      [232, -12, 3],
      [176, -12, -9.75],
      [158, -10, 7.5],
      [164, 3, -10],
    ],
    [
      [230, -10, -11.5],
      [178, 12, -3.25],
      [150, 11, -8.75],
      [163, -9, -9],
    ],
  ];
  const clubs = [
    ["3W", 258],
    ["5W", 236],
    ["4I", 215],
    ["5I", 201],
    ["6I", 187],
    ["7I", 174],
    ["8I", 160],
    ["9I", 147],
    ["PW", 132],
    ["GW", 115],
    ["SW", 95],
    ["LW", 75],
    ["Pitch", 45],
    ["Chip", 20],
    ["Touch", 8],
    ["Putter", 0],
  ];
  const { max, min, abs, sin, cos, hypot, sqrt, exp, atan2, PI } = Math,
    rad = PI / 180,
    clamp = (x, a, b) => min(b, max(a, x)),
    mix = (a, b, t) => a + (b - a) * t;
  function smooth(x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  }
  function course(i, setup, wx) {
    const [number, name, base, bearing] = holes[i],
      [tee, px, pz, tx = 0] = setup[i],
      pin = { x: px, z: pz },
      start = { x: tx, z: tee };
    // Local axes in yards. Negative z is long and negative x is left from the tee.
    const ellipse = (x, z, a, b, rx, rz, skew = 0) =>
      hypot((x - a) / rx, (z - b + skew * (x - a)) / rz);
    const [levels, edge] = grids[i];
    function green(x, z) {
      const u = clamp(x, -23, 23),
        v = clamp(z, -23, 23);
      if (abs(x) > 36 || abs(z) > 36) return 4;
      return 1 + (hypot(x - u, z - v) - interpolate(edge, u, v) * 0.01) / 8;
    }
    function surface(x, z) {
      return interpolate(levels, clamp(x, -23, 23), clamp(z, -23, 23)) * 0.0001;
    }
    const pits = [
      [
        [9, 13, 10, 7, 0.24],
        [4, 16, 5.8, 5.8, 0.32],
        [15, 10, 5.4, 6.3, 0.25],
        [-20.6, 4, 3.6, 9, 0.32],
        [-19, 10, 3.6, 5, -0.26],
      ],
      [
        [-8, 18.8, 7, 4.6, -0.22],
        [-14, 16, 5.5, 4, -0.54],
        [-1, 19, 6.4, 4, 0.03],
        [-3, 16, 3.5, 3.6, -0.38],
      ],
      [
        [-4.5, 12.85, 4.25, 1.95, 0.12],
        [1.1, 11.45, 4.35, 2.12, 0.25],
        [-9, -9.25, 5.9, 2.92, 0.22],
        [4.6, -13, 5.85, 2.9, 0.22],
      ],
      [
        [-14, -4, 4.9, 4.1, -0.53],
        [14, 15, 4.5, 6.9, 0.75],
        [12, -15, 5.2, 8, 0.98],
        [7, -19, 5, 4, 0.28],
      ],
    ][i];
    function sand(x, z) {
      if (abs(z) > 32 || abs(x) > 32) return 10;
      let v = 10;
      for (let j = 0; j < pits.length; j++) {
        let [a, b, rx, rz, k] = pits[j];
        v = min(v, ellipse(x, z, a, b, rx, rz, k));
      }
      return max(
        v + 0.047 * sin(x * 0.65 + z * 0.42) * cos(z * 0.75),
        1 + (1.065 - green(x, z)) * 3,
      );
    }
    function shore(x, z) {
      if (i === 2) {
        const bend = 22.95 - 0.29 * x - 1.55 * sin(x * 0.14);
        const creek = abs(z - bend) - 6.2 - 0.6 * cos(x * 0.16);
        const pond = (ellipse(x, z, -86, 40, 33, 17, 0.18) - 1) * 17;
        return min(creek, pond);
      }
      if (i === 3) {
        // Pond pinches beside the green, then curves outward into the line of play.
        const right =
          -21.5 +
          23.8 * smooth((z - 2) / 36) +
          7 * smooth((z - 45) / 62) +
          1.55 * sin(z * 0.095);
        const left = -38.5 + 14 * smooth((z - 45) / 90) + 2 * sin(z * 0.05);
        const edge = max(x - right, left - x);
        return max(
          edge,
          -19 - z + 0.038 * (x + 25) ** 2,
          z - 145 + 0.032 * (x + 6) ** 2,
        );
      }
      return 99;
    }
    // Last wet point along the straight target line. Wind and curvature
    // are deliberately excluded from this rangefinder reading.
    function clearCarry(b, aim) {
      if (i < 2) return null;
      const theta = angle(b) + aim * rad,
        dx = sin(theta),
        dz = -cos(theta);
      const wetAt = (d) => shore(b.x + dx * d, b.z + dz * d) < 0;
      const limit = distance(b) + 24;
      if (wetAt(limit)) return null;
      for (let d = limit - 0.25; d > 0; d -= 0.25) {
        if (!wetAt(d)) continue;
        let hi = d + 0.25;
        for (let j = 0; j < 10; j++) {
          const mid = (hi + d) / 2;
          if (wetAt(mid)) d = mid;
          else hi = mid;
        }
        return hi;
      }
      return null;
    }
    function teePad(x, z) {
      const width = [8.5, 9.6, 10.4, 8.8][i],
        length = [16, 13, 14, 15][i];
      return max(
        abs(x - tx + (z - tee) * (i === 2 ? 0.095 : 0)) - width,
        abs(z - tee) - length,
      );
    }
    function height(x, z) {
      let g = green(x, z),
        s = sand(x, z),
        r = shore(x, z);
      // All elevations are in yards. Fixed contours depend only on position.
      let h = g < 2.19 ? surface(x, z) : 0;
      const lip = smooth((-z - 17) / 36);
      let outer =
        0.19 * sin(0.12 * x + 0.053 * z) +
        0.15 * cos(z * 0.19) +
        0.09 * sin(0.26 * x + 0.17 * z);
      if (i === 0)
        outer +=
          6 * smooth((z - 58) / (tee - 79)) +
          2.5 * lip +
          3.5 * smooth((abs(x) - 29) / 39) -
          1.1 * smooth((z - 32) / 30) * smooth((140 - z) / 27);
      if (i === 1)
        outer +=
          19 * smooth((z - 70) / (tee - 84)) +
          3 * lip +
          3.6 * smooth((-x - 24) / 31) -
          1.1 * smooth((z - 21) / 14) * smooth((115 - z) / 37);
      if (i === 2) {
        outer +=
          2 * smooth((z - 82) / (tee - 100)) +
          5.6 * smooth((-z - 9 - 0.27 * x) / 23) +
          3 * smooth((x - 36) / 38);
        if (z > 22)
          outer -= 1.02 * smooth((z - 22) / 11) * smooth((tee - z - 12) / 58);
      }
      if (i === 3)
        outer +=
          3 * smooth((z - 84) / (tee - 100)) +
          2.1 * lip +
          7.5 * smooth((-x - 36) / 36) +
          3.1 * smooth((x - 19) / 31);
      h =
        mix(h, outer, smooth((g - 1.02) / 1.17)) -
        (i === 0 ? 1.42 : 0.94) * smooth((1.19 - s) / 0.67);
      // Ease the short grass down to the near bank so the tee can see the creek.
      if (
        i === 2 &&
        z > 22.95 - 0.29 * x - 1.55 * sin(x * 0.14) &&
        r >= 0 &&
        abs(x) < 55
      ) {
        let relief = -1.41 + 0.024 * r;
        h = mix(
          h,
          min(h, relief),
          (1 - smooth((r - 15) / 34)) * (1 - smooth((abs(x) - 22) / 33)),
        );
      }
      if (r < 4) h = mix(-1.42 + min(0, r) * 0.38, h, smooth(r / 4));
      return mix(h, [6, 19, 2, 3][i], smooth((3 - teePad(x, z)) / 3));
    }
    function lie(x, z) {
      return shore(x, z) < 0
        ? "Water"
        : sand(x, z) < 1
          ? "Bunker"
          : green(x, z) <= 1
            ? "Green"
            : green(x, z) < 1.13
              ? "Fringe"
              : teePad(x, z) < 0
                ? "Tee"
                : abs(x) > [31, 35, 57, 39][i] || z < -26
                  ? "Rough"
                  : "Fairway";
    }
    function slope(x, z) {
      if (green(x, z) < 0.965)
        return [
          (surface(x + 0.1, z) - surface(x - 0.1, z)) * 5,
          (surface(x, z + 0.1) - surface(x, z - 0.1)) * 5,
        ];
      return [
        (height(x + 0.1, z) - height(x - 0.1, z)) * 5,
        (height(x, z + 0.1) - height(x, z - 0.1)) * 5,
      ];
    }
    const distance = (b) => hypot(b.x - px, b.z - pz),
      angle = (b) => atan2(px - b.x, b.z - pz),
      wind = (wx.dir + 180 - bearing) * rad;
    function info(b) {
      let l = lie(b.x, b.z),
        dist = distance(b),
        put = l === "Green",
        factor = l === "Bunker" ? 0.62 : l === "Rough" ? 0.82 : 1;
      let range = (k) =>
        k === 15
          ? max(2, dist * 1.45 + max(0, height(px, pz) - height(b.x, b.z)) * 16)
          : clubs[k][1] * factor;
      let elevation = height(px, pz) - height(b.x, b.z);
      let plays = put
        ? dist
        : max(dist * 0.6, dist + elevation * (dist > 190 ? 1.8 : 1.3));
      let k = put ? 15 : 14;
      while (k > 0 && range(k) < plays * 1.015) k--;
      return { l, dist, put, k, range, plays };
    }
    function shot(b, u) {
      let { k, p, a, aim, shape, spin } = u,
        { put, range, l, dist } = info(b);
      if (
        (u.spin !== undefined &&
          (put ||
            !Array.isArray(u.spin) ||
            u.spin.length !== 2 ||
            !Number.isFinite(u.spin[0]) ||
            !Number.isFinite(u.spin[1]) ||
            hypot(...u.spin) > 1.00000001)) ||
        ![k, p, a, aim, shape].every(Number.isFinite) ||
        !Number.isInteger(k) ||
        k < 0 ||
        k > 15 ||
        put !== (k === 15) ||
        p < 0 ||
        p > 1 ||
        abs(a) > 1 ||
        abs(aim) > 180 ||
        abs(shape) > 1
      )
        throw Error("Invalid swing");
      let theta = angle(b) + (aim + a * (put ? 4 : 6)) * rad,
        dx = sin(theta),
        dz = -cos(theta),
        x = b.x,
        z = b.z,
        y = height(x, z),
        path = [[x, y, z, 0]],
        t = 0,
        vx = 0,
        vz = 0,
        wet = false,
        sunk = false,
        carry = 0,
        landing = null;
      const friction = 0.565 + min(0.6, wx.rain * 0.12);
      if (!put) {
        let len =
            range(k) *
            max(0.025, p) *
            (1 - 0.11 * abs(a)) *
            (1 + 0.001 * (wx.temp - 70)),
          apex = max(
            0.35,
            len *
              (l === "Bunker" && k >= 9
                ? 0.56
                : k < 3
                  ? 0.13
                  : k < 9
                    ? 0.18
                    : k < 13
                      ? 0.25
                      : 0.14),
          ),
          duration = sqrt((8 * apex) / 10.72),
          side = len * (shape * 0.076 + a * 0.14),
          force = wx.speed * duration * duration * 0.018;
        let ox = x,
          oz = z,
          oy = y;
        for (let j = 1; j <= 300; j++) {
          let f = j / 120,
            curve = f * f,
            prevX = x,
            prevZ = z;
          x = ox + dx * len * f + (-dz * side + sin(wind) * force) * curve;
          z = oz + dz * len * f + (dx * side - cos(wind) * force) * curve;
          y = oy + 4 * apex * f * (1 - f);
          t = f * duration;
          let ground = max(-1.42, height(x, z));
          path.push([x, max(ground, y), z, t]);
          if (y <= ground) {
            // Refine contact within the flight sample before calculating roll.
            let low = (j - 1) / 120,
              high = f;
            for (let n = 0; n < 11; n++) {
              const u = (low + high) / 2;
              const X =
                ox + dx * len * u + (-dz * side + sin(wind) * force) * u * u;
              const Z =
                oz + dz * len * u + (dx * side - cos(wind) * force) * u * u;
              if (oy + 4 * apex * u * (1 - u) > max(-1.42, height(X, Z)))
                low = u;
              else high = u;
            }
            const u = high;
            x = ox + dx * len * u + (-dz * side + sin(wind) * force) * u * u;
            z = oz + dz * len * u + (dx * side - cos(wind) * force) * u * u;
            t = duration * u;
            path[path.length - 1] = [x, max(-1.42, height(x, z)), z, t];
            landing = { x, z, t };
            carry = hypot(x - ox, z - oz);
            wet = shore(x, z) < 0;
            let speed =
              sqrt(len) *
              [
                0.38, 0.355, 0.325, 0.31, 0.29, 0.265, 0.25, 0.23, 0.24, 0.21,
                0.2, 0.18, 0.32, 0.59, 0.71,
              ][k] *
              (lie(x, z) === "Bunker" ? 0.16 : 1);
            vx =
              (dx * len + 2 * u * (-dz * side + sin(wind) * force)) / duration;
            vz =
              (dz * len + 2 * u * (dx * side - cos(wind) * force)) / duration;
            if (lie(x, z) === "Green") {
              const [gx, gz] = slope(x, z);
              speed *=
                (0.81 *
                  clamp(
                    1 - (1.8 * (gx * vx + gz * vz)) / hypot(vx, vz),
                    0.65,
                    1.35,
                  )) /
                (1 + 0.065 * wx.rain);
            }
            let ratio = speed / max(0.01, hypot(vx, vz));
            vx *= ratio;
            vz *= ratio;
            // Optional arcade input changes the first bounce, never the carry.
            if (spin && !wet) {
              const grip =
                { Green: 1, Fringe: 0.65, Fairway: 0.48, Rough: 0.15 }[
                  lie(x, z)
                ] || 0;
              const bite =
                ([
                  0.23, 0.38, 0.61, 0.94, 1.33, 2, 2.63, 3.15, 3.45, 3.55, 3.62,
                  3.68, 2.18, 0.67, 0.24,
                ][k] *
                  grip *
                  min(1, t / 2.5) *
                  sqrt(p)) /
                (1 + 0.12 * wx.rain);
              const right = spin[0] * bite * 0.64,
                forward = spin[1] * bite * (spin[1] > 0 ? 0.56 : 1);
              vx += dx * forward - dz * right;
              vz += dz * forward + dx * right;
            }
            break;
          }
        }
      } else {
        let speed = sqrt(2 * friction * range(k) * p);
        vx = dx * speed;
        vz = dz * speed;
      }
      let dt = 1 / 90;
      for (let j = 0; j < 1800 && !wet; j++) {
        let [sx, sz] = slope(x, z),
          surface = lie(x, z),
          drag =
            surface === "Green"
              ? friction
              : surface === "Fringe"
                ? 1.9
                : surface === "Bunker"
                  ? 12
                  : surface === "Rough"
                    ? 6
                    : 3.2;
        vx -= sx * 7.64 * dt;
        vz -= sz * 7.64 * dt;
        let speed = hypot(vx, vz),
          scale = max(0, 1 - (drag * dt) / max(0.001, speed));
        if (hypot(x - px, z - pz) < 0.061 && speed < 1.95) {
          sunk = true;
          x = px;
          z = pz;
          path.push([x, height(x, z), z, t + 0.04]);
          break;
        }
        if (!scale) break;
        vx *= scale;
        vz *= scale;
        x += vx * dt;
        z += vz * dt;
        t += dt;
        wet = shore(x, z) < 0;
        let bounce = put
          ? 0
          : 0.16 * min(1, carry / 50) * exp(-j / 24) * abs(sin(j * 0.113));
        path.push([x, height(x, z) + bounce, z, t]);
      }
      let ob = abs(x) > 52 || z < -48 || z > tee + 22,
        bad = wet || ob,
        prox = hypot(x - px, z - pz),
        gimme = !bad && !sunk && prox <= 1 / 3;
      return {
        path,
        t,
        landing,
        carry,
        prox,
        bad,
        wet,
        sunk,
        gimme,
        done: sunk || gimme,
        cost: 1 + Number(bad || gimme),
        ball: bad ? b : { x, z },
        put,
      };
    }
    return {
      i,
      number,
      name,
      pin,
      start,
      tee,
      height,
      slope,
      shore,
      clearCarry,
      teePad,
      green,
      sand,
      lie,
      info,
      angle,
      distance,
      wind,
      shot,
    };
  }
  function score(log, setup, wx) {
    let strokes = [],
      proximity = [],
      putts = 0,
      water = 0,
      gir = 0,
      aces = 0,
      longest = 0;
    if (!Array.isArray(log) || log.length !== 4) throw Error("Incomplete card");
    for (let i = 0; i < 4; i++) {
      let c = course(i, setup, wx),
        b = c.start,
        s = 0,
        done = false;
      if (!Array.isArray(log[i]) || log[i].length > 12)
        throw Error("Invalid hole");
      for (let u of log[i]) {
        if (done) throw Error("Extra stroke");
        let r = c.shot(b, u);
        if (!s) {
          proximity.push(r.bad ? max(100, r.prox) : r.prox);
          if (r.sunk) aces++;
          if (!r.bad && (r.sunk || c.info(r.ball).put)) gir++;
        }
        if (r.put) {
          putts++;
          if (r.sunk) longest = max(longest, c.distance(b) * 3);
        }
        if (r.gimme) putts++;
        if (r.wet) water++;
        b = r.ball;
        s += r.cost;
        done = r.done || s >= 12;
      }
      if (!done) throw Error("Finish the hole");
      strokes.push(min(12, s));
    }
    return {
      strokes,
      proximity,
      putts,
      water,
      gir,
      aces,
      longest,
      total: strokes.reduce((a, b) => a + b),
      near: proximity.reduce((a, b) => a + b),
    };
  }
  return { course, holes, setups, clubs, score, rad, clamp };
})();
if (typeof module !== "undefined") module.exports = Golf;
