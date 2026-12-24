import { geometry, streetNetwork } from "./roads.js";
import { streets } from "./streets.js";
import { paintCity } from "./city.js";
import { icons } from "./icons.js";

const $ = (sel) => document.querySelector(sel);
const root = document.documentElement,
  stage = $("#stage"),
  scene = $("#scene");
const card = $("#card"),
  map = $("#map"),
  pin = $("#pin"),
  pogo = $("#pogo"),
  bubble = $("#bubble");
const dialog = $("#dialog"),
  split = $("#split"),
  compare = $("#comparison");
const low = matchMedia("(prefers-reduced-motion:reduce)"),
  compact = matchMedia("(max-width:759px)");
const lang = (id, en) => (root.lang === "id" ? id : en);
const safe = (s) =>
  s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const icon = (name, size = 20, weight = "regular") =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 256 256" fill="currentColor" aria-hidden="true">' +
  [icons[name][weight]]
    .flat()
    .map((p) => '<path d="' + p.d + '" opacity="' + (p.duo ? 0.25 : 1) + '"/>')
    .join("") +
  "</svg>";
const label = (el, t) => {
  el.title = t;
  el.setAttribute("aria-label", t);
};
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const rect = (el) => el.getBoundingClientRect();
const run = (el, frames, ms, easing = "cubic-bezier(.2,.78,.2,1)") =>
  low.matches ? null : el.animate(frames, { duration: ms, easing });
const announce = (text) => ($("#announce").textContent = text);
const primary = (key, text, symbol) =>
  '<button class="primary" data-action="' + key + '">' + text + icon(symbol, 19, "bold") + "</button>";
const photo = () => $("#before").src,
  repair = () => $("#after").src;
const issue = () => custom || lang("Jalan berlubang", "Pothole in the road");
function setFrame(frame, flip = false) {
  const el = $(".sprite");
  el.style.backgroundPosition = ((frame % 8) / 7) * 100 + "% " + (Math.floor(frame / 8) / 3) * 100 + "%";
  el.style.transform = flip ? "scaleX(-1)" : "none";
}
function pose(frames, ms = 115, flip = false) {
  clearTimeout(waveTimer);
  clearTimeout(idleTimer);
  if (low.matches || !active || stage.classList.contains("helmet")) {
    setFrame(step === 5 ? 18 : 0);
    return;
  }
  let i = 0;
  function next() {
    if (i < frames.length) {
      setFrame(frames[i++], flip);
      waveTimer = setTimeout(next, ms);
      return;
    }
    setFrame(step === 5 ? 18 : 0);
    if (step !== 5) idleTimer = setTimeout(() => pose([1, 2, 3, 4, 5], 105), 3800 + Math.random() * 2300);
  }
  next();
}
function bounce() {
  run(
    $(".jump"),
    [
      { transform: "none" },
      { transform: "scaleY(.83)", offset: 0.12 },
      { transform: "translateY(-21px)", offset: 0.45 },
      { transform: "scaleY(.86)", offset: 0.81 },
      { transform: "none" },
    ],
    530,
    "ease-in-out",
  );
  pose([14, 15, 16, 17, 18, 19, 20]);
}
function thumbnail(after = false) {
  return (
    '<div class="row"><button class="thumb" data-action="' +
    (after ? "evidence" : "image") +
    '" aria-label="' +
    lang("Perbesar foto", "Enlarge photo") +
    '"><img src="' +
    (after ? repair() : photo()) +
    '" alt=""></button><div>' +
    safe(issue()) +
    "<small>Airmadidi · #SG-042</small></div></div>"
  );
}
function preview(after = false) {
  const label = after ? lang("Bukti terlampir", "Photo attached") : lang("Jalan rusak", "Road damage");
  return (
    '<button class="preview" data-action="' +
    (after ? "evidence" : "image") +
    '" aria-label="' +
    lang("Perbesar foto", "Enlarge photo") +
    '"><img src="' +
    (after ? repair() : photo()) +
    '" alt=""><span class="imgtag">' +
    icon(after ? "CheckCircle" : "RoadHorizon", 16, "bold") +
    label +
    '</span><span class="expand">' +
    icon("MagnifyingGlass", 17, "bold") +
    "</span></button>"
  );
}
const status = (kind, ico, text) => '<span class="status ' + kind + '">' + icon(ico, 16, "bold") + text + "</span>";
const title = (head, description) => "<h2>" + head + "</h2><p>" + description + "</p>";
const tool = (id, symbol, text) =>
  '<button class="tool" data-action="' +
  id +
  '">' +
  icon(symbol, 18, "bold") +
  "<span>" +
  text +
  "</span>" +
  icon("CaretRight", 15, "bold") +
  "</button>";

