"use strict";
const $ = (id) => document.getElementById(id),
  G = Golf,
  { abs, max, min, round, hypot, sin, cos } = Math;
const view = $("scene").getContext("webgl2", {
    antialias: true,
    powerPreference: "high-performance",
  })
    ? new View($("scene"))
    : new CourseMap($("scene")),
  fmt = (s) => (s === 0 ? "E" : s > 0 ? "+" + s : String(s)),
  ft = (x) => (x * 3).toFixed(1) + " ft";
const reader = new GreenBook($("terrainRead"));
const overview = { azimuth: 0, zoom: 1, grid: false };
function resetLens() {
  document.body.classList.remove("scouting", "aerial", "reading");
  reader.end();
  $("lensTip").textContent = "Drag to orbit";
  $("grid").setAttribute("aria-pressed", "false");
  overview.azimuth = 0;
  overview.zoom = 1;
  overview.grid = false;
  overview.angle = "fly";
  $("angles").hidden = true;
  $("grid").textContent = "Read slopes";
}
$("grid").onclick = () => {
  overview.grid = !overview.grid;
  document.body.classList.toggle("reading", overview.grid);
  $("grid").setAttribute("aria-pressed", String(overview.grid));
  $("lensTip").textContent = overview.grid ? "Zoom to pan" : "Drag to orbit";
  if (overview.grid) reader.begin(c);
  else reader.end();
  $("grid").textContent = overview.grid ? "Hide slopes" : "Read slopes";
};
$("closer").onclick = () =>
  overview.grid
    ? reader.change(0.3)
    : (overview.zoom = min(1.65, overview.zoom + 0.15));
$("wider").onclick = () =>
  overview.grid
    ? reader.change(-0.3)
    : (overview.zoom = max(0.8, overview.zoom - 0.15));
let flyStart = null;
function setCamera(mode) {
  overview.angle = mode;
  if (mode === "fly") flyStart = performance.now();
  for (const el of $("angles").children) {
    const id = el.dataset.angle;
    el.setAttribute("aria-pressed", String(id === mode));
    if (id === "water") el.textContent = c.i === 2 ? "Creek view" : "Pond view";
    if (id === "tee") el.hidden = c.i !== 2;
  }
}
for (const el of $("angles").children)
  el.onclick = () => setCamera(el.dataset.angle);
function stopFly() {
  resetLens();
  flyStart = null;
  $("dock").hidden = false;
  $("scout").textContent = "Flyover";
}
$("scout").onclick = () => {
  if (stage || flight) return;
  if (flyStart !== null) {
    stopFly();
    return;
  }
  resetLens();
  document.body.classList.add("scouting");
  $("angles").hidden = c.i < 2;
  setCamera("fly");
  $("dock").hidden = true;
  $("scout").textContent = "Back";
  over = false;
  $("view").textContent = "Green view";
};
const roundNames = ["Thursday", "Friday", "Saturday", "Sunday"];
const yards = ([tee, x, z, tx = 0]) => round(hypot(tee - z, x - tx));
let activeVersion, activeRound;
let day = 0,
  wx = { speed: 6, dir: 305, rain: 0, temp: 72 },
  setup = G.setups[0],
  live = null,
  ranked = false,
  order = [0, 1, 2, 3],
  idx = 0,
  log = [],
  card = [],
  c,
  b,
  info,
  k,
  aim,
  shape,
  stage = 0,
  power,
  flight = null,
  over = false,
  audio,
  enabled = false,
  timer,
  submitted = false;
