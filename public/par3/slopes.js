"use strict";
// Distance along a fall line is integrated in yards. Time varies with local grade.
function fallLine(c, x, z, span, fromTap = false) {
  const points = [];
  function walk(sign, limit) {
    let a = x,
      b = z;
    for (let j = 0; j < limit; j++) {
      const [u, v] = c.slope(a, b),
        m = Math.hypot(u, v);
      if (m < 0.00125) break;
      const ds = Math.min(0.095, span / 24);
      const X = a - ((sign * u) / m) * ds,
        Z = b - ((sign * v) / m) * ds;
      if (
        c.green(X, Z) > 0.999 ||
        (c.height(a, b) - c.height(X, Z)) * sign <= 0
      )
        break;
      points.push([X, Z]);
      a = X;
      b = Z;
    }
  }
  const n = Math.max(24, Math.round(span / 0.095));
  if (!fromTap) walk(-1, Math.floor(n / 2));
  points.reverse();
  points.push([x, z]);
  walk(1, fromTap ? n : Math.ceil(n / 2));
  let time = 0;
  for (let i = 0; i < points.length; i++) {
    if (i) {
      const [a, b] = points[i - 1],
        [X, Z] = points[i],
        d = Math.hypot(X - a, Z - b);
      const grade = Math.max(0, (c.height(a, b) - c.height(X, Z)) / d);
      time += d / (0.87 + 4.7 * (1 - Math.exp(-grade * 14)));
    }
    points[i].push(time);
  }
  return { points, time };
}
function atLine(line, sec) {
  const a = line.points;
  let lo = 0,
    hi = a.length - 1;
  while (hi - lo > 1) {
    const j = (lo + hi) >> 1;
    if (a[j][2] < sec) lo = j;
    else hi = j;
  }
  const p = a[lo],
    q = a[hi],
    k = Math.max(0, Math.min(1, (sec - p[2]) / (q[2] - p[2] || 1)));
  return [p[0] + k * (q[0] - p[0]), p[1] + k * (q[1] - p[1])];
}
if (typeof module !== "undefined") module.exports = { fallLine, atLine };

// Both views use the playing surface. No separate break or pin lookup table.
function reliefY(c, x, z) {
  return 0.82 * z - 1.25 * Math.max(-1.42, c.height(x, z));
}
function unprojectGreen(c, x, y) {
  let z = y / 0.82;
  for (let j = 0; j < 22; j++) {
    const error = y - reliefY(c, x, z);
    if (Math.abs(error) < 0.00001) break;
    z += error * 0.96;
  }
  return z;
}
if (typeof module !== "undefined")
  Object.assign(module.exports, { reliefY, unprojectGreen });