// Keep the pixel-art fins, lens and cap on separate pivots. Closing the demo
// cancels the whole take, including a shutter press queued during the draw.
const cameraMoves = new Set();
let unpacking;
function cameraMove(selector, frames, duration, easing = "ease-in-out") {
  const a = run($(selector), frames, duration, easing);
  if (!a) return;
  cameraMoves.add(a);
  const release = () => cameraMoves.delete(a);
  a.finished.then(release, release);
  return a;
}
function stopCamera() {
  for (const a of cameraMoves) a.cancel();
  cameraMoves.clear();
  unpacking = null;
}
function drawCamera() {
  stopCamera();
  if (low.matches) return;
  if (!proof) {
    cameraMove(
      ".jump",
      [
        { transform: "scale(.66)" },
        { transform: "translateY(-17px) scale(.85)", offset: 0.41 },
        { transform: "scale(1.06,.91)", offset: 0.74 },
        { transform: "none" },
      ],
      595,
    );
  }
  cameraMove(
    "#hardHat",
    [
      { transform: "none" },
      { transform: "translateY(-3px) rotate(5deg)", offset: 0.31 },
      { transform: "translateY(1px)", offset: 0.6 },
      { transform: "none" },
    ],
    675,
  );
  cameraMove(
    "#look",
    [
      { transform: "none" },
      { transform: "translate(3px,2px)", offset: 0.4 },
      { transform: "translate(3px,2px)", offset: 0.7 },
      { transform: "none" },
    ],
    830,
  );
  cameraMove(
    "#rightFin",
    [
      { transform: "translate(0,-11px)" },
      { transform: "translate(0,-11px)", offset: 0.33 },
      { transform: "translate(8px,1px)", offset: 0.57 },
      { transform: "translate(4px,-4px)", offset: 0.77 },
      { transform: "none" },
    ],
    970,
  );
  cameraMove(
    "#leftFin",
    [
      { transform: "translate(-2px,0)" },
      { transform: "translate(-2px,0)", offset: 0.5 },
      { transform: "translate(5px,-2px)", offset: 0.77 },
      { transform: "none" },
    ],
    970,
  );
  unpacking = cameraMove(
    "#cameraBody",
    [
      { opacity: 0, transform: "translate(21px,4px) scale(.25)" },
      { opacity: 0, transform: "translate(21px,4px) scale(.25)", offset: 0.36 },
      { opacity: 1, transform: "translate(19px,1px) scale(.64) rotate(16deg)", offset: 0.5 },
      { opacity: 1, transform: "translate(6px,-4px) scale(1.04) rotate(-7deg)", offset: 0.73 },
      { opacity: 1, transform: "translateY(1px)", offset: 0.9 },
      { opacity: 1, transform: "none" },
    ],
    1030,
  );
}
async function takePhoto() {
  if (busy || task() !== "photo") return;
  const epoch = session;
  busy = true;
  stage.inert = true;
  stage.setAttribute("aria-busy", "true");
  clearTimeout(blip);
  card.querySelector(".primary").textContent = lang("Memotret…", "Taking photo…");
  if (unpacking?.playState === "running") await unpacking.finished.catch(() => {});
  if (epoch !== session) return;
  if (!low.matches) {
    stage.dataset.camera = "focusing";
    bubble.textContent = lang("Fokus…", "Focusing…");
    cameraMove("#hardHat", [{ transform: "none" }, { transform: "translateY(-3px)" }, { transform: "none" }], 520);
    const raise = cameraMove(
      "#cameraGrip",
      [
        { transform: "none" },
        { transform: "translateY(1px) rotate(3deg)", offset: 0.13 },
        { transform: "translateY(-18px)", offset: 0.59 },
        { transform: "translateY(-16px)", offset: 0.75 },
        { transform: "translateY(-16px)" },
      ],
      510,
    );
    await raise.finished.catch(() => {});
    if (epoch !== session) return;
  }
  if (!low.matches) {
    bubble.textContent = lang("Cekrek!", "Snap!");
    cameraMove(
      "#bulb",
      [
        { opacity: 0, transform: "scale(.3)" },
        { opacity: 1, transform: "scale(1.6)", offset: 0.22 },
        { opacity: 1, transform: "scale(1.1)", offset: 0.48 },
        { opacity: 0, transform: "scale(.5)" },
      ],
      315,
      "ease-out",
    );
    cameraMove("#flash", [{ opacity: 0 }, { opacity: 0.57, offset: 0.19 }, { opacity: 0 }], 345, "ease-out");
    const lower = cameraMove(
      "#cameraGrip",
      [
        { transform: "translateY(-16px)" },
        { transform: "translateY(-18px) rotate(-3deg)", offset: 0.16 },
        { transform: "translateY(-16px)", offset: 0.47 },
        { transform: "translateY(1px)" },
      ],
      465,
    );
    await lower.finished.catch(() => {});
    if (epoch !== session) return;
  }
  busy = false;
  stage.inert = false;
  stage.removeAttribute("aria-busy");
  proof = true;
  render(true);
  cameraMove(
    ".jump",
    [{ transform: "none" }, { transform: "translateY(-8px)", offset: 0.42 }, { transform: "none" }],
    375,
  );
  cameraMove(
    ".preview img",
    [
      { filter: "brightness(1.65)", transform: "scale(1.1)" },
      { filter: "brightness(1)", transform: "none" },
    ],
    570,
  );
}
function setSplit(value) {
  split.value = value;
  split.setAttribute(
    "aria-valuetext",
    split.value +
      "% " +
      lang("sebelum", "before") +
      ", " +
      (100 - Number(split.value)) +
      "% " +
      lang("sesudah", "after"),
  );
  layoutComparison();
}
function stopReveal() {
  cancelAnimationFrame(revealId);
  revealId = 0;
}
function reveal() {
  stopReveal();
  if (low.matches) {
    setSplit(50);
    return;
  }
  const start = performance.now();
  function tick(now) {
    const t = clamp((now - start) / 1450, 0, 1);
    setSplit(50 + 42 * Math.cos(t * Math.PI * 1.5) * (1 - t * 0.4));
    if (t < 1) revealId = requestAnimationFrame(tick);
    else setSplit(50);
  }
  setSplit(92);
  revealId = requestAnimationFrame(tick);
}
split.addEventListener("pointerdown", stopReveal);
split.addEventListener("keydown", stopReveal);
split.addEventListener("input", () => {
  stopReveal();
  setSplit(split.value);
  pose([6, 8, 10, 12], 70);
});
split.addEventListener("change", bounce);