function msg(s, ms = 2400) {
  clearTimeout(timer);
  $("notice").textContent = s;
  $("notice").hidden = false;
  timer = setTimeout(() => ($("notice").hidden = true), ms);
}
function sound(freq, len = 0.1) {
  if (!enabled || !master) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(
    freq * 0.45,
    audio.currentTime + len,
  );
  o.connect(g);
  g.connect(master);
  g.gain.setValueAtTime(0.14, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + len);
  o.start();
  o.stop(audio.currentTime + len);
}
let master;
function unlock() {
  if (!enabled) return;
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      master = audio.createGain();
      master.connect(audio.destination);
      Park.loadAudio(audio);
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
    master.gain.value = 1;
  } catch {
    enabled = false;
    $("sound").textContent = "Sound off";
  }
}
// Two short, differently pitched transients. The upper partials carry on phone speakers.
function heartbeat(intensity) {
  if (enabled && master) {
    const now = audio.currentTime;
    for (const [offset, base, level] of [
      [0, 98, 0.27],
      [0.153, 114, 0.17],
    ]) {
      for (const [ratio, weight] of [
        [1, 1],
        [2, 0.45],
        [3, 0.16],
      ]) {
        const start = now + offset,
          o = audio.createOscillator(),
          gain = audio.createGain();
        o.frequency.setValueAtTime(base * ratio, start);
        o.frequency.exponentialRampToValueAtTime(
          base * 0.58 * ratio,
          start + 0.115,
        );
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(
          level * weight * (0.72 + intensity * 0.28),
          start + 0.014,
        );
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.176);
        o.connect(gain);
        gain.connect(master);
        o.start(start);
        o.stop(start + 0.19);
      }
    }
  }
  if (!reduced.matches)
    $("pulse").animate(
      [
        { opacity: 0 },
        { opacity: 0.68, offset: 0.09 },
        { opacity: 0.15, offset: 0.35 },
        { opacity: 0.44, offset: 0.49 },
        { opacity: 0 },
      ],
      { duration: 395 },
    );
}
function cupSound() {
  if (!enabled || !master) return;
  sound(1450, 0.06);
  setTimeout(() => sound(845, 0.095), 65);
}
function displaySound() {
  $("sound").textContent = enabled ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", String(enabled));
}
$("sound").onclick = () => {
  enabled = !enabled;
  save("sound", enabled);
  displaySound();
  if (!enabled) {
    if (master) master.gain.value = 0;
    return;
  }
  unlock();
  heartbeat(0.5);
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
enabled = get("sound", true);
displaySound();
function get(key, def) {
  try {
    return (
      JSON.parse(
        localStorage.getItem(
          (key === "sound" ? "mendoza3:" : "mendoza19:") + key,
        ),
      ) ?? def
    );
  } catch {
    return def;
  }
}
function save(key, val) {
  try {
    localStorage.setItem(
      (key === "sound" ? "mendoza3:" : "mendoza19:") + key,
      JSON.stringify(val),
    );
  } catch {
    msg("Device storage is unavailable");
  }
}
function dialog(title, html, buttons = [], force = false) {
  $("title").textContent = title;
  $("body").innerHTML = html;
  $("close").hidden = force;
  for (let [txt, cb] of buttons) {
    let el = document.createElement("button");
    el.className = "primary";
    el.style.marginTop = "8px";
    el.textContent = txt;
    el.onclick = () => {
      $("modal").close();
      cb();
    };
    $("body").append(el);
  }
  $("modal").oncancel = (e) => {
    if (force) e.preventDefault();
  };
  if (!$("modal").open) $("modal").showModal();
}
$("close").onclick = () => $("modal").close();
function checkpoint() {
  save("resume", {
    ranked,
    order,
    day,
    idx,
    log,
    card,
    b,
    version: activeVersion,
  });
}
function resume() {
  let a = get("resume", null);
  if (!a || (a.ranked && (!live?.open || live.version !== a.version))) return;
  try {
    day = a.day;
    if (a.order[0] !== 0) return;
    begin(a.idx, a.ranked);
    idx = a.idx;
    log = a.log;
    card = a.card.slice(0, -1);
    hole();
    card = a.card;
    b = a.b;
    prepare();
    msg("Resumed · Shot " + (card.at(-1).s + 1));
  } catch {
    save("resume", null);
    day = 0;
    begin();
  }
}
function begin(i = 0, competition = false) {
  if (c) save("resume", null);
  ranked = competition;
  submitted = false;
  activeVersion = live?.version;
  activeRound = live?.round;
  order = [0, 1, 2, 3];
  setup = ranked ? live.setup : G.setups[day];
  wx = ranked ? live.wx : practiceWeather;
  idx = ranked ? 0 : i;
  log = [[], [], [], []];
  card = [];
  hole();
}
let practiceWeather = wx;
function hole() {
  c = G.course(order[idx], setup, wx);
  view.build(c, wx);
  b = c.start;
  card.push({ n: c.number, s: 0, p: 0, g: 0, w: 0, near: null });
  $("holeNum").textContent = c.number;
  $("name").textContent = c.name;
  $("mode").textContent =
    (ranked ? "Round " + activeRound : roundNames[day] + " · Practice") +
    "   ·   Par 3   ·   " +
    (idx + 1) +
    "/4";
  $("holePick").hidden = ranked;
  $("holePick").value = c.i;
  $("speed").textContent = wx.speed.toFixed(1) + " mph";
  $("weather").textContent =
    round(wx.temp) + "°F · " + (wx.rain ? "Rain" : ranked ? "Augusta" : "Demo");
  prepare();
}
function prepare() {
  stopFly();
  drawTrack();
  guide(0);
  document.body.classList.remove("flying");
  stage = 0;
  info = c.info(b);
  k = info.k;
  aim = 0;
  shape = 0;
  over = false;
  flight = null;
  $("view").textContent = "Green view";
  $("swing").disabled = false;
  $("swing").textContent = "Start swing";
  $("phase").textContent = "Power";
  $("meter").className = "";
  $("needle").style.left = "0%";
  $("details").textContent =
    (info.l === "Tee" && !ranked ? "≈ " : "") +
    distance() +
    "  ·  " +
    info.l +
    "  ·  Shot " +
    (card.at(-1).s + 1);
  $("windArrow").style.transform = "rotate(" + (c.wind - c.angle(b)) + "rad)";
  $("score").textContent = fmt(
    card.slice(0, -1).reduce((s, h) => s + h.s - 3, 0),
  );
  controls();
}
function distance() {
  return info.dist < 35 ? ft(info.dist) : round(info.dist) + " yd";
}
function controls() {
  const carry = info.l === "Tee" ? c.clearCarry(b, aim) : null;
  $("bank").textContent = carry
    ? (c.i === 2 ? "Clear creek" : "Clear pond") +
      " · " +
      Math.ceil(carry) +
      " yd"
    : "";
  let range = info.range(k),
    put = info.put,
    diff = (c.height(c.pin.x, c.pin.z) - c.height(b.x, b.z)) * 3;
  $("club").textContent = G.clubs[k][0];
  $("range").textContent = put ? ft(range) : round(range) + " yd";
  $("angle").textContent =
    (aim < 0 ? "L " : aim > 0 ? "R " : "") + abs(aim).toFixed(1) + "°";
  $("lift").textContent =
    (diff > 0 ? "↑ " : "↓ ") + abs(diff).toFixed(1) + " ft";
  $("shapeLabel").textContent = put ? "Break" : "Shape";
  let [sx, sz] = c.slope(b.x, b.z),
    cross = -(sx * cos(c.angle(b)) + sz * sin(c.angle(b))) * 100;
  $("shape").textContent = put
    ? (cross > 0 ? "R " : "L ") + abs(cross).toFixed(1) + "%"
    : shape === 0
      ? "Straight"
      : shape < 0
        ? "Draw"
        : "Fade";
  $("curve").textContent = put
    ? "at ball"
    : shape
      ? abs(shape) * 25 + "%"
      : "Neutral";
  for (let id of ["draw", "fade", "long", "short"]) $(id).disabled = put;
  let pct = min(100, (100 * info.plays) / range);
  $("power").textContent = (put ? "Flat " : "Carry ") + round(pct) + "%";
  $("target").style.left = "calc(" + pct + "% - 4px)";
  $("target").hidden = false;
}
function change(id) {
  if (stage || flight) return;
  if (id === "left" || id === "right")
    aim = G.clamp(
      aim + (id === "left" ? -1 : 1) * (info.put ? 0.2 : 0.5),
      -180,
      180,
    );
  else if (!info.put) {
    if (id === "long" || id === "short")
      k = G.clamp(k + (id === "long" ? -1 : 1), 0, 14);
    else shape = G.clamp(shape + (id === "draw" ? -1 : 1), -4, 4);
  }
  controls();
}
for (let id of ["left", "right", "long", "short", "draw", "fade"]) {
  let el = $(id),
    wait,
    rep;
  // Pool fix (not in the v1.13 source): a fast double tap could start a second hold before the
  // first one was released, which overwrote the first timer and left it repeating forever.
  // Every press now cancels any earlier one, and every way a press can end stops the repeat.
  const stop = () => {
    clearTimeout(wait);
    clearInterval(rep);
    wait = rep = 0;
  };
  el.onpointerdown = (e) => {
    stop();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
    change(id);
    wait = setTimeout(() => (rep = setInterval(() => change(id), 65)), 320);
  };
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = stop;
  addEventListener("blur", stop);
  document.addEventListener("visibilitychange", stop);
  el.onclick = (e) => {
    if (!e.detail) change(id);
  };
}
let drag, swipe;
$("aimHere").onclick = () => {
  const p = reader.selection();
  if (!p || !over || !overview.grid || flight || stage) return;
  const angle = Math.atan2(p.x - b.x, b.z - p.z) - c.angle(b);
  aim = Math.atan2(sin(angle), cos(angle)) / G.rad;
  const target = hypot(p.x - b.x, p.z - b.z);
  $("view").click();
  controls();
  msg(
    "Aimed · " +
      (info.put ? ft(target) : round(target) + " yd") +
      " · Set your power",
    1800,
  );
};
function airborne() {
  return (
    flight && !replay && flight.r.landing && flight.elapsed < flight.r.landing.t
  );
}
function applySpin(x, y) {
  if (!airborne()) return;
  const u = log[c.i].at(-1),
    prev = u.spin || [0, 0];
  x += prev[0];
  y += prev[1];
  const norm = max(1, hypot(x, y));
  u.spin = [x / norm, y / norm];
  flight.pendingSpin = true;
  const pct = round(100 * hypot(...u.spin));
  $("spinDir").textContent = pct ? "↑" : "○";
  $("spinDir").style.transform = "rotate(" + Math.atan2(x, y) + "rad)";
  $("spinRead").textContent = G.clubs[u.k][0] + "  ·  Spin " + pct + "%";
  $("spinBar").style.width = pct + "%";
}
function trackSpin(e) {
  if (!swipe || swipe.f !== flight || e.pointerId !== swipe.id || !airborne())
    return;
  const x = e.clientX - swipe.x,
    y = swipe.y - e.clientY,
    d = hypot(x, y);
  if (d < 3 || (!swipe.started && d < 10)) return;
  const speed = d / max(6, e.timeStamp - swipe.t);
  const gain = 0.0018 + 0.0043 * min(1, speed / 1.35);
  applySpin(x * gain, y * gain);
  Object.assign(swipe, {
    x: e.clientX,
    y: e.clientY,
    t: e.timeStamp,
    started: true,
  });
}
$("scene").onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0 || replay) return;
  if (airborne())
    swipe = {
      x: e.clientX,
      y: e.clientY,
      t: e.timeStamp,
      id: e.pointerId,
      f: flight,
    };
  else if (!flight && !stage) drag = [e.clientX, aim, overview.azimuth];
  $("scene").setPointerCapture(e.pointerId);
};
$("scene").onpointermove = (e) => {
  if (flight) return trackSpin(e);
  if (drag && !stage && !flight) {
    if (over && !info.put) {
      overview.azimuth = drag[2] - (e.clientX - drag[0]) * 0.0065;
      return;
    }
    aim = G.clamp(drag[1] + (e.clientX - drag[0]) * 0.06, -180, 180);
    controls();
  }
};
$("scene").onpointerup = trackSpin;
$("scene").onlostpointercapture = (e) => {
  if (e.isPrimary) swipe = drag = null;
};
$("view").onclick = () => {
  if (!flight && !stage) {
    stopFly();
    over = !over;
    if (over) {
      document.body.classList.add("aerial");
      $("dock").hidden = true;
    }
    $("view").textContent = over ? "Ball view" : "Green view";
    if (over) $("grid").click();
  }
};
// Sample the displayed needle on press, including when an input was queued
// during a slow frame. Never extrapolate unseen movement on the input path.
const passMs = [0, 1350, 1200];
let lastTick = null,
  elapsed = 0,
  samples = [];
