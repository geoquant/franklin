const $ = (id) => document.getElementById(id),
  canvas = $("map"),
  c = canvas.getContext("2d");
const gold = "#ffce78",
  blue = "#93efff",
  white = "#e5f8fa";
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const fmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const date = (k) => fmt.format(Date.UTC(mode === "prior" ? 1847 : 1848, 5, 1, Math.floor(k) * 6));
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const image = new Image();
image.src = "data/strait.webp";
let study, reviews, raw, sweep, ocean, prior;
async function file(path, type = "json") {
  const res = await fetch("data/" + path);
  if (!res.ok) throw Error(path);
  return res[type]();
}
try {
  [study, reviews, raw, sweep, prior] = await Promise.all([
    file("study.json"),
    file("review.json"),
    file("tracks.bin", "arrayBuffer"),
    file("sensitivity.json"),
    file("prior.json"),
    image.decode(),
  ]);
} catch (error) {
  $("story").textContent = "The study could not load. Serve the project over HTTP and reload.";
  throw error;
}
const { rows, wind, scale, audit } = study,
  samples = study.days * 4 + 1,
  packed = new Int16Array(raw);
if (packed.length !== rows.length * samples * 2) throw Error("Track count differs from study");
const paths = rows.map((row, i) =>
  Array.from({ length: samples }, (_, k) => {
    const offset = (i * samples + k) * 2;
    return [packed[offset] / 50, packed[offset + 1] / 50];
  }),
);
const mouth = [scale[0], -0.16 * scale[1]],
  prime = rows.findIndex((r) => r.approach >= 0),
  base = paths[prime];
let W,
  H,
  mobile,
  ratio,
  z = 1,
  cx = 0,
  cy = 0,
  frame = 397,
  playing = false,
  speed = 1,
  mode = "overview",
  target = prime,
  focus = 0,
  deck = false,
  last = 0,
  dirty = true;
const priorPaths = prior.paths.map((path) => path.map(([x, y]) => [x / 50, y / 50]));
let active = base,
  comparison = null,
  hours = 6;
const controls = $("actions"),
  clock = $("clock");