function GreenBook(canvas) {
  const g = canvas.getContext("2d"),
    { min, max, hypot, round, sin, cos, PI } = Math;
  const stops = [
    [19, 100, 199],
    [13, 170, 180],
    [37, 160, 83],
    [215, 168, 32],
    [233, 96, 44],
    [215, 49, 77],
    [183, 32, 118],
  ];
  const clamp = Golf.clamp;
  let cached,
    raster,
    paths,
    probe,
    backdrop,
    frameKey,
    selected,
    last,
    conversion,
    focus,
    zoom = 1,
    pan,
    w,
    h;
  const dpr = () => min(2, devicePixelRatio);
  function size() {
    canvas.hidden = false;
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    let r = dpr();
    if (canvas.width !== round(w * r) || canvas.height !== round(h * r)) {
      canvas.width = round(w * r);
      canvas.height = round(h * r);
    }
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, w, h);
  }
  function bake(c) {
    cached = c;
    raster = document.createElement("canvas");
    const n = 512,
      ctx = raster.getContext("2d");
    raster.width = raster.height = n;
    const im = ctx.createImageData(n, n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) / 8 - 32,
          z = (j + 0.5) / 8 - 32,
          o = 4 * (j * n + i);
        const d = (1 - c.green(x, z)) * 8;
        let rgb,
          light =
            0.97 +
            0.025 * sin(x * 0.86 + z * 0.52) +
            0.026 * sin(i * 361 + j * 91) * cos(j * 0.74);
        if (d >= 0) {
          const [u, v] = c.slope(x, z),
            pct = hypot(u, v) * 100,
            k = min(5, Math.floor(pct)),
            f = min(1, pct - k);
          const level = (c.height(x, z) * 36) / (c.number === 12 ? 1 : 3);
          const line =
            Math.abs(level - round(level)) /
            max(0.046, pct * (c.number === 12 ? 0.059 : 0.02));
          light *=
            0.98 +
            clamp(0.86 * u - 0.78 * v, -0.11, 0.1) -
            0.19 * max(0, 1 - line);
          rgb = stops[k].map((a, l) => a + (stops[k + 1][l] - a) * f);
          if (d < 0.08)
            rgb = rgb.map(
              (a, l) => a + ([239, 233, 185][l] - a) * (0.5 - d / 0.16),
            );
        } else if (d > -0.3) {
          const edge = clamp((d + 0.27) / 0.16, 0, 1);
          rgb = [46 + 193 * edge, 100 + 133 * edge, 65 + 120 * edge];
        } else if (d > -0.94) rgb = [46, 100, 65];
        else if (c.shore(x, z) < 0) rgb = [19, 70, 83];
        else if (c.sand(x, z) < 1) rgb = [186, 181, 143];
        else rgb = [23, 65, 48];
        for (let q = 0; q < 3; q++) im.data[o + q] = rgb[q] * light;
        im.data[o + 3] = 255;
      }
    ctx.putImageData(im, 0, 0);
    paths = null;
    frameKey = null;
  }
  // Render the small balls once at high resolution, including a soft contact shadow.
  function pearl(gold) {
    const s = document.createElement("canvas");
    s.width = s.height = 80;
    const k = s.getContext("2d");
    const shadow = k.createRadialGradient(43, 46, 12, 43, 46, 34);
    shadow.addColorStop(0, "#021912d9");
    shadow.addColorStop(0.57, "#031b1766");
    shadow.addColorStop(1, "#031b1700");
    k.fillStyle = shadow;
    k.fillRect(0, 0, 80, 80);
    const body = k.createRadialGradient(32, 30, 1, 39, 39, 23);
    body.addColorStop(0, "white");
    body.addColorStop(0.55, gold ? "#fff1a1" : "#fff");
    body.addColorStop(0.82, gold ? "#ffc34a" : "#dce7e5");
    body.addColorStop(1, gold ? "#b77a15" : "#779497");
    k.beginPath();
    k.arc(40, 40, 20, 0, 2 * PI);
    k.fillStyle = body;
    k.fill();
    k.strokeStyle = "#09292499";
    k.lineWidth = 2;
    k.stroke();
    return s;
  }
  const white = pearl(false),
    gold = pearl(true);
  function roll(sample, phase, r, accent = false) {
    const q = reduced.matches ? 0.78 : phase;
    const opacity =
      g.globalAlpha * (reduced.matches ? 1 : min(1, q * 7, (1 - q) * 7));
    if (opacity <= 0) return;
    const [x, y] = sample(q);
    // A tapered wake stays behind the ball even when motion is reduced.
    g.save();
    g.globalAlpha = opacity;
    g.lineCap = "round";
    let a = x,
      b = y;
    for (let j = 1; j <= 8; j++) {
      const [X, Y] = sample(max(0, q - j * 0.043));
      const f = 1 - j / 9;
      g.globalAlpha = opacity * f * 0.88;
      g.strokeStyle = accent ? "#fff1aa" : "#ffffff";
      g.lineWidth = r * (0.18 + 0.85 * f);
      g.beginPath();
      g.moveTo(a, b);
      g.lineTo(X, Y);
      g.stroke();
      a = X;
      b = Y;
    }
    g.globalAlpha = opacity;
    g.drawImage(accent ? gold : white, x - r * 2, y - r * 2, r * 4, r * 4);
    g.restore();
  }
  function streams(c, s) {
    const pitch = max(1.3, (w < 600 ? 45 : 56) / s);
    if (paths?.pitch === pitch) return paths.list;
    const list = [];
    // Staggered seeds keep parallel rolls slightly out of phase.
    for (let j = -Math.ceil(21 / pitch); j <= Math.ceil(21 / pitch); j++) {
      for (let i = -Math.ceil(20 / pitch); i <= Math.ceil(20 / pitch); i++) {
        const phase = (((i * 0.618 + j * 0.382 + j * j * 0.123) % 1) + 1) % 1;
        const x = (i + 0.45 * (j % 2) + 0.09 * cos(3 * i + j)) * pitch,
          z = (j + 0.09 * sin(j - i * 2)) * pitch * 0.94;
        if (c.green(x, z) > 0.956) continue;
        const line = fallLine(c, x, z, pitch * 0.92);
        if (line.time > 0.07 && line.points.length > 6)
          list.push({ line, phase });
      }
    }
    paths = { pitch, list };
    return list;
  }
  function disk(x, y, r, fill, stroke) {
    g.beginPath();
    g.arc(x, y, r, 0, PI * 2);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = stroke;
    g.stroke();
  }
  let heat = false,
    texture;
  const sources = [
    "media/green0.webp",
    "media/green1.webp",
    "media/green2.webp",
    "media/green3.webp",
  ];
  function mode(value) {
    heat = value;
    $("readout").classList.toggle("heat", heat);
    $("heat").setAttribute("aria-pressed", String(heat));
    $("grass").setAttribute("aria-pressed", String(!heat));
    frameKey = null;
    conversion = null;
    last = null;
  }
  $("heat").onclick = () => mode(true);
  $("grass").onclick = () => mode(false);
  $("closePin").onclick = () => {
    if (zoom > 1) change(-2);
    else {
      zoom = 2.5;
      focus = { ...cached.pin };
    }
  };
  function begin(c) {
    mode(false);
    selected = null;
    focus = { x: 0, z: 0 };
    zoom = 1;
    pan = null;
    conversion = null;
    last = null;
    if (cached !== c) {
      cached = c;
      raster = null;
      paths = null;
      texture = new Image();
      texture.onload = () => (frameKey = null);
      texture.onerror = () => mode(true);
      texture.src = sources[c.i];
    }
    canvas.style.pointerEvents = "auto";
  }
  function end() {
    $("aimHere").hidden = true;
    canvas.hidden = true;
    canvas.style.pointerEvents = "none";
    pan = null;
    last = null;
    frameKey = null;
    backdrop = null;
  }
  function change(d) {
    zoom = clamp(round((zoom + d) * 10) / 10, 1, 2.5);
    if (zoom === 1) focus = { x: 0, z: 0 };
    else if (selected) focus = { ...selected };
    else if (zoom === 1.3) focus = { ...cached.pin };
    const lim = 21 * (zoom - 1);
    focus = { x: clamp(focus.x, -lim, lim), z: clamp(focus.z, -lim, lim) };
  }
  function pick(e) {
    const r = canvas.getBoundingClientRect();
    if (!conversion) return;
    const { cx, cy, s } = conversion;
    let x = (e.clientX - r.left - cx) / s,
      z = (e.clientY - r.top - cy) / s;
    if (!heat) z = unprojectGreen(cached, x, z);
    if (hypot(x - cached.pin.x, z - cached.pin.z) * s < 12) selected = null;
    else if (cached.green(x, z) <= 1) selected = { x, z };
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || !conversion) return;
    canvas.setPointerCapture(e.pointerId);
    pan = { x: e.clientX, y: e.clientY, origin: focus, move: false };
  };
  canvas.onpointermove = (e) => {
    if (!pan || !e.isPrimary || !conversion) return;
    const dx = e.clientX - pan.x,
      dy = e.clientY - pan.y;
    if (hypot(dx, dy) > 6) pan.move = true;
    if (!pan.move) return;
    if (zoom === 1) return pick(e);
    const lim = 21 * (zoom - 1);
    focus = {
      x: clamp(pan.origin.x - dx / conversion.s, -lim, lim),
      z: clamp(pan.origin.z - dy / conversion.s / (heat ? 1 : 0.82), -lim, lim),
    };
  };
  canvas.onpointerup = (e) => {
    if (e.isPrimary && pan && !pan.move) pick(e);
    pan = null;
  };
  canvas.onlostpointercapture = () => (pan = null);
  function book(c, b, t) {
    size();
    if (heat && !raster) bake(c);
    const Y = (x, z) => (heat ? z : reliefY(c, x, z));
    const label = zoom > 1 ? "Full" : "Pin";
    if ($("closePin").textContent !== label) $("closePin").textContent = label;
    const landscape = matchMedia(
      "(max-height:530px) and (min-width:550px)",
    ).matches;
    const top = landscape ? 3 : $("hud").offsetTop + $("hud").offsetHeight + 8,
      bottom = landscape ? h - 3 : $("readout").offsetTop - 5;
    const rx = [19, 17.5, 16, 17][c.i],
      rz = [17.5, 15.25, 13, 21][c.i];
    const s =
      min(
        ((landscape ? w * 0.49 : w) - 24) / (2 * rx + 1),
        max(72, bottom - top) / (2 * rz * (heat ? 1 : 0.85) + 1),
      ) * zoom;
    const cx = w / 2 - focus.x * s,
      cy = (top + bottom) / 2 - Y(focus.x, focus.z) * s;
    conversion = { cx, cy, s };
    // Cache the stationary survey layer so each frame only paints the rolls.
    const key = [canvas.width, canvas.height, cx, cy, s].join("/");
    if (frameKey !== key) {
      g.fillStyle = "#103226";
      g.fillRect(0, 0, w, h);
      if (heat) g.drawImage(raster, cx - 32 * s, cy - 32 * s, 64 * s, 64 * s);
      else if (texture.naturalWidth) {
        // Continue the outer turf at the edges of very wide or tall screens.
        const L = cx - 40 * s,
          R = cx + 40 * s,
          U = cy - 40 * s,
          D = cy + 40 * s;
        for (const [x, a, u, j] of [
          [0, L, 0, 120],
          [L, R, 0, 1280],
          [R, w, 1160, 120],
        ]) {
          for (const [y, b, v, k] of [
            [0, U, 0, 120],
            [U, D, 0, 1280],
            [D, h, 1160, 120],
          ]) {
            if (a <= x || b <= y || (j === 1280 && k === 1280)) continue;
            g.save();
            g.translate(j === 1280 ? x : a, k === 1280 ? y : b);
            g.scale(j === 1280 ? 1 : -1, k === 1280 ? 1 : -1);
            g.drawImage(texture, u, v, j, k, 0, 0, a - x + 0.5, b - y + 0.5);
            g.restore();
          }
        }
        g.drawImage(texture, cx - 40 * s, cy - 40 * s, 80 * s, 80 * s);
        g.beginPath();
        for (let a = 0; a < 2; a++)
          for (let k = -22; k <= 22; k += 2) {
            let draw = false;
            for (let j = -88; j <= 88; j++) {
              const x = a ? k : j / 4,
                z = a ? j / 4 : k;
              if (c.green(x, z) > 1) {
                draw = false;
                continue;
              }
              const X = cx + x * s,
                Z = cy + Y(x, z) * s;
              if (draw) g.lineTo(X, Z);
              else g.moveTo(X, Z);
              draw = true;
            }
          }
        g.strokeStyle = "#193a1829";
        g.lineWidth = 1.65;
        g.stroke();
        g.strokeStyle = "#fffff099";
        g.lineWidth = 0.78;
        g.stroke();
      }
      const shade = g.createRadialGradient(
        w / 2,
        (top + bottom) / 2,
        0,
        w / 2,
        (top + bottom) / 2,
        hypot(w, h) * 0.54,
      );
      shade.addColorStop(0, "#001a1300");
      shade.addColorStop(0.55, "#001a1308");
      shade.addColorStop(1, "#001a1399");
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      if (heat) {
        g.strokeStyle = "#fffee22b";
        g.lineWidth = 1;
        g.beginPath();
        for (let j = -6; j <= 6; j++) {
          g.moveTo(cx + 5 * j * s, 0);
          g.lineTo(cx + 5 * j * s, h);
          g.moveTo(0, cy + 5 * j * s);
          g.lineTo(w, cy + 5 * j * s);
        }
        g.stroke();
      }
      backdrop = backdrop || document.createElement("canvas");
      backdrop.width = canvas.width;
      backdrop.height = canvas.height;
      backdrop.getContext("2d").drawImage(canvas, 0, 0);
      frameKey = key;
    } else g.drawImage(backdrop, 0, 0, w, h);
    const p = selected || c.pin,
      px = cx + c.pin.x * s,
      py = cy + Y(c.pin.x, c.pin.z) * s;
    let ax = cx + p.x * s,
      ay = cy + Y(p.x, p.z) * s;
    const onGreen = c.info(b).put,
      bx = cx + b.x * s,
      by = cy + Y(b.x, b.z) * s;
    const screen = (line, q) => {
      const [x, z] = atLine(line, q * line.time);
      return [cx + x * s, cy + Y(x, z) * s];
    };
    const radius = w < 600 ? 3.05 : 3.6;
    const occupied = new Map();
    for (const { line, phase } of streams(c, s)) {
      const q = ((t * 0.00085) / line.time + phase) % 1;
      const [X, Y] = screen(line, reduced.matches ? 0.78 : q);
      if (X < 0 || X > w || Y < 0 || Y > h) continue;
      let clearance = min(
        hypot(X - px, Y - py + 9) - 12,
        hypot(X - ax, Y - ay) - 10,
      );
      if (onGreen) clearance = min(clearance, hypot(X - bx, Y - by) - 9);
      const cell = Math.floor(X / 20) + 4096 * Math.floor(Y / 20);
      for (let m = -1; m <= 1; m++)
        for (let n = -1; n <= 1; n++) {
          const other = occupied.get(cell + m + 4096 * n);
          if (other)
            clearance = min(clearance, hypot(X - other[0], Y - other[1]) - 8);
        }
      if (clearance < 0) continue;
      occupied.set(cell, [X, Y]);
      g.save();
      const fade = min(1, clearance / 9);
      if (fade < 1) g.globalAlpha = fade;
      roll((k) => screen(line, k), q, radius);
      g.restore();
    }
    if (onGreen) {
      disk(bx, by, 8, "#153d36", "#ffe89b");
      g.drawImage(white, bx - 11, by - 11, 22, 22);
    }
    g.save();
    g.translate(px, py);
    const pole = clamp(s * 2.6, 32, 56),
      wave = reduced.matches ? 0 : t * 0.003;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(pole * 0.85, pole * 0.37);
    g.lineWidth = 1.6;
    g.strokeStyle = "#13270d70";
    g.stroke();
    g.beginPath();
    g.ellipse(0, 0, 10, heat ? 10 : 8, 0, 0, 2 * PI);
    g.strokeStyle = "#ffffffb0";
    g.lineWidth = 1;
    g.stroke();
    disk(0, 0, 4, "#10241c", "#fff");
    g.strokeStyle = "#1c2e20";
    g.lineWidth = 2.7;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -pole);
    g.stroke();
    g.strokeStyle = "white";
    g.lineWidth = 1.5;
    g.setLineDash([pole / 4, pole / 4]);
    g.stroke();
    g.setLineDash([]);
    g.translate(0, -pole);
    const cloth = g.createLinearGradient(0, 0, 23, 0);
    cloth.addColorStop(0, "#ffca11");
    cloth.addColorStop(0.35, "#ffeb7c");
    cloth.addColorStop(0.7, "#e9a80a");
    cloth.addColorStop(1, "#ffdc33");
    g.shadowColor = "#12250988";
    g.shadowBlur = 3;
    g.shadowOffsetY = 1;
    g.beginPath();
    for (let j = 0; j <= 46; j++) {
      const u = j <= 23 ? j : 46 - j;
      g.lineTo(
        u,
        (j > 23 ? 15 : 0) + sin(u * 0.24 - wave) * u * 0.096 + u * 0.05,
      );
    }
    g.closePath();
    g.fillStyle = cloth;
    g.fill();
    g.shadowBlur = 0;
    g.shadowOffsetY = 0;
    g.fillStyle = "#153824";
    g.font = "bold 10px Georgia";
    g.fillText(c.number, 5, 11);
    g.restore();
    const [u, v] = c.slope(p.x, p.z),
      pct = hypot(u, v) * 100;
    if (selected) {
      if (last !== p || probe?.s !== s)
        probe = { s, start: t, line: fallLine(c, p.x, p.z, 78 / s, true) };
      const line = probe.line;
      if (line.time > 0.08) {
        g.save();
        g.beginPath();
        for (const [x, z] of line.points)
          g.lineTo(cx + x * s, cy + Y(x, z) * s);
        g.lineWidth = 3;
        g.strokeStyle = "#06231a80";
        g.stroke();
        g.lineWidth = 1.5;
        g.strokeStyle = "#ffe39c";
        g.stroke();
        g.restore();
        roll(
          (k) => screen(line, k),
          (((t - probe.start) * 0.001) / line.time) % 1,
          6,
          true,
        );
      }
      disk(ax, ay, 6, "#072e26", "#ffe296");
      disk(ax, ay, 1.7, "#ffe296", "#ffe296");
    }
    if (last !== p) {
      $("aimHere").hidden = !selected || hypot(b.x - p.x, b.z - p.z) < 0.05;
      last = p;
      const delta = round(
        36 * (c.height(p.x, p.z) - c.height(c.pin.x, c.pin.z)),
      );
      $("grade").textContent = pct.toFixed(1) + "%";
      $("fall").textContent =
        pct < 0.16
          ? "Flat"
          : [
              "Right",
              "Down-right",
              "Down",
              "Down-left",
              "Left",
              "Up-left",
              "Up",
              "Up-right",
            ][(round((Math.atan2(-v, -u) * 4) / PI) + 8) % 8];
      $("point").textContent = selected
        ? (c.info(b).put
            ? round(hypot(b.x - p.x, b.z - p.z) * 3) + " ft"
            : round(hypot(b.x - p.x, b.z - p.z)) + " yd") +
          " · " +
          (delta === 0
            ? "Level with cup"
            : Math.abs(delta) + "″ " + (delta > 0 ? "above" : "below") + " cup")
        : "At pin · Tap to inspect";
    }
  }
  return { begin, end, change, book, selection: () => selected };
}