function guide(step) {
  $("guide")
    .querySelectorAll("span")
    .forEach((el, i) => el.classList.toggle("active", i === step));
  $("scale").innerHTML = (
    step === 2
      ? ["LEFT", "", "CENTER", "", "RIGHT"]
      : ["0", "25", "50", "75", "100%"]
  )
    .map((x) => "<span>" + x + "</span>")
    .join("");
  $("meter").style.setProperty("--fill", "0%");
}
function drawMeter() {
  let f = (elapsed / passMs[stage]) % 2;
  let value = stage === 1 ? 1 - abs(f - 1) : abs(f - 1);
  $("needle").style.left = value * 100 + "%";
  if (stage === 1) $("power").textContent = round(value * 100) + "%";
  $("meter").style.setProperty("--fill", value * 100 + "%");
  samples.push({ at: performance.now(), value });
  if (samples.length > 120) samples.shift();
}
function beginPass(next) {
  stage = next;
  guide(next);
  elapsed = 0;
  lastTick = null;
  samples = [];
  drawMeter();
}
function advanceMeter(t) {
  if (lastTick !== null) elapsed += G.clamp(t - lastTick, 0, 40);
  lastTick = t;
  drawMeter();
}
function pressedValue(time) {
  for (let i = samples.length - 1; i >= 0; i--)
    if (samples[i].at <= time) return samples[i].value;
  return samples[0].value;
}
function swing(pressedAt = performance.now()) {
  if (flight || replay || $("modal").open) return;
  let t = performance.now();
  if (stage === 0) {
    unlock();
    $("notice").hidden = true;
    if (flyStart !== null) {
      stopFly();
      over = true;
    }
    if (over) stopFly();
    if (over || (!info.put && info.l !== "Tee")) view.render(b, aim, null, false, t, null, true);
    over = false;
    $("pin").hidden = true;
    $("view").textContent = "Green view";
    beginPass(1);
    $("swing").textContent = "Set power";
    sound(500, 0.05);
    return;
  }
  if (stage === 1) {
    power = pressedValue(pressedAt);
    $("locked").style.width = power * 100 + "%";
    beginPass(2);
    $("power").textContent = round(power * 100) + "% locked";
    $("phase").textContent = "Accuracy";
    $("target").hidden = true;
    $("meter").className = "accuracy";
    $("swing").textContent = "Strike · center";
    sound(660, 0.05);
    return;
  }
  let a = pressedValue(pressedAt) * 2 - 1,
    u = { p: power, a, aim, k, shape: shape / 4 },
    r = c.shot(b, u);
  log[c.i].push(u);
  stage = 0;
  $("swing").disabled = true;
  $("swing").textContent = info.put ? "Rolling…" : "In play…";
  $("needle").style.left = (a + 1) * 50 + "%";
  $("phase").textContent =
    abs(a) < 0.055
      ? "Pure"
      : (a < 0 ? "Left " : "Right ") + round(abs(a) * 100) + "%";
  flight = makeFlight(c, b, r);
  if (r.landing) {
    $("spin").hidden = false;
    $("spinDir").textContent = "✥";
    $("spinDir").style.transform = "";
    $("spinRead").textContent = "Swipe or use arrows to spin";
    $("spinBar").style.width = "0";
    document.body.classList.add("flying");
  }
  if (enabled) Park.contact(audio, master, info.put, info.l === "Bunker");
}
$("swing").addEventListener("pointerdown", (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  e.preventDefault();
  swing(e.timeStamp);
});
// Retain keyboard and assistive click activation without firing again on release.
$("swing").onclick = (e) => {
  if (e.detail === 0 && !e.pointerType) swing(e.timeStamp);
};
document.addEventListener("keydown", (e) => {
  if (replay) {
    if (e.key === "Escape") endReplay();
    return;
  }
  if ($("modal").open || e.target.tagName === "SELECT") return;
  if (flight && e.key.startsWith("Arrow")) {
    e.preventDefault();
    const v = {
      ArrowRight: [0.24, 0],
      ArrowLeft: [-0.24, 0],
      ArrowUp: [0, 0.24],
      ArrowDown: [0, -0.24],
    }[e.key];
    if (v && !e.repeat) applySpin(...v);
    return;
  }
  let map = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "long",
    ArrowDown: "short",
    a: "draw",
    d: "fade",
  };
  if (over && overview.grid && map[e.key]) {
    e.preventDefault();
    if (e.key === "ArrowUp" || e.key === "ArrowDown")
      reader.change(e.key === "ArrowUp" ? 0.3 : -0.3);
    return;
  }
  if (over && !info.put && map[e.key]) {
    e.preventDefault();
    overview.azimuth += e.key === "ArrowLeft" ? -0.12 : 0.12;
    return;
  }
  if (map[e.key]) {
    e.preventDefault();
    change(map[e.key]);
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) swing(e.timeStamp);
  }
});
function finish(r) {
  let h = card.at(-1);
  if (!h.s) {
    if (!ranked) practiceHighlight(r);
    h.near = r.bad ? max(100, r.prox) : r.prox;
    h.g = +(!r.bad && (r.sunk || c.info(r.ball).put));
  }
  h.s = min(12, h.s + r.cost);
  h.p += +r.put + +r.gimme;
  h.w += +r.wet;
  h.done = r.done || h.s === 12;
  drawTrack();
  b = r.ball;
  flight = null;
  if (!r.done && h.s < 12) {
    checkpoint();
    prepare();
    msg(
      r.bad
        ? (r.wet ? "Water" : "Out of bounds") + " · +1 penalty, replay"
        : r.put
          ? "Remaining · " + ft(r.prox)
          : round(r.carry) + " yd carry · " + distance() + " left",
      1400,
    );
    return;
  }
  $("score").textContent = fmt(card.reduce((s, h) => s + h.s - 3, 0));

  if (idx === 3) {
    if (card.length < 4) {
      save("resume", null);
      dialog(
        "Practice complete",
        table(),
        [
          ["Play from No. 4", () => begin()],
          ["Replay No. 16", () => begin(3)],
        ],
        true,
      );
      return;
    }
    complete();
    return;
  }
  dialog(
    ["", "Hole in one!", "Birdie", "Par", "Bogey", "Double bogey"][h.s] ||
      h.s + " strokes",
    "<p>Hole " +
      c.number +
      " · " +
      c.name +
      (r.gimme ? " · One-foot gimme counted" : !r.done ? " · Stroke cap" : "") +
      "</p>" +
      table(),
    [
      [
        "Next hole · " + G.holes[order[idx + 1]][0],
        () => {
          idx++;
          hole();
          checkpoint();
        },
      ],
    ],
    true,
  );
}
function summary(items) {
  return (
    '<div class="summary">' +
    items
      .map(
        ([label, value]) =>
          "<div><small>" + label + "</small><b>" + value + "</b></div>",
      )
      .join("") +
    "</div>"
  );
}
function table() {
  const finished = card.filter((h) => h.done),
    shots = finished.reduce((s, h) => s + h.s, 0);
  let html = summary([
    ["Through", finished.length + " / 4"],
    ["To par", fmt(shots - finished.length * 3)],
    ["Putts", card.reduce((s, h) => s + h.p, 0)],
  ]);
  html +=
    "<table><tr><th>Hole</th><th>Yards</th><th>Proximity</th><th>Putts</th><th>Score</th></tr>";
  order.forEach((i, n) => {
    const h = card.find((row) => row.n === G.holes[i][0]),
      playing = h && !h.done;
    html +=
      '<tr class="' +
      (playing ? "current" : "") +
      '"><td>' +
      G.holes[i][0] +
      '<span class="holeName">' +
      G.holes[i][1] +
      "</span></td><td>" +
      yards(setup[i]) +
      "</td><td>" +
      (h?.near != null ? ft(h.near) : "—") +
      "</td><td>" +
      (h ? h.p : "—") +
      "</td><td>" +
      (h?.done
        ? '<span class="' +
          (h.s < 3 ? "under" : h.s > 3 ? "over" : "even") +
          '">' +
          h.s +
          "</span>"
        : playing
          ? "Shot " + (h.s + 1)
          : "—") +
      "</td></tr>";
  });
  return html + "</table>";
}
function drawTrack() {
  $("track").innerHTML = order
    .map(
      (i, n) =>
        '<div class="' +
        (card.find((row) => row.n === G.holes[i][0])?.done
          ? "played"
          : n === idx
            ? "current"
            : "") +
        '">' +
        G.holes[i][0] +
        "</div>",
    )
    .join("");
}
function complete() {
  save("resume", null);
  let s = G.score(log, setup, wx),
    best = get("best" + day, null);
  if (
    !ranked &&
    (!best ||
      s.total < best.total ||
      (s.total === best.total && s.near < best.near))
  )
    save("best" + day, s);
  let html =
    table() +
    "<p>" +
    s.gir +
    "/4 greens in regulation · " +
    s.putts +
    " putts · " +
    s.water +
    " water balls · " +
    s.aces +
    " aces<br>Longest holed putt " +
    s.longest.toFixed(1) +
    " ft · Proximity " +
    ft(s.near) +
    "</p>";
  dialog(
    (ranked ? "Round" : "Practice") + " · " + fmt(s.total - 12),
    html +
      '<p id="result">' +
      (ranked
        ? "Saving…"
        : "Personal best for setup " +
          (day + 1) +
          " · " +
          fmt(get("best" + day, s).total - 12)) +
      "</p>",
    [
      [
        ranked ? "Play again" : "Replay practice",
        () => begin(order[0], ranked),
      ],
      [
        "Leaderboard",
        () => {
          begin();
          leaderboard();
        },
      ],
    ],
    true,
  );
  if (ranked) submit();
}
async function submit() {
  let result = $("result"),
    btn = $("body").querySelectorAll("button");
  btn.forEach((b) => (b.disabled = true));
  try {
    let data = await api({
      action: "submit",
      log,
      round: activeRound,
      version: activeVersion,
    });
    result.textContent = "Saved · Daily best " + fmt(data.best - 12);
    submitted = true;
  } catch (e) {
    result.textContent = "Score was not saved. " + e.message;
    let retry = document.createElement("button");
    retry.textContent = "Retry";
    retry.onclick = () => {
      retry.remove();
      submit();
    };
    result.append(retry);
  } finally {
    btn.forEach((b) => (b.disabled = false));
  }
}
$("card").onclick = () => {
  if (stage || flight) return;
  dialog(
    (ranked ? "Round " + activeRound : roundNames[day]) + " · Scorecard",
    table() +
      (ranked
        ? ""
        : `<section class="yardBook"><strong>Practice yardages</strong>
      <table><tr><th>Day</th><th>No. 4</th><th>No. 6</th><th>No. 12</th><th>No. 16</th></tr>
      <tr><td>Card</td>${G.holes.map((h) => "<td>" + h[2] + "</td>").join("")}</tr>
      ${G.setups.map((r, d) => `<tr class="${day === d ? "current" : ""}"><td>${roundNames[d].slice(0, 3)}</td>${r.map((row) => "<td>" + yards(row) + "</td>").join("")}</tr>`).join("")}</table>
      <p>Card shows published distances. Daily rows estimate tee-to-cup yards using 2023–26 pin patterns and modeled tees. Proximity measures where your first shot finished.</p>
      <strong>Start a new practice round</strong><div class="daySelect">${roundNames.map((name, d) => `<button data-day="${d}" aria-pressed="${d === day}">${name.slice(0, 3)}</button>`).join("")}</div></section>`) +
      "<p>Best complete four-hole round counts each day. All four days required. Ties go to the lowest combined tee-shot distance from the cup.</p>",
    [
      ["Continue", () => {}],
      [
        "Restart " + (ranked ? "round" : "practice"),
        () => begin(order[0], ranked),
      ],
    ],
  );
  if (!ranked)
    for (const el of $("body").querySelectorAll("[data-day]")) {
      el.onclick = () => {
        day = Number(el.dataset.day);
        $("modal").close();
        begin();
      };
    }
};
$("help").onclick = () => {
  if (flight || stage) return;
  dialog(
    "How to play",
    "<p>Use arrows or drag the course to aim. ↑ and ↓ change clubs. A and D add draw or fade. The wind arrow points where the ball drifts.</p><p>Tap Start or press Space three times. Start the meter, press near the white triangle to lock power, then press at center for accuracy. The gold bar holds your power. Each press counts immediately, even if you hold the button. The triangle estimates calm carry or a flat putt. Allow for wind, roll and slopes. The water reading measures to the far bank straight along your aim.</p><p><b>Landing spin</b> · During flight, swipe on the course or tap the arrow keys. Up adds run, down checks the ball, and left or right adds side spin. Quick swipes stack until touchdown. Short irons grip more than woods. Spin cannot rescue a splash.</p><p>Green view opens with slopes visible. Choose Hide slopes to see the course. Use + and − to zoom. White balls roll downhill. Faster movement means a steeper grade. In Heat map, blue is gentle and pink is steep. Tap to check slope, distance and height. Aim here sets direction only. You still choose club, power and spin. The carry guide stays relative to the pin. Zoom in and drag to pan. Turf uses a two-yard grid, Heat map uses five yards. Tap Pin to zoom in. In Ball view the tiny dots on the putting grid move downhill. The gold ball traces the downhill direction at the spot you tap. Within one foot, a gimme adds one stroke.</p><p>Water and out of bounds cost a stroke and a replay. A failed tee shot counts at least 300 ft toward proximity. Maximum 12 strokes per hole.</p><p>Ranks opens competition when connected. Full rounds start at 4. Jump to a practice hole to play from there through 16. Competition runs 4, 6, 12, 16, sunrise to midnight Eastern. Unlimited completed attempts.</p>",
  );
  const preview = document.createElement("button");
  preview.className = "primary";
  preview.textContent = "▶ Ace · 9% right spin · No. 12";
  preview.onclick = () =>
    showReplay({
      name: "8I · 9% right spin",
      i: 2,
      setup: G.setups[0],
      wx: practiceWeather,
      u: { p: 0.925, a: 0, aim: 0.74, k: 6, shape: 0, spin: [0.09, 0] },
    });
  const putt = document.createElement("button");
  putt.className = "primary";
  putt.textContent = "▶ Putt & applause · No. " + c.number;
  putt.onclick = () => {
    const [, px, pz] = G.setups[0][c.i],
      from = { x: px, z: pz + 0.55 };
    const u = { k: 15, p: 0.4, a: 0, shape: 0, aim: 0 };
    showReplay({
      i: c.i,
      name: "Par putt",
      setup: G.setups[0],
      wx: practiceWeather,
      from,
      u,
      strokes: 2,
    });
  };
  const funnel = document.createElement("button");
  funnel.textContent = "▶ Sunday slope · No. 16";
  funnel.className = "primary";
  funnel.onclick = () =>
    showReplay({
      name: "Sunday slope",
      i: 3,
      setup: G.setups[3],
      wx: practiceWeather,
      u: { k: 4, p: 0.848, a: 0, aim: 2.09, shape: 0 },
    });
  function recoveryDemo(i,name,k,p,aim){
    const el=document.createElement("button");
    el.className="primary";
    el.textContent="▶ "+name+" · No. "+G.holes[i][0];
    el.onclick=()=>showReplay({i,name,recovery:true,setup:G.setups[0],
      wx:{speed:6,dir:305,temp:72,rain:0},u:{k,p,aim,a:0,shape:0}});
    return el;
  }
  $("body").prepend(recoveryDemo(1,"Gallery recovery",2,.76,6),
    recoveryDemo(2,"Azalea recovery",1,.74,0),funnel, putt, preview);
};
$("holePick").innerHTML = G.holes
  .map(
    ([n], i) => '<option value="' + i + '">Practice · No. ' + n + "</option>",
  )
  .join("");
