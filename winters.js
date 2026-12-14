const $ = (id) => document.getElementById(id),
  map = $("map"),
  ctx = map.getContext("2d"),
  clock = $("clock"),
  settings = $("settings"),
  record = $("record");
const amber = "#ffcf80",
  blue = "#82eeff",
  dayMs = 86400000,
  clamp = (x, a, b) => Math.max(a, Math.min(x, b));
const dFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const back = new Image();
back.src = "data/north.webp";
async function load(file) {
  const response = await fetch("data/" + file);
  if (!response.ok) throw Error(file);
  return file.endsWith(".bin") ? new Int16Array(await response.arrayBuffer()) : response.json();
}
let study, tracks, fields;
try {
  [study, tracks, fields] = await Promise.all([
    load("winters.json"),
    load("winter-tracks.bin"),
    load("season.bin"),
    back.decode(),
  ]);
} catch (e) {
  $("story").textContent = "The drift data could not load. Check the server and refresh.";
  throw e;
}
const rows = study.runs["6"],
  n = rows.length / 4,
  days = study.days,
  epoch = Date.parse(study.start),
  S = 111.5 * Math.cos((69.5 * Math.PI) / 180),
  N = 111.5;
if (fields.length !== 12 * 361 * 169 * 5 || tracks.length !== rows.length * (days + 1) * 2)
  throw Error("Unexpected data dimensions");
const date = (d) => new Date(epoch + Math.floor(d) * dayMs),
  format = (d) => dFormat.format(date(d));
const ref = rows.findIndex(
  (r) =>
    r.rule === "full" &&
    r.bearing === 337.5 &&
    r.release === 0 &&
    r.wait &&
    r.leeway === 0.01 &&
    r.threshold === 0.75,
);
const example = rows.findIndex(
  (r) =>
    r.rule === "full" &&
    r.bearing === 348.75 &&
    r.release === 90 &&
    r.wait &&
    !r.leeway &&
    r.threshold === 0.9,
);
let index = ref,
  rule = 1,
  day = 120,
  speed = 1,
  playing = false,
  width,
  height,
  z,
  x,
  y,
  small,
  ocean,
  deck = false,
  dirty = true,
  layer = 0;