function assistantSample(i) {
  const samples = [
    lang(
      "Judul “" +
        issue() +
        "”, foto, dan lokasi " +
        coords() +
        " sudah terisi. Cek apakah pin sudah tepat sebelum mengirim.",
      "“" +
        issue() +
        "” has a photo and a location at " +
        coords() +
        ". Check that the pin marks the right spot before you send.",
    ),
    lang(
      "Petugas akan menerima foto dan pin di Airmadidi. Di tahap berikutnya, kamu bisa melihat laporan dari sisi petugas.",
      "An officer receives the photo and your Airmadidi map pin. You’ll see their side of the report next.",
    ),
    lang(
      "Setelah perbaikan selesai, buka laporan untuk membandingkan foto awal dan foto yang dikirim petugas.",
      "When the repair is complete, open the report to compare your photo with the one the officer sends back.",
    ),
  ];
  $("#answer").textContent = samples[i];
  dialog.querySelectorAll("[data-question]").forEach((el, j) => el.setAttribute("aria-pressed", String(j === i)));
  run(
    $("#answer"),
    [
      { opacity: 0.2, translate: "0 5px" },
      { opacity: 1, translate: "0 0" },
    ],
    230,
  );
}
function modal(type) {
  const titles = {
    edit: lang("Judul laporan", "Report title"),
    image: issue(),
    evidence: lang("Bukti perbaikan", "Repair evidence"),
    info: lang("Tentang demo", "About the demo"),
    history: lang("Riwayat laporan", "Report history"),
    ai: "SIAGA AI",
  };
  const t = titles[type];
  let body = "";
  if (type === "edit")
    body =
      '<form id="editor"><input aria-labelledby="dialogTitle" required maxlength="48" value="' +
      safe(issue()) +
      '" autocomplete="off"><button class="primary" type="submit">' +
      lang("Simpan", "Save") +
      "</button></form>";
  if (type === "image" || type === "evidence")
    body = '<img class="photo" alt="' + safe(t) + '" src="' + (type === "image" ? photo() : repair()) + '">';
  if (type === "info")
    body =
      "<p>" +
      lang(
        "SIAGA membantu warga melaporkan masalah dan melihat tindak lanjut dari petugas.",
        "SIAGA lets residents report local issues and see how officers respond.",
      ) +
      "</p><p>" +
      lang(
        "Gerakkan pin di Airmadidi lalu ikuti petugas dari pos ke titik laporan. Pos, rute dan jarak hanya simulasi.",
        "Move the pin in Airmadidi, then follow the crew to the report. The service post, journey and distances are illustrative.",
      ) +
      "</p><p>" +
      lang(
        "Demo lokal ini memakai contoh jawaban SIAGA AI. Foto sesudah perbaikan dibuat dengan AI. Kamera, GPS, dan layanan pelaporan asli tidak dipakai.",
        "This local demo uses sample SIAGA AI responses. The repair photo is AI-generated. It uses no camera, GPS or live reporting service.",
      ) +
      '</p><p><small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap contributors</a> · ODbL<br>' +
      lang("Foto", "Photo") +
      " · Роман Рябенко, Wikimedia Commons (CC0)</small></p>";
  if (type === "history")
    body =
      "<p><strong>" +
      safe(issue()) +
      "</strong><br>Airmadidi · #SG-042<br>" +
      coords() +
      '</p><ol class="history">' +
      [
        [lang("Diterima", "Received"), lang("Pogo mengirim foto dan lokasi.", "Pogo shared the photo and location.")],
        [lang("Ditangani", "In progress"), lang("Petugas menambal jalan berlubang.", "The crew patched the pothole.")],
        [lang("Selesai", "Resolved"), lang("Pogo menerima bukti perbaikan.", "Pogo received the repair photo.")],
      ]
        .map(
          ([head, desc]) =>
            "<li>" + icon("CheckCircle", 22, "fill") + "<div>" + head + "<small>" + desc + "</small></div></li>",
        )
        .join("") +
      "</ol>" +
      primary("reset", lang("Ulangi demo", "Replay demo"), "ClockCounterClockwise");
  if (type === "ai")
    body =
      "<p>" +
      lang("Contoh respons untuk laporanmu", "Sample responses for your report") +
      '</p><div class="choices">' +
      [
        lang("Sudah lengkap?", "Is it ready?"),
        lang("Siapa penerimanya?", "Who gets it?"),
        lang("Bagaimana cek hasilnya?", "How do I check the repair?"),
      ]
        .map((q, i) => '<button data-question="' + i + '">' + q + "</button>")
        .join("") +
      '</div><p id="answer" role="status"></p>';
  dialog.classList.toggle("picture", type === "image" || type === "evidence");
  dialog.innerHTML =
    '<div class="dialogHead"><h2 id="dialogTitle">' +
    safe(t) +
    '</h2><button class="tiny" data-action="close" aria-label="' +
    lang("Tutup", "Close") +
    '">' +
    icon("X", 20) +
    "</button></div>" +
    body;
  dialog.showModal();
  if (type === "ai") assistantSample(0);
  if (type === "edit") {
    const field = dialog.querySelector("input");
    field.select();
    field.oninput = () => field.setCustomValidity("");
    $("#editor").onsubmit = (e) => {
      e.preventDefault();
      if (!field.value.trim()) {
        field.setCustomValidity(lang("Isi judul laporan.", "Enter a report title."));
        field.reportValidity();
        return;
      }
      custom = field.value.trim();
      dialog.close();
      render();
      $('#card [data-action="edit"]').focus({ preventScroll: true });
    };
  }
}
// A drag that starts inside also ends in a click out here, so both the press and the release must be outside.
let pressed = false;
function onBackdrop(e) {
  if (e.target !== dialog) return false;
  const b = rect(dialog);
  return e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom;
}
dialog.addEventListener("click", (e) => {
  if (pressed && onBackdrop(e)) dialog.close();
});

const network = streetNetwork(streets.roads);
const { mix, length: distance } = geometry;
const world = $("#world"),
  office = $("#office"),
  vehicle = $("#vehicle"),
  phone = $("#phone");
let custom = "",
  step = 0,
  proof = false,
  pos = network.home,
  trip = network.route(pos),
  comparing = false;
let session = 0,
  busy = false,
  active = false,
  waveTimer,
  idleTimer,
  blip,
  revealId,
  drag = null;
let progress = 0,
  paused = false,
  frameId,
  cam,
  flat = false,
  zoom = 1,
  pan = { x: 0, y: 0 },
  painted = false;