$("holePick").onchange = (e) => {
  if (!flight && !stage && !ranked) begin(+e.target.value);
  e.target.value = c.i;
  e.target.blur();
};
async function api(data) {
  let res = await fetch(
    "/api/par3",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  if (!res.headers.get("content-type")?.includes("application/json"))
    throw Error("Pool unavailable");
  let json = await res.json();
  if (!res.ok) throw Error(json.error || "Pool unavailable");
  return json;
}
async function refresh() {
  if (
    document.documentElement.hasAttribute("data-practice") ||
    location.protocol === "file:"
  )
    return;
  try {
    live = await api();
  } catch {
    live = null;
  }
}
function safe(x) {
  let el = document.createElement("span");
  el.textContent = x;
  return el.innerHTML;
}
function leaderboard() {
  let scroll = $("modal").open ? $("modal").scrollTop : 0;
  let stats = "";
  if (live?.rows?.length) {
    let top = [...live.rows].sort((a, b) => b.longest - a.longest)[0];
    stats =
      "<p>Longest putt · " +
      safe(top.name) +
      " · " +
      Number(top.longest).toFixed(1) +
      " ft<br>Pool aces · " +
      (live.club?.length ?? live.rows.reduce((n, r) => n + r.aces, 0)) +
      "</p>";
  }
  let html = live
    ? summary([
        ["Players", live.rows.length],
        ["Qualified", live.rows.filter((r) => r.days === 4).length],
        ["Aces", live.club?.length || 0],
      ]) +
      "<p>" +
      safe(live.status) +
      " · " +
      safe(live.name) +
      "</p><table><tr><th>Player</th><th>Days</th><th>Score</th><th>Proximity</th></tr>" +
      live.rows
        .map(
          (r, n) =>
            '<tr class="' +
            (n === 0 ? "lead" : "") +
            '"><td>' +
            (live.rows.findIndex(
              (v) =>
                v.days === r.days && v.total === r.total && v.near === r.near,
            ) +
              1) +
            " · " +
            safe(r.name) +
            "</td><td>" +
            r.days +
            "/4</td><td>" +
            fmt(r.total - 12 * r.days) +
            "</td><td>" +
            ft(r.near) +
            "</td></tr>",
        )
        .join("") +
      "</table>" +
      stats +
      '<p>Four days to qualify. Ranks refresh every 15 seconds. Weather by <a href="https://open-meteo.com/" target="_blank">Open-Meteo</a>.</p>'
    : summary([
        ["Practice", "Day " + (day + 1)],
        [
          "Best round",
          get("best" + day, null) ? fmt(get("best" + day).total - 12) : "—",
        ],
        ["Ace Club", get("practiceAces", []).length],
      ]) +
      "<p>Practice scores stay on this device. Pool standings will appear when connected.</p>";
  html +=
    '<div id="moments"></div>' +
    "<table><tr><th>Practice</th><th>Best</th><th>Proximity</th></tr>" +
    G.setups
      .map((_, i) => {
        let s = get("best" + i, null);
        return (
          "<tr><td>Setup " +
          (i + 1) +
          "</td><td>" +
          (s ? fmt(s.total - 12) : "—") +
          "</td><td>" +
          (s ? ft(s.near) : "—") +
          "</td></tr>"
        );
      })
      .join("") +
    "</table>";
  dialog(
    "Leaderboard",
    html,
    live?.open
      ? [["Start ranked round " + live.round, () => begin(0, true)]]
      : [],
  );
  populateHighlights();
  $("modal").scrollTop = scroll;
}
$("leaders").onclick = () => {
  if (!stage && !flight) {
    leaderboard();
    refresh().then(() => {
      if ($("modal").open && $("title").textContent === "Leaderboard")
        leaderboard();
    });
  }
};
begin();
refresh().then(() => {
  if (!replay && !flight && !stage && !card[0].s) resume();
});
setInterval(async () => {
  if (
    document.hidden ||
    replay ||
    (ranked && !($("modal").open && $("title").textContent === "Leaderboard"))
  )
    return;
  await refresh();
  if ($("modal").open && $("title").textContent === "Leaderboard")
    leaderboard();
}, 15000);
function makeFlight(course, from, r) {
  return {
    r,
    feet: course.distance(from) * 3,
    reduced: reduced.matches,
    j: 0,
    elapsed: 0,
    xyz: r.path[0],
    tail: [r.path[0]],
    clock: Moments.timeline(course, from, r, reduced.matches),
    beat: 0,
    seconds: 0,
  };
}
function updateFlight(f, t) {
  let delta = f.last == null ? 0 : max(0, (t - f.last) / 1000);
  f.last = t;
  if (document.hidden) return false;
  f.seconds += min(delta, f.clock.close ? 0.12 : 0.25);
  let state = f.clock.at(f.seconds);
  // Spin has no effect in air. Re-simulate once, before displaying contact.
  if (f === flight && f.pendingSpin && state.elapsed >= f.r.landing.t) {
    f.pendingSpin = false;
    f.r = c.shot(b, log[c.i].at(-1));
    f.clock = Moments.timeline(c, b, f.r, f.reduced);
    f.beat = f.clock.beats.filter((beat) => beat.s <= f.seconds).length;
    state = f.clock.at(f.seconds);
  }
  Object.assign(f, state);
  let path = f.r.path;
  while (f.j + 1 < path.length && path[f.j + 1][3] <= f.elapsed) f.j++;
  let row = path[f.j],
    next = path[f.j + 1];
  f.xyz = next
    ? row.map(
        (v, i) =>
          v +
          (next[i] - v) *
            G.clamp((f.elapsed - row[3]) / (next[3] - row[3]), 0, 1),
      )
    : row;
  f.tail = path.slice(max(0, f.j - 24), f.j + 1);
  while (
    !f.pendingSpin &&
    f.beat < f.clock.beats.length &&
    f.clock.beats[f.beat].s <= f.seconds
  ) {
    let beat = f.clock.beats[f.beat++];
    if (f.seconds - beat.s < 0.15) heartbeat(beat.pct);
  }
  if (f.drop && !f.dropped) {
    cupSound();
    f.dropped = true;
  }
  if (!f.reacted && f.elapsed >= path.at(-1)[3]) {
    f.reacted = true;
    f.arrival = f.seconds;
    const strokes = replay ? (replay.item.strokes ?? 0) : card.at(-1).s;
    const type = Park.reaction(f.r, strokes, f.feet, f.clock.close);
    if (enabled) Park.play(audio, master, type);
    f.cheer = type === "ace" || type === "roar" ? 2 : type === "cheer" ? 1 : 0;
    f.applause = type === "claps";
    if (f.cheer) {
      f.wait = type === "ace" ? 3.5 : type === "roar" ? 2.85 : 2.25;
      const caption = f.r.put
        ? f.feet.toFixed(1) + " ft putt"
        : round(f.feet / 3) +
          " yd · " +
          (strokes === 0 ? "Tee shot" : "Hole out");
      const title =
        ["Hole in one!", "Birdie", "Par", "Bogey", "Double bogey"][strokes] ||
        "In the cup";
      $("toast").innerHTML = "<small>" + caption + "</small>" + title;
      $("toast").hidden = false;
    }
  }
  if (f.applause) {
    f.celebration = f.seconds - f.arrival;
    if (f.celebration < 0.65) return false;
  }
  if (f.cheer) {
    f.celebration = f.seconds - f.arrival;
    if (f.celebration < f.wait) return false;
    $("toast").hidden = true;
  }
  return state.done;
}
let replay = null;
async function showReplay(item) {
  if (replay || stage || flight) return;
  unlock();
  if (item.clip) {
    try {
      const data = await fetch(
        "/api/par3?clip=" + encodeURIComponent(item.clip),
        { cache: "no-store" },
      );
      if (!data.ok) throw Error();
      item = { ...item, ...(await data.json()) };
      if (
        !$("modal").open ||
        $("title").textContent !== "Leaderboard" ||
        replay ||
        stage ||
        flight
      )
        return;
    } catch {
      if ($("modal").open)
        $("moments")?.prepend("Replay unavailable. Refresh the board. ");
      return;
    }
  }
  const course = G.course(item.i, item.setup, item.wx),
    r = item.result || course.shot(item.from || course.start, item.u);
  $("modal").close();
  replay = {
    course,
    item,
    f: makeFlight(course, item.from || course.start, r),
  };
  view.build(course, item.wx);
  $("replayName").textContent = item.name + " · No. " + course.number;
  $("replayBar").hidden = false;
  document.body.classList.add("replaying");
  $("endReplay").focus();
}
function endReplay() {
  if (!replay) return;
  $("toast").hidden = true;
  replay = null;
  view.build(c, wx);
  $("replayBar").hidden = true;
  document.body.classList.remove("replaying");
  if ($("title").textContent === "Leaderboard") leaderboard();
  else $("modal").showModal();
}
$("endReplay").onclick = endReplay;
function practiceHighlight(r) {
  let entry = {
    i: c.i,
    setup,
    wx,
    u: log[c.i][0],
    name: "You",
    near: r.prox,
    ace: r.sunk,
    day: day + 1,
  };
  let list = get("practiceHighlights", []);
  if (!r.bad) {
    list.unshift(entry);
    save("practiceHighlights", list.slice(0, 6));
    if (entry.ace) {
      let aces = get("practiceAces", []);
      if (!aces.some((a) => a.i === entry.i && a.day === entry.day))
        save("practiceAces", [entry, ...aces]);
    }
  }
}
function populateHighlights() {
  const feed = live ? live.feed || [] : get("practiceHighlights", []);
  const aces = live ? live.club || [] : get("practiceAces", []);
  function section(title, items, empty) {
    const heading = document.createElement("h3");
    heading.textContent = title;
    $("moments").append(heading);
    if (!items.length) {
      const p = document.createElement("p");
      p.textContent = empty;
      $("moments").append(p);
    }
    for (let item of items) {
      let row = document.createElement("button");
      row.className = "highlight";
      let text = document.createElement("span"),
        watch = document.createElement("b");
      text.textContent =
        item.name +
        " · " +
        (item.ace
          ? "Ace"
          : item.near < 1
            ? max(1, round(item.near * 36)) + " in"
            : ft(item.near)) +
        " · No. " +
        G.holes[item.i][0] +
        " · R" +
        item.day;
      watch.textContent = "▶ Replay";
      row.append(text, watch);
      row.onclick = () => showReplay(item);
      $("moments").append(row);
    }
  }
  section(
    live ? "Pool activity" : "Practice shots",
    feed,
    live
      ? "Top tee shots from completed rounds appear here."
      : "Hit a tee shot to save your first replay.",
  );
  section(
    live ? "Ace Club" : "Practice Ace Club",
    aces,
    "One swing from the tee into the cup earns a spot.",
  );
}
let lastScene = -Infinity,
  putFrame;
function playView(t) {
  const idle = info.put && !flight && flyStart === null;
  if (
    idle &&
    putFrame &&
    putFrame.b === b &&
    putFrame.aim === aim &&
    putFrame.over === over &&
    putFrame.zoom === overview.zoom &&
    putFrame.w === $("scene").clientWidth &&
    putFrame.h === $("scene").clientHeight &&
    t - putFrame.t < 31
  )
    return putFrame.pin;
  const pin = view.render(
    b,
    aim,
    flight,
    over,
    t,
    flyStart === null ? null : G.clamp((t - flyStart) / 6600, 0, 1),
  );
  putFrame = idle
    ? {
        b,
        aim,
        over,
        zoom: overview.zoom,
        w: $("scene").clientWidth,
        h: $("scene").clientHeight,
        t,
        pin,
      }
    : null;
  return pin;
}
function frame(t) {
  if (
    !stage &&
    !flight &&
    !replay &&
    flyStart === null &&
    t - lastScene <
      ($("modal").open ? 150 : overview.grid || info.put ? 15 : 32)
  ) {
    requestAnimationFrame(frame);
    return;
  }
  lastScene = t;
  if (replay || stage || flight || flyStart !== null)
    $("terrainRead").hidden = true;
  if (over && overview.grid && !flight && !replay && !stage) {
    $("pin").hidden = true;
    reader.book(c, b, t);
    requestAnimationFrame(frame);
    return;
  }
  if (replay) {
    const { course, f, item } = replay;
    if (item.recovery && (replay.hold || updateFlight(f,t))) {
      replay.hold??=t;
      if(t-replay.hold>4700)endReplay();
      else view.render(f.r.ball,0,null,false,t,null);
    } else if(!item.recovery && updateFlight(f, t)) endReplay();
    else
      view.render(
        item.from || course.start,
        item.u?.aim || 0,
        f,
        false,
        t,
        null,
      );
    requestAnimationFrame(frame);
    return;
  }
  if (stage) {
    advanceMeter(t);
    requestAnimationFrame(frame);
    return;
  }
  if (flight) {
    if (flight.seconds > 0.25) document.body.classList.add("flying");
    const done = updateFlight(flight, t);
    if (!airborne()) $("spin").hidden = true;
    if (done) {
      document.body.classList.remove("flying");
      finish(flight.r);
    }
  }
  let [x, y] = playView(t);
  $("terrainRead").hidden = true;
  $("pin").hidden =
    !!flight ||
    stage > 0 ||
    flyStart !== null ||
    x < 15 ||
    y < 24 ||
    y > $("scene").clientHeight * 0.78;
  if (!$("pin").hidden) {
    const el = $("pin"),
      left = round(x) + "px",
      top = round(y) + "px",
      label = distance();
    if (el.style.left !== left) el.style.left = left;
    if (el.style.top !== top) el.style.top = top;
    if (el.textContent !== label) el.textContent = label;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