function button(label, fn, css = "") {
  const b = document.createElement("button");
  b.textContent = label;
  b.className = css;
  b.onclick = fn;
  controls.append(b);
  return b;
}
function legend(items) {
  $("legend").replaceChildren(
    ...items.map(([color, text]) => {
      const el = document.createElement("span");
      el.style.setProperty("--swatch", color);
      el.textContent = text;
      return el;
    }),
  );
}
function scene(label, title, story) {
  $("kicker").textContent = label;
  $("title").innerHTML = title;
  $("story").textContent = story;
  controls.replaceChildren();
}
function toggle(on) {
  playing = on;
  $("play").textContent = playing ? "Ⅱ" : "▶";
  $("play").setAttribute("aria-label", playing ? "Pause" : "Play");
}
function fit() {
  const rotated = mode === "review" && rows[target].rotate;
  z = Math.min(
    (mobile ? H * 0.34 : H * 0.62) / (rotated ? 225 : 140),
    (mobile ? W * 0.79 : W * 0.53) / (rotated ? 235 : 147),
  );
  cx = W * (mobile ? 0.55 : 0.631) - (rotated ? -40 : 23) * z;
  cy = H * (mobile ? 0.304 : 0.465) + (rotated ? 65 : mode === "prior" ? 67 : 36) * z;
  dirty = true;
}
function resize() {
  W = innerWidth;
  H = innerHeight;
  mobile = W <= 760 && H > 540;
  ratio = Math.min(2, devicePixelRatio);
  canvas.width = W * ratio;
  canvas.height = H * ratio;
  c.setTransform(ratio, 0, 0, ratio, 0, 0);
  fit();
  ocean?.resize();
}
function show(modeNext, index = 0) {
  mode = modeNext;
  focus = index;
  target = prime;
  comparison = null;
  active = base;
  hours = 6;
  toggle(false);
  dirty = true;
  if (mode === "overview") {
    scene(
      "Victoria Strait · 1848",
      "The drift of <br>HMS <i>Terror</i>",
      "Could the wind alone have carried the abandoned ship into Terror Bay? Of 1,260 simulated tracks, only one came within 10 km of the entrance.",
    );
    button("Test the near miss   →", () => show("audit", 0), "active");
    button("Rewind to 1847", () => show("prior"));
    button("Two winters  →", () => location.assign("winters.html"));
    legend([
      [gold, "Closest track"],
      [blue, "Wait at shore"],
      [white, "Stop at shore"],
    ]);
    frame = 397;
  } else if (mode === "prior") {
    active = priorPaths[prior.indices.indexOf(prime)];
    frame = 488;
    scene(
      "Archive check · 1847",
      "One year <br>earlier",
      `Would the same rule explain the previous summer? It misses the estimated April position by ${prior.report.featured} km. Staying still misses by ${prior.report.still} km. Both assume no winter drift.`,
    );
    button(
      "Replay 1847  →",
      () => {
        frame = 0;
        toggle(true);
      },
      "active",
    );
    button("Field notes", () => openNotes());
    legend([
      [gold, "Same settings"],
      [blue, "420 trials"],
      [white, "April estimate"],
    ]);
  } else if (mode === "audit") {
    const a = audit[index];
    hours = a.hours;
    comparison = a.path;
    frame = 412;
    scene(
      "Numerical check · Same winds",
      "A fragile <br>near miss",
      hours === 6
        ? "The coast blocked 261 of 488 moves. This track came within 4.91 km only with six-hour steps. None crossed the entrance line."
        : `At ${hours}-hour steps the same track stays ${a.row.nearest} km away. The best of all 1,260 stays ${sweep[index].closest} km away. Step size changes how often a blocked ship can try again.`,
    );
    audit.forEach((e, i) => {
      const b = button(e.hours + " h", () => show("audit", i), i === index ? "active" : "");
      b.setAttribute("aria-pressed", i === index);
    });
    legend([
      [gold, "6 h · 4.91 km"],
      ...(hours === 6 ? [] : [[blue, `${hours} h · ${a.row.nearest} km`]]),
    ]);
  } else if (mode === "review") {
    const r = reviews[index];
    target = r.other;
    comparison = paths[target];
    frame = target === prime ? 488 : 412;
    scene(`Recorded critique · ${index + 1} / 6`, r.title, r.test);
    button("Next test  →", () => show("review", (index + 1) % reviews.length), "active");
    button("All notes", () => openNotes(true));
    legend([
      [gold, "Closest · 4.91 km"],
      [blue, r.label + (target === prime ? " · outside" : ` · ${rows[target].nearest} km`)],
    ]);
  } else {
    target = index;
    active = paths[index];
    const r = rows[index];
    scene(
      "Individual trial · " + (r.wait ? "Wait at shore" : "Stop at shore"),
      `Track ${index + 1}`,
      `Released ${date(r.release * 4)}. Starting bearing ${r.bearing}°. Speed ${r.factor}% of wind, turned ${r.turn}° right. ${r.contact < 0 ? "No coast contact." : "First blocked step: " + date(r.contact) + "."} Closest fix: ${r.nearest} km.`,
    );
    button(
      "Closest fix  →",
      () => {
        frame = r.closest;
        toggle(false);
        dirty = true;
      },
      "active",
    );
    button("Next track", () => show("track", (index + 1) % 1260));
    legend([
      [gold, "Selected path"],
      [blue, "Other trials"],
    ]);
  }
  if (mode !== "overview") {
    const b = button(
      "←  All tracks",
      () => {
        show("overview");
        fit();
      },
      "back",
    );
    b.setAttribute("aria-label", "Back to all tracks");
  }
  if (mode !== "track") fit();
}
function openNotes(scroll = false) {
  toggle(false);
  dialog.showModal();
  dialog.scrollTop = scroll ? $("reviews").offsetTop - 145 : 0;
}
const dialog = document.querySelector("dialog");
$("notes").onclick = () => openNotes();
$("close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) dialog.close();
};
reviews.forEach((review, i) => {
  const b = document.createElement("button");
  b.textContent = review.question;
  const count = document.createElement("small");
  count.textContent = `${review.votes} ${review.votes === 1 ? "reader" : "readers"}  →`;
  b.append(count);
  b.onclick = () => {
    dialog.close();
    if (deck) leaveSea();
    show("review", i);
  };
  $("reviews").append(b);
});
function pos(path, k) {
  const i = clamp(Math.floor(k), 0, path.length - 1),
    a = path[i],
    b = path[i + 1] || a;
  return [a[0] + (b[0] - a[0]) * (k - i), a[1] + (b[1] - a[1]) * (k - i)];
}
function xy(p) {
  return [cx + z * p[0], cy - z * p[1]];
}
function stroke(path, k, color, width, alpha = 1, dash = []) {
  c.beginPath();
  c.setLineDash(dash);
  c.strokeStyle = color;
  c.globalAlpha = alpha;
  c.lineWidth = width;
  let x = -1e4,
    y = -1e4;
  for (let i = 0; i <= k; i++) {
    const p = path[i],
      X = cx + z * p[0],
      Y = cy - z * p[1];
    if (Math.abs(X - x) + Math.abs(Y - y) > 0.65) {
      c.lineTo(X, Y);
      x = X;
      y = Y;
    }
  }
  c.lineTo(...xy(pos(path, k)));
  c.stroke();
  c.globalAlpha = 1;
  c.setLineDash([]);
}
function circle(x, y, r, color, fill = true) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = color;
    c.fill();
  } else {
    c.strokeStyle = color;
    c.lineWidth = 1;
    c.stroke();
  }
}
function marker(p, color, r) {
  const [x, y] = xy(p);
  circle(x, y, r * 1.9, color + "38");
  circle(x, y, r + 1.5, "#082030");
  circle(x, y, r, color);
}
function label(x, y, text, size = 11, color = white, style = "", align = "left") {
  c.textAlign = align;
  c.font = style || `${size}px ui-monospace,monospace`;
  c.fillStyle = color;
  c.shadowBlur = 5;
  c.shadowColor = "#011622";
  c.fillText(text, x, y);
  c.shadowBlur = 0;
}
function tag(x, y, text) {
  c.font = `${mobile ? 10 : 12}px ui-monospace,monospace`;
  const w = c.measureText(text).width + 16;
  if (x + w > W - 4) x -= w + 26;
  c.fillStyle = "#081e2cee";
  c.beginPath();
  c.roundRect(x, y - 15, w, 23, 4);
  c.fill();
  label(x + 8, y, text, mobile ? 10 : 12);
}
function draw() {
  c.fillStyle = "#091e2c";
  c.fillRect(0, 0, W, H);
  c.drawImage(
    image,
    cx - 8 * z * scale[0],
    cy - 4 * z * scale[1],
    16 * z * scale[0],
    8 * z * scale[1],
  );
  c.fillStyle = "#02122035";
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "#e2f9ff21";
  c.lineWidth = 0.7;
  c.beginPath();
  for (let i = -8; i <= 8; i++) {
    let x = cx + z * scale[0] * i;
    c.moveTo(x, 0);
    c.lineTo(x, H);
    let y = cy - (z * scale[1] * i) / 2;
    c.moveTo(0, y);
    c.lineTo(W, y);
  }
  c.stroke();
  c.save();
  c.translate(...xy([!mobile && W < 1060 ? -16 : -38, 56]));
  c.rotate(-0.27);
  label(
    0,
    0,
    mobile ? "Victoria Strait" : "V i c t o r i a   S t r a i t",
    16,
    "#e3f7ffb3",
    `italic ${mobile ? 13 : 19}px Georgia`,
    "center",
  );
  c.restore();
  if (W > 1060) {
    const [x, y] = xy([103, 30]);
    label(x, y, "KING WILLIAM", 13, white, "14px Georgia", "center");
    label(x, y + 19, "ISLAND", 13, white, "14px Georgia", "center");
  }
  const earlier = mode === "prior";
  const [tx, ty] = xy(earlier ? base[0] : mouth);
  c.setLineDash([4, 4]);
  circle(tx, ty, 10 * z, "#fff5caad", false);
  c.setLineDash([]);
  c.fillStyle = "#fffad7";
  if (earlier) {
    for (const path of priorPaths) {
      stroke(path, frame, blue, 1, 0.14);
      circle(...xy(pos(path, frame)), 1.55, "#a4f5ffc4");
    }
    marker(base[0], white, 4);
  } else c.fillRect(tx - 0.1 * scale[0] * z, ty - 1, 0.2 * scale[0] * z, 2);
  if (mode === "overview" || mode === "track") {
    for (let i = 0; i < 1260; i++) {
      const r = rows[i];
      if (r.release * 4 >= frame) continue;
      const stopped = !r.wait && r.contact >= 0 && frame >= r.contact;
      const col = r.wait ? blue : white;
      stroke(paths[i], frame, col, mobile ? 0.7 : 1, r.wait ? 0.125 : 0.075);
      const [x, y] = xy(pos(paths[i], frame));
      circle(x, y, stopped ? 1 : 1.55, r.wait ? "#a4f5ffc4" : "#fff9");
    }
  }
  if (comparison && comparison !== base) {
    const k = (frame * 6) / hours;
    stroke(comparison, k, "#002337", 4);
    stroke(comparison, k, blue, 2.4);
    marker(pos(comparison, k), blue, 5);
  }
  stroke(active, frame, "#25180f", 4.8, 0.85);
  c.shadowColor = "#ffbc47";
  c.shadowBlur = 6;
  stroke(active, frame, gold, 2.5);
  c.shadowBlur = 0;
  const [sx, sy] = xy(active[0]);
  marker(active[0], white, 3);
  tag(sx + 12, sy + 2, earlier ? "WINTER" : mobile ? "START" : "ESTIMATED START");
  if (earlier) tag(tx - 10 * z - 95, ty + 4, "APRIL 1848");
  else if (mobile && W < 370) tag(tx - 10 * z - 90, ty + 4, "TERROR BAY");
  else tag(tx + 10 * z + 7, ty + 4, "TERROR BAY");
  marker(pos(active, frame), gold, 5);
  if (mode === "review" && target === prime) marker(base[412], blue, 4);
  if (!mobile) {
    let dist = [1, 2, 5, 10, 20, 50, 100].find((n) => n * z > 43) || 100;
    let x = W * 0.94,
      y = H * 0.833;
    c.fillStyle = white;
    c.fillRect(x - dist * z, y, z * dist, 1);
    label(x, y - 6, dist + " km", 11, white, "", "right");
  }
}
function update() {
  const k = Math.floor(frame);
  clock.value = k;
  clock.style.setProperty("--ratio", frame / 4.88 + "%");
  clock.setAttribute("aria-valuetext", date(k) + " " + (k % 4) * 6 + ":00 UTC");
  $("date").textContent = date(k);
  if (deck) {
    const day = Math.min(121, Math.floor(k / 4)),
      [x, y] = pos(active, frame),
      u = 8 + x / scale[0],
      v = 4 + y / scale[1],
      record = (mode === "prior" ? prior.wind : wind)[day][Math.round(v)][Math.round(u)];
    $("story").textContent =
      `${Math.hypot(...record).toFixed(1)} m/s reconstructed wind · nearest daily grid point. Ship and ice illustrated, not observed.`;
  } else draw();
  dirty = false;
}
function tick(t) {
  const dt = last ? Math.min(0.12, (t - last) / 1000) : 0;
  last = t;
  if (playing) {
    frame = Math.min(488, frame + dt * speed * 11);
    if (frame === 488) toggle(false);
    dirty = true;
  }
  if (dirty) update();
  if (deck) ocean.render(reduced ? 0 : t / 1000, frame);
  requestAnimationFrame(tick);
}
document.addEventListener("keydown", (event) => {
  if (
    deck ||
    dialog.open ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.target === clock
  )
    return;
  if (event.key === "[" || event.key === "]")
    show("track", (target + (event.key === "]" ? 1 : -1) + 1260) % 1260);
});
$("play").disabled = false;
$("play").onclick = () => {
  if (frame >= 488) frame = 0;
  toggle(!playing);
};
clock.oninput = () => {
  toggle(false);
  frame = +clock.value;
  dirty = true;
};
$("speed").onclick = () => {
  speed = speed === 4 ? 0.5 : speed * 2;
  $("speed").textContent = speed + "×";
};
$("restart").onclick = () => {
  frame = 0;
  toggle(false);
  dirty = true;
};
function zoom(f, x = W * 0.6, y = H * (mobile ? 0.31 : 0.47)) {
  if (deck) {
    ocean.zoom(f);
    return;
  }
  const next = clamp(z * f, 0.48, 48);
  cx = x + ((cx - x) * next) / z;
  cy = y + ((cy - y) * next) / z;
  z = next;
  dirty = true;
}
$("plus").onclick = () => zoom(1.5);
$("minus").onclick = () => zoom(1 / 1.5);
$("fit").onclick = () => (deck ? ocean.reset() : fit());
$("home").onclick = () => {
  if (deck) leaveSea();
  show("overview");
};
let start;
const pointers = new Map();
const gap = () => {
  const [a, b] = pointers.values();
  return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
};
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, e);
  start = pointers.size === 1 ? e : null;
};
canvas.onpointermove = (e) => {
  const old = pointers.get(e.pointerId);
  if (!old) return;
  const before = pointers.size === 2 ? gap() : 0;
  pointers.set(e.pointerId, e);
  if (before) {
    const [a, b] = pointers.values();
    zoom(gap() / before, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
  } else {
    cx += e.clientX - old.clientX;
    cy += e.clientY - old.clientY;
    dirty = true;
  }
};
canvas.onpointercancel = (e) => {
  pointers.delete(e.pointerId);
  start = null;
};
canvas.onpointerup = (e) => {
  pointers.delete(e.pointerId);
  if (
    !start ||
    Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6 ||
    !["overview", "track"].includes(mode)
  )
    return;
  let closest = 15,
    id = -1;
  for (let i = 0; i < 1260; i++)
    for (let k = 0; k <= frame; k++) {
      const p = paths[i][k],
        d = Math.hypot(e.clientX - cx - z * p[0], e.clientY - cy + z * p[1]);
      if (d < closest) {
        closest = d;
        id = i;
      }
    }
  if (id !== -1) show("track", id);
};
canvas.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
};
let saved;
function leaveSea() {
  deck = false;
  document.body.classList.remove("deck");
  canvas.hidden = false;
  $("sea").hidden = true;
  $("view").lastElementChild.textContent = "Sea level";
  show(mode, focus);
  [frame, cx, cy, z] = saved;
  dirty = true;
}
$("view").onclick = async () => {
  if (deck) {
    saved[0] = frame;
    leaveSea();
    return;
  }
  const btn = $("view");
  btn.disabled = true;
  try {
    ocean ??= (await import("./ocean.js")).createOcean($("sea"));
    saved = [frame, cx, cy, z];
    deck = true;
    canvas.hidden = true;
    $("sea").hidden = false;
    document.body.classList.add("deck");
    btn.lastElementChild.textContent = "Chart";
    scene("Illustration · Drag to orbit", "HMS <i>Terror</i>", "");
    legend([
      [
        gold,
        mode === "prior"
          ? "1847 · prior season"
          : `Track ${paths.indexOf(active) + 1} · wind-driven trial`,
      ],
    ]);
    ocean.resize();
    dirty = true;
  } catch (error) {
    btn.lastElementChild.textContent = "WebGL unavailable";
    console.error(error);
  } finally {
    btn.disabled = false;
  }
};
window.onresize = resize;
resize();
show("overview");
tick(0);