const coords = () => geometry.coords(pos);
const task = () => ["send", "dispatch", "travel", proof ? "resolve" : "photo", "resolve", "result"][step];
const amount = (meters) => (meters >= 1000 ? (meters / 1000).toFixed(1) + " km" : Math.round(meters) + " m");
const sceneSize = () => ({ w: compact.matches ? scene.clientWidth : phone.offsetLeft, h: scene.clientHeight });
const ease = (t) => t * t * (3 - 2 * t);
function project(p, c = cam) {
  const dx = p.x - c.x,
    dy = p.y - c.y,
    a = Math.cos(c.angle),
    b = Math.sin(c.angle);
  const u = (a * dx - b * dy) * c.s,
    v = (b * dx + a * dy) * c.s;
  const f = 1 - (v * Math.sin(c.tilt)) / c.d;
  return { x: c.ox + u / f, y: c.oy + (v * Math.cos(c.tilt)) / f };
}
function unproject(x, y, c = cam) {
  const dy = y - c.oy;
  const v = dy / (Math.cos(c.tilt) + (dy * Math.sin(c.tilt)) / c.d);
  const u = (x - c.ox) * (1 - (v * Math.sin(c.tilt)) / c.d);
  const a = Math.cos(c.angle),
    b = Math.sin(c.angle);
  return { x: c.x + (a * u + b * v) / c.s, y: c.y + (a * v - b * u) / c.s };
}
function overview() {
  const { w, h } = sceneSize(),
    small = w < 550;
  const angle = flat ? 0 : 0.12,
    tilt = flat ? 0 : 0.77;
  const a = Math.cos(angle),
    b = Math.sin(angle);
  const x = trip.steps.map((p) => a * p.x - b * p.y),
    y = trip.steps.map((p) => b * p.x + a * p.y);
  const minX = Math.min(...x),
    maxX = Math.max(...x),
    minY = Math.min(...y),
    maxY = Math.max(...y);
  const mx = (minX + maxX) / 2,
    my = (minY + maxY) / 2;
  const usableW = w - (small ? 150 : 255),
    usableH = h - (compact.matches ? 156 : 240);
  const s = Math.min(
    usableW / Math.max(1, maxX - minX),
    usableH / Math.max(1, (maxY - minY) * Math.cos(tilt)),
    small ? 0.85 : 1.32,
  );
  return {
    x: a * mx + b * my,
    y: a * my - b * mx,
    s: s * (step === 0 ? 0.89 : 1),
    angle,
    tilt,
    d: Math.max(630, h * 1.88),
    ox: w * 0.5 + (small ? 18 : 12),
    oy: h * (compact.matches ? 0.57 : 0.53),
  };
}
function cameraTarget() {
  const c = overview(),
    { w, h } = sceneSize();
  const following = step === 2,
    arrived = step >= 3 && !comparing;
  if (following || arrived) {
    const point = { x: 0, y: 0 };
    // Ease through corners while the crew marker stays exactly on the street.
    for (const delta of [-0.048, -0.024, 0, 0.024, 0.048]) {
      const p = trip.at(following ? progress + delta : 1);
      point.x += p.x / 5;
      point.y += p.y / 5;
    }
    const k = following ? ease(Math.min(1, progress * 5.5)) : 1;
    const end = following ? ease(clamp((progress - 0.77) / 0.23, 0, 1)) : 1;
    c.x += (point.x - c.x) * k;
    c.y += (point.y - c.y) * k;
    c.s += (Math.min(1.55, w / 470) + end * 0.52 - c.s) * k;
    c.ox += (w * 0.5 - c.ox) * k;
    c.oy += (h * (compact.matches ? 0.6 : 0.57) - c.oy) * k;
    c.angle = flat ? 0 : c.angle + k * (-0.3 + 0.18 * Math.sin(progress * Math.PI));
    c.tilt = flat ? 0 : c.tilt + k * (0.17 - end * 0.13);
  }
  // Zoom around the pin, so it keeps its place on screen.
  c.x += (pos.x - c.x) * (1 - 1 / zoom);
  c.y += (pos.y - c.y) * (1 - 1 / zoom);
  c.s *= zoom;
  c.x += pan.x;
  c.y += pan.y;
  return c;
}
function put(el, x, y) {
  el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
}
function placePet(x, y) {
  pogo.style.left = x + "px";
  pogo.style.top = y + "px";
  const limit = bubble.offsetWidth / 2 + 6;
  bubble.style.setProperty("--fix", clamp(x, limit, sceneSize().w - limit) - x + "px");
}
function layoutComparison() {
  if (!comparing) return;
  const w = compare.clientWidth,
    x = clamp((w * Number(split.value)) / 100, 30, w - 30);
  compare.style.setProperty("--split", split.value + "%");
  compare.style.setProperty("--grip", x + "px");
  $("#beforeText").style.opacity = split.value < 24 ? "0" : "1";
  $("#afterText").style.opacity = split.value > 76 ? "0" : "1";
  placePet(compare.offsetLeft + x, rect(compare).top - rect(scene).top + compare.clientHeight * 0.56 - 23);
}
function outside({ x, y }) {
  const { w, h } = sceneSize();
  return x < 0 || x > w || y < 30 || y > h - 18;
}
function draw(c) {
  cam = c;
  world.style.transform =
    "translate(" +
    c.ox +
    "px," +
    c.oy +
    "px) perspective(" +
    c.d +
    "px) rotateX(" +
    c.tilt +
    "rad) rotateZ(" +
    c.angle +
    "rad) scale(" +
    c.s +
    ") translate(" +
    -c.x +
    "px," +
    -c.y +
    "px)";
  const { w, h } = sceneSize(),
    target = project(pos),
    post = project(network.post);
  const town = project({ x: 1650, y: 852 });
  // The hint reaches about 180px to the right of the pin, or 130px on phones.
  const flipHint = target.x > w - (compact.matches ? 155 : 195);
  const showHint = step === 0 && target.y >= 120 && !drag;
  // Reserve the handwritten hint's footprint without forcing layout on every camera frame.
  const hintX = target.x + (flipHint ? -1 : 1) * (compact.matches ? 78 : 108);
  const hintY = target.y - (compact.matches ? 75 : 91);
  const nearHint = showHint && Math.abs(town.x - hintX) < (compact.matches ? 105 : 166)
    && Math.abs(town.y - hintY) < (compact.matches ? 21 : 35);
  put($("#district"), town.x, town.y);
  $("#district").hidden =
    nearHint || town.y < 88 || town.x < 72 || town.x > w - 70 || distance(town, target) < 137 || town.y > h - 90 || step === 2;
  put(pin, target.x, target.y);
  put(office, post.x, post.y);
  const small = w < 570,
    after = step >= 3;
  $("#annotation").hidden = !showHint;
  $("#annotation").classList.toggle("flipped", flipHint);
  office.hidden = post.x < 20 || post.y < 72 || post.x > w - 20 || post.y > h - 72 || after;
  pin.hidden = outside(target) || step === 3;
  if (step === 2) {
    const current = trip.at(progress),
      at = project(current),
      next = project(trip.at(progress + 0.035)),
      prev = project(trip.at(progress - 0.02));
    if (distance(at, post) < 54) office.hidden = true;
    if (target.x > w - 42 || target.x < 40 || target.y < 128) pin.hidden = true;
    put(vehicle, at.x, at.y);
    vehicle.firstElementChild.style.rotate = Math.atan2(next.y - prev.y, next.x - prev.x) + Math.PI / 2 + "rad";
    const visited = trip.steps.filter((p) => p.cost < pos.cost * progress);
    const track = [...visited, current].map((p, i) => (i ? "L" : "M") + p.x + " " + p.y).join("");
    for (const path of [$("#routeLine"), $("#routeCore")]) path.setAttribute("d", track);
  }
  if (comparing) {
    layoutComparison();
    return;
  }
  const x = step === 3 ? target.x : target.x + (target.x > w - (small ? 90 : 115) ? -1 : 1) * (small ? 56 : 75);
  const y = target.y + (step === 3 ? 29 : 11);
  placePet(x, y);
  if (step === 3) {
    scene.style.setProperty("--lx", x + 18 + "px");
    scene.style.setProperty("--ly", y - 52 + "px");
  }
  // Not `disabled`: that would drop keyboard focus at the last zoom step.
  $("#in").setAttribute("aria-disabled", zoom >= 1.78);
  $("#out").setAttribute("aria-disabled", zoom <= 0.86);
}
function updateRoute() {
  trip = network.route(pos);
  const d = trip.steps.map((p, i) => (i ? "L" : "M") + p.x + " " + p.y).join("");
  for (const el of $("#directions").children) {
    el.setAttribute("d", d);
    el.setAttribute("pathLength", "1");
    el.style.strokeDasharray = "";
  }
  // Dashed preview spacing uses map units, the traveling line uses normalized length.
  if (step === 0) $("#routeLine").removeAttribute("pathLength");
  const loc = $("#coords");
  if (loc) loc.textContent = coords();
  label(pin, lang("Lokasi laporan", "Report location") + " " + coords());
}
function frameTo(target, ms = 650, then) {
  cancelAnimationFrame(frameId);
  if (!ms || !cam || low.matches || !active) {
    draw(target);
    then?.();
    return;
  }
  const from = cam,
    start = performance.now();
  function tick(now) {
    const t = clamp((now - start) / ms, 0, 1),
      values = {};
    for (const key in target) values[key] = from[key] + (target[key] - from[key]) * ease(t);
    draw(values);
    if (t < 1) frameId = requestAnimationFrame(tick);
    else then?.();
  }
  frameId = requestAnimationFrame(tick);
}
function fit(duration = 580) {
  zoom = 1;
  pan = { x: 0, y: 0 };
  frameTo(cameraTarget(), duration);
}
function updateDistance() {
  stage.style.setProperty("--travel", progress * 100 + "%");
  const output = $("#remaining");
  if (output) output.textContent = amount(trip.meters * (1 - progress));
}
function arriveAtSite() {
  cancelAnimationFrame(frameId);
  progress = 1;
  paused = false;
  step = 3;
  render(true);
}
function drive() {
  cancelAnimationFrame(frameId);
  if (paused || !active) return;
  if (low.matches) {
    arriveAtSite();
    return;
  }
  const ms = clamp(3900 + trip.meters * 0.74, 4500, 7300);
  let last = performance.now();
  function tick(now) {
    const elapsed = clamp(now - last, 0, 90);
    last = now;
    progress = Math.min(1, progress + elapsed / ms);
    draw(cameraTarget());
    updateDistance();
    if (progress < 1) frameId = requestAnimationFrame(tick);
    else arriveAtSite();
  }
  frameId = requestAnimationFrame(tick);
}
function movePin(p, finish) {
  const selected = network.snap(p);
  if (!selected) return;
  pos = selected;
  updateRoute();
  if (!finish) {
    draw(cam);
    return;
  }
  pan = { x: 0, y: 0 };
  // A pin outside the view is hidden and loses focus, so jump to it instead of gliding.
  frameTo(cameraTarget(), outside(project(pos)) ? 0 : 580);
  announce(coords());
  pose([6, 7, 8, 9, 10, 11, 12, 13], 90);
}
function localPoint(e) {
  const b = rect(scene);
  return { x: e.clientX - b.left, y: e.clientY - b.top };
}
map.addEventListener("pointerdown", (e) => {
  if (drag || e.button !== 0 || comparing || step === 2 || step === 3) return;
  const start = localPoint(e),
    onPin = pin.contains(e.target) && step === 0;
  cancelAnimationFrame(frameId);
  drag = { id: e.pointerId, start, onPin, view: cam, point: project(pos), offset: pan, moved: false };
  map.setPointerCapture(e.pointerId);
  if (onPin) {
    pin.classList.add("drag");
    $("#annotation").hidden = true;
  }
});
map.addEventListener("pointermove", (e) => {
  if (drag?.id !== e.pointerId) return;
  const here = localPoint(e),
    d = drag;
  if (!d.moved && distance(d.start, here) < 4) return;
  d.moved = true;
  if (d.onPin) {
    const { w, h } = sceneSize();
    const x = clamp(d.point.x + here.x - d.start.x, 40, w - 26);
    const y = clamp(d.point.y + here.y - d.start.y, 84, h - 56);
    movePin(unproject(x, y, d.view), false);
  } else {
    const p = unproject(here.x, here.y, d.view),
      q = unproject(d.start.x, d.start.y, d.view);
    const dx = clamp(q.x - p.x + d.offset.x, -360, 360),
      dy = clamp(q.y - p.y + d.offset.y, -325, 325);
    pan = { x: dx, y: dy };
    draw({ ...d.view, x: d.view.x + dx - d.offset.x, y: d.view.y + dy - d.offset.y });
  }
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
  map.addEventListener(type, (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag;
    drag = null;
    pin.classList.remove("drag");
    if (type === "pointerup" && step === 0 && (d.onPin || !d.moved)) {
      if (d.onPin && d.moved) movePin(pos, true);
      else if (!d.onPin && d.start.x < sceneSize().w) movePin(unproject(d.start.x, d.start.y), true);
      else {
        draw(cam);
        pin.focus({ preventScroll: true });
        showHint();
      }
    } else draw(cam);
  });
pin.addEventListener("keydown", (e) => {
  const delta = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
  // Finish the previous glide first. Restarting it on every key repeat leaves the camera behind the pin.
  if (delta) draw(cameraTarget());
  if (e.key === "Home") {
    e.preventDefault();
    movePin(network.home, true);
  }
  if (!delta) return;
  e.preventDefault();
  // Advance past the street midpoint if the nearest projection stays put.
  for (let n = 26; n <= 160; n += 22) {
    const candidate = network.snap({ x: pos.x + n * delta[0], y: pos.y + n * delta[1] });
    if (distance(candidate, pos) > 2) {
      movePin(candidate, true);
      break;
    }
  }
});
pin.addEventListener("click", (e) => {
  if (e.detail === 0) showHint();
});

function itinerary() {
  const remaining = step === 2;
  return (
    '<div class="itinerary"><div>' +
    icon("Buildings", 17, "bold") +
    lang("Pos petugas", "Service post") +
    "</div><div>" +
    icon("MapPin", 17, "fill") +
    "Airmadidi</div></div>" +
    '<div class="journey"><div><span>' +
    (remaining ? lang("Sisa jarak", "Distance left") : lang("Rute ke lokasi", "Route to site")) +
    "</span><b " +
    (remaining ? 'id="remaining"' : "") +
    ">" +
    amount(trip.meters) +
    "</b></div>" +
    (remaining ? "<i></i>" : "") +
    "</div>"
  );
}
function content() {
  switch (task()) {
    case "send":
      return (
        preview() +
        '<div class="reportHead"><h2>' +
        safe(issue()) +
        '</h2><button class="tiny" aria-label="' +
        lang("Ubah judul laporan", "Edit report title") +
        '" data-action="edit">' +
        icon("PencilSimple", 17) +
        "</button></div>" +
        '<button class="place" data-action="map" aria-label="' +
        lang("Atur lokasi", "Edit location") +
        '">' +
        icon("MapPin", 20, "fill") +
        '<span>Airmadidi<small id="coords">' +
        coords() +
        "</small></span>" +
        icon("CaretRight", 15, "bold") +
        "</button>" +
        tool("ai", "Sparkle", lang("Tanya SIAGA AI", "Ask SIAGA AI")) +
        primary("send", lang("Kirim laporan", "Send report"), "PaperPlaneTilt")
      );
    case "dispatch":
      return (
        thumbnail() +
        status("", "Bell", lang("Laporan masuk", "Report received")) +
        title(
          lang("Kirim petugas", "Dispatch a crew"),
          lang(
            "Sekarang kamu petugas SIAGA. Kirim tim dari pos ke titik yang ditandai Pogo.",
            "You’re the officer now. Send a crew from the service post to Pogo’s pin.",
          ),
        ) +
        itinerary() +
        primary("start", lang("Berangkatkan tim", "Dispatch crew"), "NavigationArrow")
      );
    case "travel":
      return (
        thumbnail() +
        status("work", "NavigationArrow", lang("Dalam perjalanan", "En route")) +
        title(
          lang("Tim menuju lokasi", "Crew on the way"),
          lang(
            "Ikuti penanda biru sampai tim tiba di titik laporan.",
            "Follow the blue marker as the crew heads to the reported pothole.",
          ),
        ) +
        itinerary() +
        '<div class="meterControls"><button class="tiny" id="pause" data-action="pause"></button>' +
        primary("skip", lang("Langsung tiba", "Skip to arrival"), "CaretRight") +
        "</div>"
      );
    case "photo":
      return (
        thumbnail() +
        status("work", "Check", lang("Tim sudah tiba", "Crew on site")) +
        title(
          lang("Foto hasil perbaikan", "Capture the repair"),
          lang(
            "Tim sudah menambal jalan. Ambil foto hasilnya untuk laporan Pogo.",
            "The crew patched the road. Take a photo so Pogo can see the repair.",
          ),
        ) +
        itinerary() +
        primary("snap", lang("Ambil foto hasil", "Take repair photo"), "Camera")
      );
    case "resolve":
      return (
        preview(true) +
        title(
          lang("Kirim ke Pogo", "Send it back to Pogo"),
          lang(
            "Foto ini akan muncul di samping foto awal di laporan #SG-042.",
            "Pogo will see this photo next to the original in report #SG-042.",
          ),
        ) +
        '<button class="action retake" data-action="retake">' +
        icon("ClockCounterClockwise", 16, "bold") +
        lang("Foto ulang", "Retake photo") +
        "</button>" +
        primary("finish", lang("Kirim & selesaikan", "Send & resolve"), "CheckCircle")
      );
    case "result":
      return (
        '<div class="resultInfo">' +
        thumbnail(true) +
        "</div>" +
        status("good", "CheckCircle", lang("Selesai", "Resolved") + " · #SG-042") +
        title(
          lang("Jalan kembali mulus", "The road is fixed"),
          comparing
            ? lang(
                "Geser pembatas untuk membandingkan kedua foto.",
                "Drag the divider to compare the original photo with the repair.",
              )
            : lang("Laporan selesai di titik yang kamu pilih.", "The repair is complete at the location you marked."),
        ) +
        tool(
          "compare",
          comparing ? "MapTrifold" : "ImageSquare",
          comparing ? lang("Lihat peta", "View map") : lang("Bandingkan foto", "Compare photos"),
        ) +
        tool("history", "ListBullets", lang("Riwayat laporan", "Report history")) +
        '<a href="/projects/siaga" target="_top" class="primary">' +
        lang("Baca studi kasus", "Read case study") +
        icon("ArrowLeft", 18, "bold") +
        "</a>"
      );
  }
}
function updatePause() {
  const el = $("#pause");
  if (!el) return;
  label(el, paused ? lang("Lanjutkan perjalanan", "Resume journey") : lang("Jeda perjalanan", "Pause journey"));
  el.innerHTML =
    '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" fill="currentColor"><path d="' +
    (paused ? "M6 3l11 7-11 7z" : "M5 4h3v12H5zm7 0h3v12h-3z") +
    '"/></svg>';
}
function controls() {
  for (const [key, t] of [
    ["leave", lang("Kembali ke proyek (Esc)", "Back to projects (Esc)")],
    ["info", lang("Tentang demo", "About the demo")],
    ["in", lang("Perbesar peta", "Zoom in")],
    ["out", lang("Perkecil peta", "Zoom out")],
    ["view", flat ? lang("Lihat peta 3D", "Tilt to 3D") : lang("Lihat peta 2D", "View in 2D")],
    ["center", lang("Pusatkan peta", "Recenter map")],
    [
      "pogo",
      task() === "photo"
        ? lang("Ambil foto bersama Pogo", "Take photo with Pogo")
        : lang("Sapa Pogo untuk petunjuk", "Ask Pogo for a hint"),
    ],
  ])
    label($("#" + key), t);
  for (const code of ["id", "en"])
    $('[data-action="' + code + '"]').setAttribute("aria-pressed", String(root.lang === code));
  $("#view").textContent = flat ? "3D" : "2D";
  $("#award").textContent = lang("Juara 3 · ProxoCoris 2026", "3rd place · ProxoCoris 2026");
  $("#postTitle").textContent = lang("Pos petugas", "Service post");
  $("#hint").textContent = lang("Geser pin", "Drag the pin");
  $("#pinHelp").textContent = lang(
    "Geser pin dengan tombol panah. Tekan Home untuk mengatur ulang.",
    "Use arrow keys to move the pin. Home resets the location.",
  );
  map.setAttribute("aria-label", lang("Peta simulasi Airmadidi", "Simulated map of Airmadidi"));
  $("#beforeText").textContent = lang("Sebelum", "Before");
  $("#afterText").textContent = lang("Sesudah", "After");
  $("#before").alt = lang("Lubang pada jalan beraspal", "Pothole in the road");
  $("#after").alt = lang("Simulasi jalan setelah diperbaiki", "Simulated road repair");
  split.setAttribute("aria-label", lang("Bandingkan foto sebelum dan sesudah", "Compare before and after"));
  const names = [lang("Laporkan", "Report"), lang("Tanggapi", "Respond"), lang("Selesai", "Resolve")];
  const k = step === 0 ? 0 : step < 3 ? 1 : step === 3 ? 2 : 3;
  $("#steps").innerHTML = names
    .map(
      (t, i) =>
        "<li " +
        (i === k ? 'aria-current="step"' : i < k ? 'class="done"' : "") +
        '><span class="num">' +
        (i < k ? icon("Check", 14, "bold") : i + 1) +
        "</span>" +
        t +
        "</li>",
    )
    .join("");
  const replay = lang("Ulangi demo", "Replay demo");
  $("#reset").innerHTML = icon("ClockCounterClockwise", 18, "bold") + replay;
  label($("#reset"), replay);
  updatePause();
  updateDistance();
}
function showHint() {
  const messages = [
    lang("Geser pin ke lokasi lubang.", "Drag the pin to the pothole."),
    lang("Berangkatkan tim!", "Send the crew!"),
    "",
    "",
    "",
    lang("Terima kasih!", "Thanks for helping!"),
  ];
  clearTimeout(blip);
  bubble.textContent = step === 3 ? lang("Siap dikirim!", "Ready to send!") : messages[step];
  bubble.hidden = false;
  announce(bubble.textContent);
  bounce();
  draw(cam);
  if (step !== 3)
    blip = setTimeout(() => {
      bubble.hidden = true;
    }, 2600);
}
function render(motion = false) {
  // Fetch the second photo during dispatch, after the map and first photo are ready.
  if (step === 1) $("#after").loading = "eager";
  cancelAnimationFrame(frameId);
  clearTimeout(blip);
  stopReveal();
  stage.dataset.step = step;
  stage.classList.toggle("comparing", comparing);
  stage.classList.toggle("helmet", step === 3);
  if (step === 3) stage.dataset.camera = proof ? "taken" : "ready";
  else delete stage.dataset.camera;
  const resident = step === 0 || step === 5;
  const role = resident ? lang("Warga", "Resident") : lang("Petugas", "Officer");
  const mark = resident ? "UserCircle" : "Buildings";
  card.setAttribute("aria-label", "SIAGA · " + role);
  card.innerHTML =
    '<div class="cardHead"><div class="brand"><img alt="" src="./siaga.webp">SIAGA</div><span class="role">' +
    icon(mark, 18) +
    role +
    "</span></div>" +
    content();
  card.scrollTop = 0;
  $("#tools").hidden = step === 2 || step === 3 || comparing;
  pin.disabled = step !== 0;
  vehicle.hidden = step !== 2;
  pogo.disabled = comparing;
  pogo.hidden = step === 2;
  compare.hidden = !comparing;
  map.inert = comparing;
  bubble.hidden = step !== 3;
  if (step === 3)
    bubble.textContent = proof
      ? lang("Siap dikirim!", "Ready to send!")
      : lang("Yuk, foto hasilnya!", "Let’s get a photo!");
  controls();
  updateRoute();
  if (motion) {
    zoom = 1;
    pan = { x: 0, y: 0 };
  }
  if (comparing) setSplit(split.value);
  if (step === 2) {
    draw(cameraTarget());
    drive();
    if (step !== 2) return;
  } else frameTo(cameraTarget(), motion ? (step === 1 ? 920 : 600) : 0);
  if (step === 5) pose([18]);
  else pose([0]);
  if (!motion) return;
  if (task() === "photo") drawCamera();
  else if (!comparing && step !== 3) bounce();
  if (comparing) {
    run(
      compare,
      [
        { opacity: 0, scale: ".64", borderRadius: "40px" },
        { opacity: 1, scale: "1", borderRadius: "18px" },
      ],
      660,
    );
    reveal();
  }
  run($("#steps"), [{ opacity: 0.6 }, { opacity: 1 }], 350);
  run(
    card,
    [
      { opacity: 0.15, translate: "0 12px" },
      { opacity: 1, translate: "0 0" },
    ],
    380,
  );
  if (step === 1) {
    for (const el of [$("#routeLine"), $("#routeCore")]) {
      run(el, [{ strokeDasharray: "0 1" }, { strokeDasharray: "1 1" }], 1180, "ease-in-out");
    }
  }
  if (step === 1) run(phone, [{ rotate: "y 0deg" }, { rotate: "y -13deg", offset: 0.4 }, { rotate: "y 0deg" }], 600);
  announce(role + ". " + card.querySelector("h2").textContent);
  const focus = comparing ? split : card.querySelector(".primary");
  focus?.focus({ preventScroll: true });
}
function cleanup() {
  session++;
  cancelAnimationFrame(frameId);
  stopReveal();
  stopCamera();
  clearTimeout(blip);
  clearTimeout(waveTimer);
  clearTimeout(idleTimer);
  busy = false;
  stage.inert = false;
  stage.removeAttribute("aria-busy");
  drag = null;
  pin.classList.remove("drag");
  if (dialog.open) dialog.close();
}
function reset(motion = true) {
  cleanup();
  step = 0;
  proof = comparing = paused = false;
  progress = 0;
  custom = "";
  pos = network.home;
  flat = false;
  zoom = 1;
  pan = { x: 0, y: 0 };
  render(motion);
}
function leave() {
  if (dialog.open) return;
  if (window.parent === window) location.replace("/#projects");
  else window.frameElement?.dispatchEvent(new Event("siaga:close"));
}
document.addEventListener("click", (e) => {
  const q = e.target.closest("[data-question]");
  if (q) {
    assistantSample(+q.dataset.question);
    return;
  }
  const key = e.target.closest("[data-action]")?.dataset.action;
  if (!key) return;
  if (key === "leave") {
    leave();
    return;
  }
  if (key === "reset") {
    reset();
    return;
  }
  if (busy) return;
  switch (key) {
    case "id":
    case "en":
      root.lang = key;
      render();
      break;
    case "pogo":
      if (task() === "photo") takePhoto();
      else showHint();
      break;
    case "in":
    case "out":
      zoom = clamp(zoom * (key === "in" ? 1.24 : 1 / 1.24), 0.86, 1.78);
      frameTo(cameraTarget(), 340);
      break;
    case "view":
      flat = !flat;
      controls();
      frameTo(cameraTarget(), 760);
      break;
    case "center":
      fit();
      break;
    case "map":
      fit();
      pin.focus({ preventScroll: true });
      showHint();
      break;
    case "send":
      step = 1;
      render(true);
      break;
    case "start":
      step = 2;
      progress = 0;
      paused = false;
      render(true);
      break;
    case "pause":
      paused = !paused;
      updatePause();
      drive();
      break;
    case "skip":
      arriveAtSite();
      break;
    case "snap":
      takePhoto();
      break;
    case "retake":
      proof = false;
      render(true);
      break;
    case "finish":
      step = 5;
      comparing = true;
      render(true);
      break;
    case "compare":
      comparing = !comparing;
      render(true);
      break;
    case "close":
      dialog.close();
      break;
    case "image":
    case "evidence":
    case "edit":
    case "history":
    case "info":
    case "ai":
      modal(key);
      break;
  }
});
// While a photo is taken the stage is inert, so a click on it lands on the body too.
const onMargin = (e) => e.target === document.body && !busy;
document.addEventListener("pointerdown", (e) => {
  pressed = onMargin(e) || onBackdrop(e);
});
document.body.addEventListener("click", (e) => {
  if (pressed && onMargin(e)) leave();
});
document.addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) e.preventDefault();
  if (dialog.open) return;
  if (e.key === "Escape") {
    e.preventDefault();
    leave();
    return;
  }
  if (e.key !== "Tab") return;
  const order = [...document.querySelectorAll("a[href],button:not(:disabled),input")].filter(
    (n) => n.getClientRects().length && !n.closest("[inert]"),
  );
  const first = order[0],
    last = order.at(-1);
  if (first && ((e.shiftKey && document.activeElement === first) || (!e.shiftKey && document.activeElement === last))) {
    e.preventDefault();
    (e.shiftKey ? last : first).focus({ preventScroll: true });
  }
});
$("#center").innerHTML = icon("GpsFix", 20, "bold");
$("#leave").innerHTML = icon("X", 18, "bold");
$("#info").innerHTML = icon("Info", 20);
$("#officeIcon").innerHTML = icon("Buildings", 19, "bold");
$("#vehicle").innerHTML =
  '<svg viewBox="0 0 22 22" aria-hidden="true"><path fill="white" d="M11 0L21 21l-10-4-10 4Z"/></svg>';
