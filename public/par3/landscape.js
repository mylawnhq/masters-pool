"use strict";
// Local coordinates in yards from green center, positive z toward the tee.
const Landscape = (() => {
  function plan(c, rnd) {
    const { i, tee: t } = c,
      trees = [],
      bloom = [],
      gallery = [];
    function band(list, n, x, z, X, Z, d, h, s, aspect) {
      for (let j = 0; j < n; j++) {
        let f = (j + rnd()) / n,
          a = x + (X - x) * f + (rnd() - 0.5) * d,
          b = z + (Z - z) * f + (rnd() - 0.5) * d,
          l = h + rnd() * s;
        if (c.shore(a, b) > 1 && c.green(a, b) > 1.22 && c.sand(a, b) > 1.16)
          list.push([a, b, l * aspect * (0.78 + rnd() * 0.48), l]);
      }
    }
    const wood = (n, x, z, X, Z, d = 19, h = 13, s = 14) =>
      band(trees, n, x, z, X, Z, d, h, s, 0.62);
    const bed = (n, x, z, X, Z, d = 4, h = 1.1, s = 1.5) =>
      band(bloom, n, x, z, X, Z, d, h, s, 1.93);
    const ropes = [],
      stands = [],
      tx = c.start.x;
    // Spectator rows follow the rope. Heights are measured from each seat's footing.
    function bank(
      x,
      z,
      X,
      Z,
      dx,
      dz,
      rows,
      front = 1,
      face = null,
      rope = true,
    ) {
      const n = Math.floor(Math.hypot(X - x, Z - z) / 0.83);
      if (rope)
        ropes.push([
          x - dx * 0.55,
          z - dz * 0.55,
          X - dx * 0.55,
          Z - dz * 0.55,
        ]);
      for (let k = 0; k < rows; k++) {
        for (let j = 0; j < n; j++) {
          const f = (j + 0.28 + 0.36 * (k % 2) + 0.22 * rnd()) / n,
            a = x + (X - x) * f + dx * k + 0.1 * rnd(),
            b = z + (Z - z) * f + dz * k + 0.11 * rnd();
          if (
            rnd() < (k > 1 ? 0.12 : 0.035) ||
            c.shore(a, b) < 1.3 ||
            c.green(a, b) < 1.21 ||
            c.sand(a, b) < 1.22 ||
            c.teePad(a, b) < 0.65
          )
            continue;
          if (
            trees.some(([u, v]) => Math.hypot(a - u, b - v) < 1.2) ||
            bloom.some(([u, v, w]) => Math.hypot(a - u, b - v) < 0.31 * w)
          )
            continue;
          gallery.push([
            a,
            b,
            k < front,
            face ?? Math.atan2(-a, -b),
            c.height(a, b),
          ]);
        }
      }
    }
    function stand(x, z, n, rows, base, dir = 1) {
      for (let k = 0; k < rows; k++) {
        const y = base + k * (i === 2 ? 0.23 : 0.43),
          b = z - dir * k * 0.99;
        stands.push([x, y, b, n * 0.83]);
        for (let j = 0; j < n; j++)
          if (rnd() > 0.05)
            gallery.push([
              x + (j + 0.5 - n / 2) * 0.83,
              b,
              true,
              dir === 1 ? 0 : Math.PI,
              y,
            ]);
      }
    }
    wood(78, -95, -70, 95, -70, 24, 12, 17);
    wood(62, -90, t + 37, 90, t + 37, 15, 13, 17);
    if (i === 0) {
      wood(68, -55, -24, -37, t, 18, 14, 16);
      wood(56, 40, -18, 36, t, 18, 16, 14);
      wood(28, 24, -16, 29, 54, 10, 13, 13);
      wood(24, -48, -45, 45, -41, 18, 9, 12);
      wood(12, -24, 105, -25, 184, 9, 16, 12);
      bed(33, 14, -26, 27, 3, 6, 1.4, 2.4);
      bed(18, -46, 106, -36, 140);
      bank(-27, 34, -25, -16, -0.93, -0.06, 4);
      bank(-24, -17, -15, -24, -0.63, -0.8, 3);
      stand(-3, -27, 26, 6, 1.65);
      bank(9, -24, 17, -20, 0.55, -0.86, 3);
      bank(-29, 36, -27, 76, -0.96, 0.1, 2);
    } else if (i === 1) {
      wood(78, -41, -43, -34, t, 23, 14, 15);
      wood(30, -24, 55, -26, 140, 9, 16, 13);
      wood(55, -31, -42, 58, -35, 14, 13, 16);
      wood(16, 35, -14, 38, 28, 11, 16, 10);
      wood(36, 81, 44, 65, t, 20, 10, 18);
      wood(5, 34, 83, 29, 106, 8, 21, 7);
      bed(25, -27, 69, -21, 102);
      bed(22, -25, -15, -21, 15);
      bank(-19, -15, 6, -23, -0.31, -0.91, 4, 2);
      bank(7, -23, 24, -13, 0.55, -0.86, 4, 2);
      bank(25, -12, 27, 22, 0.97, -0.06, 4, 2);
      bank(27, 24, 34, 88, 1, -0.1, 4, 2);
      bank(34, 93, 25, t - 30, 1, 0.16, 3, 1);
      // Spectators sit below the elevated tee.
      bank(-16, t - 41, -7, t - 41, 0, 1.1, 4, 4, Math.PI);
      bank(7, t - 41, 16, t - 41, 0, 1.1, 4, 4, Math.PI);
    } else if (i === 2) {
      // No gallery beyond the tee area. Preserve the open apron toward 11.
      wood(47, -93, -19, -44, -4, 16, 13, 17);
      wood(27, -47, -4, -24, -20, 9, 17, 17);
      wood(40, -50, -16, 43, -35, 12, 9, 11);
      wood(30, -22, -30, 43, -45, 14, 12, 14);
      wood(28, 44, -37, 70, 2, 17, 13, 14);
      wood(38, 84, 24, 82, t, 18, 15, 15);
      wood(14, 47, 83, 57, t, 10, 14, 13);
      trees.push(
        [-38, 2, 12, 30],
        [-30, -6, 9, 26],
        [33, -17, 11, 25],
        [48, -5, 14, 30],
      );
      bed(40, -49, 4, -21, -11, 5, 1.6, 2.7);
      bed(36, -26, -18, 40, -29, 6, 1.3, 2.9);
      bed(62, -23, -14, 34, -26, 6, 1.15, 2.05);
      bed(21, 30, -22, 54, -14, 5, 1.4, 1.8);
      bed(10, 49, 102, 56, 131);
      bed(26, -38, 5, -23, 2, 3, 0.95, 1.45);
      bed(22, 9, -19, 34, -15, 3, 0.8, 1.25);
      for (let j = bloom.length - 1; j >= 0; j--) {
        const [x, z] = bloom[j];
        if (z < -16 && Math.abs(x - 3 + 0.38 * (z + 16)) < 4)
          bloom.splice(j, 1);
      }
    } else {
      wood(41, -79, -43, -65, t, 16, 13, 15);
      wood(26, -60, -53, 1, -44, 13, 9, 12);
      wood(12, 45, -13, 50, 59, 14, 15, 14);
      wood(28, 69, 63, 60, t, 19, 12, 14);
      trees.push(
        [-33, -19, 8, 24],
        [25, 41, 9, 27],
        [32, 43, 10, 22],
        [30, 20, 9, 25],
        [26, -21, 8, 24],
        [30, -7, 7, 24],
        [19, -25, 9, 29],
        [10, -33, 9, 27],
        [41, 26, 9, 25],
        [40, -19, 9, 29],
      );
      bed(55, -56, -10, -52, 48, 8, 1.3, 2.8);
      bed(24, -50, -17, -36, -28, 5, 1.15, 2.4);

      bank(-38.6, 72, -42, 26, -1, 0.1, 7, 4);
      bank(-41, 25, -41, 0, -1, 0, 7, 4);
      bank(-41, -1, -42, -12, -1, 0, 6, 4);
      bank(-42, -13, -35, -20, -0.73, -0.73, 6, 4);
      bank(-34, -21, -22, -25, -0.32, -0.96, 6, 4);
      bank(-21, -26, -9, -30, -0.3, -0.95, 4, 2);
      bank(-8, -30, 21, -25, 0.17, -0.96, 5, 2);
      bank(22, -24, 27, -8, 0.96, -0.31, 2);
      bank(28, -7, 28, 10, 1, 0, 2);
      bank(31, 15, 35, 34, 1, 0, 1);
      bank(-38.6, 73, -29.6, 117, -0.98, 0.23, 4, 2);
    }
    const side = [10.6, 11.3, 11.85, 10.4][i],
      rear = [19, 17, 17, 17][i];
    // Keep a walking lane between the rear bank and the side ropes.
    if (i !== 2) {
      bank(tx - 14, t + rear, tx + 14, t + rear, 0, 1, 4, 2, Math.PI);
      bank(
        tx - side,
        t + 14,
        tx - side - 0.8,
        i === 3 ? Math.max(148, t - 26) : t - (i === 1 ? 20 : 39),
        -1,
        0,
        4,
        1,
        2.47,
      );
    } else {
      bank(tx - 12, t - 1, tx - 13, t - 28, -1, 0, 3, 1, 2.55);
    }
    bank(
      tx + side,
      i === 2 ? t - 1 : t + 14,
      tx + side + (i === 2 ? -1.7 : i === 3 ? 3 : 0.3),
      t - (i === 1 ? 24 : 38),
      1,
      0,
      i === 2 ? 6 : 4,
      1,
      -2.45,
    );
    return { trees, bloom, gallery, ropes, stands };
  }
  const crossings = [
    { x: -29, z: 30, run: 24, skew: 0.51, width: 1.51, rise: 1.72 },
    { x: 36, z: 14, run: 23, skew: -0.14, width: 1.29, rise: 1.34 },
  ];
  function teeCamera(cam, c) {
    const mobile = cam.aspect < 1,
      back = 16,
      up = back * [0.17, 0.307, 0.193, 0.19][c.i];
    const theta = c.angle(c.start),
      dx = Math.sin(theta),
      dz = -Math.cos(theta);
    cam.fov = mobile ? 52 : 33;
    cam.position.set(
      c.start.x - dx * back,
      c.height(c.start.x, c.tee) + up,
      c.tee - dz * back,
    );
    const tilt = Math.tan(
      Math.atan(up / back) -
        Math.atan(
          (mobile ? 0.15 : 0.205) * Math.tan((cam.fov * Math.PI) / 360),
        ),
    );
    cam.lookAt(
      cam.position.x + dx * 10,
      cam.position.y - tilt * 10,
      cam.position.z + dz * 10,
    );
  }
  return { plan, crossings, teeCamera };
})();
if (typeof module !== "undefined") module.exports = Landscape;