const fieldNames = ["Water flow", "Ice drift", "No arrows"];
const month = () => date(Math.min(day, days - 1)).getUTCMonth();
function point(id, t) {
  const i = Math.floor(t),
    w = t - i,
    a = 2 * (id * (days + 1) + i),
    b = i < days ? a + 2 : a;
  return [
    (tracks[a] * (1 - w) + tracks[b] * w) / 20,
    (tracks[a + 1] * (1 - w) + tracks[b + 1] * w) / 20,
  ];
}
function inside(id) {
  return rows[id].exit < 0 || day < rows[id].exit / 4;
}
function limit(id) {
  return rows[id].exit < 0 ? day : Math.min(day, Math.floor((rows[id].exit - 1) / 4));
}
function cell([a, b]) {
  return 5 * ((month() * 169 + Math.round((4 + b / N) * 12)) * 361 + Math.round((8 + a / S) * 12));
}
function cover(id) {
  const i = cell(point(id, Math.floor(limit(id))));
  return fields[i] < 0 ? null : fields[i] / 10000;
}
function km([a, b]) {
  const lat = ((69 + b / N) * Math.PI) / 180;
  const bay = (68.84 * Math.PI) / 180;
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin((lat - bay) / 2) ** 2 +
          Math.cos(lat) * Math.cos(bay) * Math.sin(((a / S - 1) * Math.PI) / 360) ** 2,
      ),
    )
  );
}
function play(on) {
  playing = on;
  $("play").textContent = on ? "Ⅱ" : "▶";
  $("play").setAttribute("aria-label", on ? "Pause" : "Play");
}
let follow = true;
function fit() {
  follow = true;
  const compact = small && height < 720;
  const landscape = height < 541;
  const mid = landscape ? 0.68 : small ? 0.5 : 0.65;
  const right = compact ? 0.84 : 0.76;
  z = Math.min(
    (height * (landscape ? 0.61 : compact ? 0.3 : small ? 0.33 : 0.6)) / 560,
    (width * (small ? right : 0.51)) / 530,
  );
  const paired = [index, index + n * rule].map((i) => point(i, limit(i)));
  const east = Math.max(330, ...paired.map((p) => p[0] + 55));
  const north = Math.max(510, ...paired.map((p) => p[1] + 30));
  z = Math.min(
    z,
    (width * (small ? 0.74 : 0.47)) / (east + 70),
    (height * (small ? 0.33 : 0.62)) / (north + 45),
  );
  x = width * mid - (z * (east - 88)) / 2;
  y = height * (landscape ? 0.47 : compact ? 0.291 : small ? 0.265 : 0.45) + (z * (north - 18)) / 2;
  dirty = true;
}
function resize() {
  width = innerWidth;
  height = innerHeight;
  small = width <= 760 && height > 540;
  const dpi = Math.min(devicePixelRatio, 2);
  map.width = width * dpi;
  map.height = height * dpi;
  ctx.setTransform(dpi, 0, 0, dpi, 0, 0);
  fit();
  ocean?.resize();
}
function choose(i, r, d) {
  index = i;
  rule = r;
  day = d;
  $("rule").value = r;
  play(false);
  fit();
}
function zoom(f, a = width * (small ? 0.5 : 0.63), b = height * (small ? 0.26 : 0.47)) {
  if (deck) {
    ocean.zoom(f);
    return;
  }
  follow = false;
  const next = clamp(z * f, 0.16, 15);
  x = a + ((x - a) * next) / z;
  y = b + ((y - b) * next) / z;
  z = next;
  dirty = true;
}
const overlays = [];
function grid(m) {
  if (overlays[m]) return overlays[m];
  const out = document.createElement("canvas");
  out.width = 361;
  out.height = 169;
  const c = out.getContext("2d"),
    im = c.createImageData(361, 169);
  for (let j = 0; j < 169; j++)
    for (let i = 0; i < 361; i++) {
      const k = 5 * ((m * 169 + j) * 361 + i),
        v = fields[k] / 10000;
      if (v < 0) continue;
      const p = 4 * ((168 - j) * 361 + i);
      im.data.set([179, 218, 225, Math.round(132 * v * v)], p);
    }
  c.putImageData(im, 0, 0);
  overlays[m] = out;
  return out;
}
function arrows(m) {
  if (layer === 2) return;
  const stride = Math.max(1, Math.round(24 / ((z * N) / 12)));
  ctx.lineWidth = 1;
  ctx.strokeStyle = layer === 0 ? "#89f3ffac" : "#fff6d7dc";
  ctx.beginPath();
  for (let j = 0; j < 169; j += stride) {
    const sy = y - z * N * (j / 12 - 4);
    if (sy < -30 || sy > height + 30) continue;
    for (let i = 0; i < 361; i += stride * 2) {
      const sx = x + z * S * (i / 12 - 8);
      if (sx < -30 || sx > width + 30) continue;
      const k = 5 * ((m * 169 + j) * 361 + i);
      if (fields[k] < 0) continue;
      const u = fields[k + (layer ? 1 : 3)],
        v = -fields[k + (layer ? 2 : 4)],
        speed = Math.hypot(u, v);
      if (speed < 3) continue;
      const a = u / speed,
        b = v / speed,
        length = Math.min(21, 4 + speed * 0.012),
        t = playing ? ((day * speed) / 1300 + i * 0.092 + j * 0.83) % 1 : 0.5,
        X = sx + a * length * t,
        Y = sy + b * length * t;
      ctx.moveTo(X - length * a, Y - length * b);
      ctx.lineTo(X, Y);
      ctx.lineTo(X - a * 4 + b * 2.5, Y - b * 4 - a * 2.5);
      ctx.moveTo(X, Y);
      ctx.lineTo(X - a * 4 - b * 2.5, Y - b * 4 + a * 2.5);
    }
  }
  ctx.stroke();
}
function tag(a, b, s, colour = "#ecf7fa", side = 1) {
  ctx.font = `${small ? 10 : 12}px ui-monospace,monospace`;
  const w = ctx.measureText(s).width + 15;
  const X = a + (side < 0 ? -w - 10 : 10);
  ctx.fillStyle = "#051927e6";
  ctx.beginPath();
  ctx.roundRect(X, b - 11, w, 22, 4);
  ctx.fill();
  ctx.fillStyle = colour;
  ctx.fillText(s, X + 7, b + 4);
}
function dot(X, Y, r, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(X, Y, r, 0, Math.PI * 2);
  ctx.fill();
}
function trail(i, col, w, dash = []) {
  const stop = limit(i);
  ctx.beginPath();
  ctx.strokeStyle = col;
  ctx.lineWidth = w;
  ctx.setLineDash(dash);
  for (let k = 0; k <= stop; k++) {
    const j = (i * (days + 1) + k) * 2;
    ctx.lineTo(x + (z * tracks[j]) / 20, y - (z * tracks[j + 1]) / 20);
  }
  const [a, b] = point(i, stop),
    X = x + a * z,
    Y = y - b * z;
  ctx.lineTo(X, Y);
  ctx.stroke();
  ctx.setLineDash([]);
  if (w < 1) {
    if (inside(i)) dot(X, Y, 1.6, col);
    return;
  }
  dot(X, Y, 9, col + "45");
  dot(X, Y, 6, "#091b26");
  dot(X, Y, 4.4, col);
  if (!inside(i)) tag(X, Y, "LAST FIX", col, -1);
}
function draw() {
  if (follow) fit();
  ctx.fillStyle = "#071c28";
  ctx.fillRect(0, 0, width, height);
  const m = month();
  ctx.drawImage(back, x - 8 * S * z, y - 10 * N * z, 30 * S * z, 14 * N * z);
  ctx.drawImage(
    grid(m),
    x - (8 + 1 / 24) * S * z,
    y - (10 + 1 / 24) * N * z,
    (361 / 12) * S * z,
    (169 / 12) * N * z,
  );
  ctx.fillStyle = "#02131c48";
  ctx.fillRect(0, 0, width, height);
  arrows(m);
  const edge = x - 8 * S * z;
  const fade = ctx.createLinearGradient(edge - 20, 0, edge + Math.min(270, 210 * z), 0);
  fade.addColorStop(0, "#061621");
  fade.addColorStop(0.13, "#061621");
  fade.addColorStop(1, "#06162100");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < n; i++) {
    trail(i, "#ffdab72f", 0.7);
    trail(i + n * rule, "#8adffb31", 0.7);
  }
  const tx = x + S * z,
    ty = y + 0.16 * N * z;
  ctx.strokeStyle = "#fff5d3";
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.arc(tx, ty, 10 * z, 0, Math.PI * 2);
  ctx.stroke();
  dot(tx, ty, 2, "#fff");
  tag(tx, ty, "TERROR BAY");
  const [a, b] = point(index, 0);
  const sx = x + a * z,
    sy = y - b * z;
  dot(sx, sy, 4, "#fff");
  tag(sx, sy, "22 APR 1848", "#fff", -1);
  ctx.lineJoin = "round";
  trail(index, "#281b10", 4.7);
  trail(index, amber, 2.6);
  trail(index + rule * n, "#09202f", 4.2, [7, 5]);
  trail(index + rule * n, blue, 2.35, [7, 5]);
  if (!small && z > 0.58) {
    ctx.font = "italic 19px Georgia";
    ctx.fillStyle = "#effafe";
    ctx.shadowBlur = 4;
    ctx.shadowColor = "black";
    if (y - 618 * z > height * 0.16) ctx.fillText("Lancaster Sound", x + 380 * z, y - 618 * z);
    ctx.fillText("Victoria Strait", x - 140 * z, y - 45 * z);
    ctx.shadowBlur = 0;
  }
}
function readout(id) {
  if (!inside(id)) return "Left map · " + format(rows[id].exit / 4);
  if (day < rows[id].release) return "Waiting until " + format(rows[id].release);
  if (day === 120) return rows[id].at120.toFixed(0) + " km from bay";
  return "≈ " + Math.round(km(point(id, day))) + " km from bay";
}
function describe() {
  const r = rows[index],
    other = index + rule * n;
  const ice = cover(index);
  const season =
    inside(index) && ice !== null
      ? `${Math.round(ice * 100)}% ice · 1993–2016 mean`
      : "Gold track ended";
  $("season").textContent = season;
  $("date").textContent = format(day);
  clock.value = Math.floor(day);
  clock.style.setProperty("--ratio", (100 * day) / days + "%");
  clock.setAttribute("aria-valuetext", format(day));
  $("gold").textContent = "Full model · " + readout(index);
  $("blue").textContent =
    ["", "No current", "Fixed pack", "Winter stop"][rule] + " · " + readout(other);
  $("winter").textContent = index === example ? "Day 120 →" : "Both winters →";
  $("case").textContent = `Trial ${index + 1} of ${n}`;
  let title = "Two winters",
    body =
      "The same modern ice and current averages repeat each year. Only the reconstructed winds change from year to year.";
  if (deck) {
    title = "HMS Terror";
    body = inside(index)
      ? "Illustration of the gold track. Floe density varies with modern monthly ice cover, not an observation from the ship."
      : "The gold track has left the study area. Rewind to see the last part of the modelled voyage.";
  } else if (index === ref && rule === 1 && day === 120) {
    title = "Carried north";
    body =
      "On 20 August, modern currents put the ship farther from Terror Bay in all 108 pairs that had started. In 84 pairs, the closest approach so far was unchanged.";
  } else if (!inside(index)) {
    title = "Out of range";
    body =
      "The gold track crossed the eastern map edge. We stop there. Its last position is not where the ship sank.";
  } else if (index === example) {
    title = "Two winters";
    body =
      "In this example, the gold track shifts 21 km over the first winter and 57 km over the second. Others stop at the coast or leave the map.";
  } else if (day < r.release) {
    title = "Held in place";
    body = `This pair cannot move until ${format(r.release)}. The crew’s departure does not tell us when the ice began to move.`;
  } else if (rule === 2) {
    title = "Locked in ice";
    body = `At ${100 * r.threshold}% ice cover, gold moves with the ice and blue stops. In less ice both use currents plus ${100 * r.leeway}% of wind speed.`;
  } else if (rule === 3) {
    title = "Winter pause";
    body =
      "Blue stays still from November through May. Gold can keep moving. The searchers’ records describe both drifting ships and grounded ice.";
  } else {
    title = "With the pack";
    body = `At ${r.threshold * 100}% cover or more, both follow the ice. In open water only gold uses the current, and both take ${100 * r.leeway}% of wind speed.`;
  }
  $("title").textContent = title;
  $("story").textContent = body;
}
function tick(t) {
  if (playing) {
    day = Math.min(days, day + Math.min(0.1, (t - last) / 1000) * speed * 20);
    if (day >= days) play(false);
    dirty = true;
  }
  last = t;
  if (dirty) {
    describe();
    if (!deck) draw();
    dirty = false;
  }
  if (deck)
    ocean.render(reduced ? 0 : t / 1000, limit(index), inside(index) ? (cover(index) ?? 0) : 0);
  requestAnimationFrame(tick);
}
let last = 0;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
$("panel").hidden = false;
for (const el of [clock, $("view"), $("play"), $("arrows")]) el.disabled = false;
$("rule").onchange = () => {
  rule = +$("rule").value;
  dirty = true;
};
$("arrows").onclick = () => {
  layer = (layer + 1) % 3;
  $("arrows").textContent = fieldNames[layer];
  dirty = true;
};
$("plus").onclick = () => zoom(1.45);
$("minus").onclick = () => zoom(1 / 1.45);
$("fit").onclick = () => (deck ? ocean.reset() : fit());
$("restart").onclick = () => {
  play(false);
  day = 0;
  dirty = true;
};
clock.oninput = () => {
  play(false);
  day = +clock.value;
  dirty = true;
};
$("play").onclick = () => {
  if (day >= days) day = 0;
  play(!playing);
};
$("speed").onclick = () => {
  speed = speed === 4 ? 0.5 : speed * 2;
  $("speed").textContent = speed + "×";
};
function both() {
  choose(example, 3, 193);
  play(true);
}
$("winter").onclick = () => (index === example ? choose(ref, 1, 120) : both());
$("notes").onclick = () => {
  play(false);
  record.showModal();
  record.scrollTop = 0;
};
$("testWinter").onclick = () => {
  record.close();
  if (deck) leaveSea();
  both();
};
const form = settings.querySelector("form");
$("case").onclick = () => {
  play(false);
  for (const el of form.elements) if (el.name) el.value = String(rows[index][el.name]);
  settings.showModal();
};
form.onsubmit = () => {
  const input = [...new FormData(form)];
  const i = rows.findIndex((row) => input.every(([k, v]) => String(row[k]) === v));
  if (i >= 0) choose(i, rule, day);
};
$("reset").onclick = () => {
  settings.close();
  choose(ref, 1, 120);
};
document.querySelectorAll(".close").forEach((b) => (b.onclick = () => b.closest("dialog").close()));
function leaveSea() {
  deck = false;
  $("sea").hidden = true;
  map.hidden = false;
  document.body.classList.remove("deck");
  $("view").textContent = "Sea level";
  dirty = true;
}
$("view").onclick = async () => {
  if (deck) {
    leaveSea();
    return;
  }
  $("view").disabled = true;
  try {
    ocean ??= (await import("./ocean.js")).createOcean($("sea"));
    deck = true;
    $("sea").hidden = false;
    map.hidden = true;
    document.body.classList.add("deck");
    $("view").textContent = "Chart";
    ocean.resize();
    dirty = true;
  } catch (e) {
    $("view").textContent = "WebGL unavailable";
    console.error(e);
  } finally {
    $("view").disabled = false;
  }
};
const touches = new Map();
function gap() {
  const [a, b] = touches.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
}
map.onpointerdown = (e) => {
  map.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, e);
};
map.onpointermove = (e) => {
  const a = touches.get(e.pointerId);
  if (!a) return;
  const d = touches.size === 2 ? gap() : 0;
  touches.set(e.pointerId, e);
  if (d) zoom(gap() / d);
  else {
    follow = false;
    x += e.clientX - a.clientX;
    y += e.clientY - a.clientY;
    dirty = true;
  }
};
map.onpointerup = map.onpointercancel = (e) => touches.delete(e.pointerId);
map.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
};
window.onresize = resize;
resize();
tick(0);