$("#grip").innerHTML = icon("CaretLeft", 16, "bold") + icon("CaretRight", 16, "bold");
function paint() {
  if (painted) return;
  paintCity($("#city"));
  painted = true;
}
new ResizeObserver(() => {
  if (!scene.clientWidth || !cam || !active) return;
  if (step !== 2) cancelAnimationFrame(frameId);
  draw(cameraTarget());
}).observe(scene);
low.addEventListener("change", () => {
  if (low.matches) {
    for (const a of cameraMoves) a.finish();
    if (!active) return;
    if (step === 2) arriveAtSite();
    else {
      cancelAnimationFrame(frameId);
      draw(cameraTarget());
    }
  }
  stopReveal();
  if (comparing) setSplit(50);
  pose([0]);
});
window.siaga = {
  prepare() {
    paint();
    if (step === 5) reset(false);
    else render();
    window.scrollTo(0, 0);
  },
  arrive(keyboard) {
    active = true;
    pose([14, 15, 16, 17, 18, 19, 20]);
    if (step === 2) drive();
    if (keyboard) (step === 0 ? pin : card.querySelector(".primary")).focus({ preventScroll: true });
    else window.focus();
  },
  cleanup() {
    active = false;
    cleanup();
    pose([0]);
  },
  get active() {
    return step !== 5 && !!(step || custom || distance(pos, network.home) > 0.1);
  },
};
if (window.parent === window) {
  window.siaga.prepare();
  window.siaga.arrive(false);
}
