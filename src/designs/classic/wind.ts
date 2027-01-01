import { flushSync } from "react-dom";
import { glassesAnchors } from "@/lib/companion-theme";
import companion from "./components/companion.module.css";

// "Back to top" on Home: one gust blows the footer away and lands the hero. Times are script seconds; RATE maps them to about 3 real seconds.
const RATE = 1.15;
const SWEEP = .42, LEAVE = .74, JUMP = 1.08, SETTLE = .5, ARRIVE = .98, SPROUT = 1.95;
const OPEN = 1.3, LAND = 2.62, END = LAND + .7;
// Atlas cells used only in flight; the landing pose belongs to the companion itself.
const TUMBLE = 29, HANG = 30;

type Options = { delay?: number; duration: number; fill?: FillMode };
type Offset = { x: number; y: number; r: number };
type Ride = {
  from: number;
  now: () => number;
  active: () => boolean;
  play: (target: Element, keyframes: Keyframe[], options: Options) => void;
  start: () => void;
  at: (seconds: number, callback: () => void) => void;
  cleanup: (callback: () => void) => void;
};

const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const random = (min: number, max: number) => min + Math.random() * (max - min);
const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => { const n = clamp(value); return n * n * (3 - 2 * n); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const steps = Array.from({ length: 13 }, (_, index) => index / 12);

/** Where something is `tau` seconds after coming loose. Departures play it forwards, arrivals backwards, so both read as one gust. */
function drift(tau: number, seed: number, light: number): Offset {
  if (tau <= 0) return { x: 0, y: 0, r: 0 };
  const reach = Math.min(1.3, Math.max(.5, innerWidth / 1280)), go = tau * tau / (tau + .34), loose = smooth(tau / .4);
  return {
    x: reach * (640 * (.75 + .5 * light) * go + loose * Math.sin(tau * 5.1 + seed) * (8 + 44 * light)),
    y: reach * (430 * go - 46 * Math.sin(Math.PI * clamp(tau / .62)) * loose + loose * Math.cos(tau * 4.2 + seed * 1.6) * (6 + 38 * light)),
    r: loose * Math.sin(tau * 4.4 + seed) * (7 + 40 * light) + go * Math.sin(seed * 7.3) * 150 * light,
  };
}
// Neighbours get similar seeds and move as a flock; the gust front crosses the screen from the left.
const seedOf = (x: number, y: number) => x * .006 + y * .009 + random(0, .8);
const front = (x: number, y: number) => clamp((x + y * .3) / (innerWidth + innerHeight * .3)) + random(-.03, .05);

// ---------- Page pieces ----------
const textBlocks = ".hero-identity h1, .hero-identity p, .bio, .experience-title, .system-list dd, .footer h2, .footer p, .calendar-summary, .calendar-updated";
const pieces = [".wind-word", ".heading-word", ".role-underline", ".name-verified", ".avatar-frame", ".command-trigger", ".theme-control",
  ".hero-actions > .button", ".social-profile", ".organization-mark", ".experience-date", ".chevron", ".system-list dt", ".experience-evidence > span",
  ".experience-links a", ".project-tabs", ".project-card", "[data-skill]", ".github-activity .text-link", ".contact-button", ".back-top-control", ".footer-leaf", ".footer-edge-leaf", ".skills-bud"].join();

/** Wraps words for the ride only. The original text nodes come back afterwards, because React still owns them. */
function splitWords(blocks: HTMLElement[]) {
  const undo: (() => void)[] = [];
  for (const block of blocks) {
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT), nodes: Text[] = [];
    while (walker.nextNode()) {
      const node = walker.currentNode as Text;
      if (node.data.trim() && !node.parentElement!.closest(".sr-only")) nodes.push(node);
    }
    for (const node of nodes) {
      // Break after hyphens too, where the browser may already wrap the line.
      const parts = (node.data.match(/\s+|[^\s-]+-*|-+/g) ?? []).map(part => {
        if (!part.trim()) return document.createTextNode(part);
        const word = document.createElement("span");
        word.className = "wind-word"; word.textContent = part;
        return word;
      });
      node.replaceWith(...parts);
      undo.push(() => { parts[0].before(node); parts.forEach(part => part.remove()); });
    }
  }
  return () => undo.forEach(restore => restore());
}

/** Moves whatever is visible `shift` pixels above the current scroll position: 0 is the footer, the scroll distance is the hero. */
function movePieces(ride: Ride, shift: number, arriving: boolean) {
  const measure = (element: Element) => {
    const rect = element.getBoundingClientRect(), y = rect.top + shift;
    // The edge leaf is already turned by CSS, so it only drifts.
    return rect.width > 1 && y + rect.height > -10 && y < innerHeight ? [{ element, x: rect.left, y, width: rect.width, turns: getComputedStyle(element).rotate === "none" }] : [];
  };
  ride.cleanup(splitWords(all(textBlocks).filter(block => measure(block).length)));
  const animate = ({ element, x, y, width, turns }: ReturnType<typeof measure>[number]) => {
    const seed = seedOf(x, y), light = Math.min(.62, Math.max(.06, 1 - width / 200));
    const frame = ({ x: dx, y: dy, r }: Offset, opacity: number) => ({ translate: `${dx.toFixed(1)}px ${dy.toFixed(1)}px`, ...(turns && { rotate: `${r.toFixed(1)}deg` }), opacity });
    if (arriving) ride.play(element, steps.map(p => {
      const { x: dx, y: dy, r } = drift((1 - p) * ARRIVE, seed, light);
      return frame({ x: -dx, y: -dy, r: -r * .55 }, smooth(p / .42));
    }), { delay: JUMP + front(x, y * 1.6) * SETTLE, duration: ARRIVE });
    else ride.play(element, steps.map(p => frame(drift(p * LEAVE, seed, light), 1 - smooth((p - .5) / .5))),
      { delay: front(x + width * .3, y) * SWEEP, duration: LEAVE });
  };
  // A few per frame, in the order the gust reaches them: starting them all at once freezes a slow phone.
  const waiting = [...document.querySelectorAll(pieces)].flatMap(measure).sort((a, b) => a.x + a.y * .3 - b.x - b.y * .3);
  (function next() {
    if (!ride.active()) return;
    waiting.splice(0, 32).forEach(animate); ride.start();
    if (waiting.length) requestAnimationFrame(next);
  })();
}

// ---------- Canvas: contribution squares turning into leaves, dotted lines, and wind trails ----------
const TILE = 72, SPAN = 2.6, MORPH = 8, leafColors = ["#a6c9a9", "#84b48d", "#8da7ff"];

/** One row per colour pair, one column per step from calendar square to leaf. */
function leafSheet(rows: { from: string; to: string; soft?: boolean }[]) {
  const probe = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!;
  const rgba = (color: string) => {
    probe.clearRect(0, 0, 1, 1); probe.fillStyle = color; probe.fillRect(0, 0, 1, 1);
    return probe.getImageData(0, 0, 1, 1).data;
  };
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!, unit = TILE / SPAN;
  canvas.width = TILE * MORPH; canvas.height = TILE * rows.length;
  rows.forEach(({ from, to, soft }, row) => {
    const a = rgba(from), b = rgba(to);
    for (let step = 0; step < MORPH; step++) {
      const m = step / (MORPH - 1), box = (n: number) => Math.sign(n) * Math.abs(n) ** .22 * .5;
      const trace = (end: number) => {
        pen.beginPath();
        for (let index = 0; index <= 28; index++) {
          const c = Math.cos(end * index / 28), s = Math.sin(end * index / 28);
          pen.lineTo(mix(box(c), c * 1.16, m) * unit, mix(box(s), Math.sign(s) * Math.abs(s) ** 1.5 * .47 * (1 - .28 * c), m) * unit);
        }
        pen.closePath();
      };
      pen.setTransform(1, 0, 0, 1, (step + .5) * TILE, (row + .5) * TILE);
      if (soft) pen.scale(.8, .8);
      pen.fillStyle = `rgba(${[0, 1, 2].map(index => Math.round(mix(a[index], b[index], m)))},${mix(a[3], b[3], m) / 255})`;
      trace(Math.PI * 2); pen.fill();
      if (soft) {
        // Stacked strokes fake the blur; a canvas blur filter stalled the first frame for about 130 ms.
        pen.strokeStyle = pen.fillStyle; pen.globalAlpha = .2;
        for (let width = 18; width > 0; width -= 2) { pen.lineWidth = width; pen.stroke(); }
        pen.globalAlpha = 1;
        continue;
      }
      pen.fillStyle = `rgba(10,30,30,${.16 * m})`; trace(Math.PI); pen.fill();
      pen.strokeStyle = `rgba(10,30,30,${.26 * m})`; pen.lineWidth = 1.6;
      pen.beginPath(); pen.moveTo(-1.05 * unit, 0); pen.lineTo(.8 * unit, 0); pen.stroke();
    }
  });
  return canvas;
}

/** A dotted trail on the page's 7px grid rhythm that loops once on its way across. */
function trail(y: number, radius: number, turnAt: number, start: number, duration: number) {
  const points: [number, number][] = [];
  let last: [number, number] | null = null, spare = 0;
  for (let index = 0; index <= 900; index++) {
    const q = index / 900, turn = clamp((q - turnAt) / .3) * Math.PI * 2;
    const point: [number, number] = [mix(-.15, 1.15, q) * innerWidth + Math.sin(turn) * radius, y + Math.sin(q * 5 + y) * 26 - (1 - Math.cos(turn)) * radius + q * 90];
    if (last && (spare += Math.hypot(point[0] - last[0], point[1] - last[1])) >= 7) { points.push(point); spare = 0; }
    last = point;
  }
  return { points, start, duration, tail: Math.min(64, innerWidth / 12) };
}

type FlyingLeaf = {
  x: number; y: number; size: number; row: number; start: number; seed: number; light: number; full: number;
  kind: "square" | "empty" | "guest" | "near" | "homing";
};

function paintWind(ride: Ride) {
  const W = innerWidth, H = innerHeight, small = W < 640, ratio = Math.min(2, devicePixelRatio);
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!;
  canvas.className = "wind-canvas"; canvas.setAttribute("aria-hidden", "true");
  // Fixed pixels: a phone's address bar may resize the viewport during the jump.
  canvas.width = W * ratio; canvas.height = H * ratio; canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
  const css = getComputedStyle(document.documentElement), ink = css.getPropertyValue("--foreground").trim(), grid = css.getPropertyValue("--grid").trim();

  // Colours come from the calendar on screen, so every leaf starts as an exact copy of its square.
  const levels = [0, 1, 2, 3, 4].map(level => { const cell = document.querySelector(`.calendar-day.level-${level}`); return cell ? getComputedStyle(cell).backgroundColor : leafColors[0]; });
  const sheet = leafSheet([
    ...levels.slice(1).flatMap(from => leafColors.map(to => ({ from, to }))),
    { from: levels[0], to: levels[0] },
    ...leafColors.map(color => ({ from: color, to: color, soft: true })),
  ]);
  const EMPTY = 12, SOFT = 13, leaves: FlyingLeaf[] = [];
  for (const cell of all(".calendar-day")) {
    const rect = cell.getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > H) continue;
    const level = Number(cell.className.match(/level-(\d)/)?.[1] ?? 0), x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    leaves.push({
      x, y, size: rect.width, kind: level ? "square" : "empty", row: level ? (level - 1) * 3 + Math.floor(random(0, 3)) : EMPTY,
      start: front(x, y) * SWEEP, seed: seedOf(x, y), light: random(.55, 1), full: Math.max(1, 8 / rect.width) * random(.75, 1.5),
    });
  }
  // Companions from the left fill the moment of the jump; some of them head for the hero branch.
  const branch = document.querySelector(".hero-leaf")?.getBoundingClientRect();
  const target = branch?.width ? { x: branch.left + branch.width * .52, y: branch.top + ride.from + branch.height * .5 } : null;
  for (let index = 0; index < (small ? 22 : 52); index++) {
    const near = index % 7 === 0, homing = !near && !!target && index % 4 === 1;
    leaves.push({
      x: random(-160, -30), y: random(-.55, .7) * H, size: (near ? random(26, 40) : random(8, 15)) * (small ? .75 : 1),
      kind: near ? "near" : homing ? "homing" : "guest", row: near ? SOFT + index % 3 : index % 12,
      start: homing ? random(-.25, .7) : index % 2 ? random(.35, 1) : random(-.25, 1.5), seed: random(0, 9), light: near ? 1.5 : random(.7, 1.15), full: 1,
    });
  }
  leaves.sort((a, b) => a.size * a.full - b.size * b.full);

  // The page's dotted rules come apart into dots, then line up again under the hero.
  const dots: { x: number; y: number; arriving: boolean; seed: number; light: number; start: number }[] = [];
  for (const line of all(".cross-line")) {
    const rule = getComputedStyle(line, "::before");
    if (rule.display === "none") continue;
    const rect = line.getBoundingClientRect(), left = rect.left + parseFloat(rule.left), right = left + parseFloat(rule.width);
    for (const [y, arriving] of [[rect.top, false], [rect.top + ride.from, true]] as const) {
      if (y < 0 || y > H) continue;
      for (let x = Math.max(0, left) + 3.5; x < Math.min(W, right); x += 7) dots.push({
        x, y, arriving, seed: seedOf(x, y), light: random(.4, 1), start: arriving ? JUMP + front(x, y * 1.6) * SETTLE : front(x, y) * SWEEP,
      });
    }
  }
  const trails = ([[.3, 54, .3, 0, 1], [.62, 34, .52, .12, .9], [.12, 70, .44, .5, 1.1], [.48, 44, .2, .95, 1], [.2, 38, .56, 1.3, 1]] as const)
    .map(([y, radius, turnAt, start, duration]) => trail(y * H, radius * (small ? .6 : 1), turnAt, start, duration));

  document.body.append(canvas); ride.cleanup(() => canvas.remove());
  (function draw() {
    if (!ride.active()) return;
    const t = ride.now();
    pen.setTransform(ratio, 0, 0, ratio, 0, 0); pen.clearRect(0, 0, W, H);
    pen.fillStyle = ink;
    for (const { points, start, duration, tail } of trails) {
      const p = (t - start) / duration;
      if (p <= 0 || p >= 1) continue;
      const head = smooth(p) * (points.length + tail);
      for (let index = Math.max(0, Math.ceil(head - tail)); index < Math.min(points.length, head); index++) {
        pen.globalAlpha = Math.sin(Math.PI * (head - index) / tail) * .5;
        pen.fillRect(points[index][0], points[index][1], 1.7, 1.7);
      }
    }
    pen.fillStyle = grid;
    for (const { x, y, arriving, seed, light, start } of dots) {
      const tau = arriving ? start + ARRIVE - t : t - start;
      if (arriving && tau > ARRIVE) continue;
      const offset = drift(tau, seed, light), sign = arriving ? -1 : 1;
      pen.globalAlpha = arriving ? smooth((ARRIVE - tau) / .4) : 1 - smooth((tau - .5) / .5);
      pen.fillRect(x + sign * offset.x - .65, y + sign * offset.y - .65, 1.3, 1.3);
    }
    for (const leaf of leaves) {
      const tau = t - leaf.start, page = leaf.kind === "square" || leaf.kind === "empty";
      if (!page && tau <= 0) continue;
      const offset = drift(page ? tau : tau + .5, leaf.seed, leaf.light), morph = !page ? 1 : leaf.kind === "empty" ? 0 : smooth(tau / .42);
      let x = leaf.x + offset.x, y = leaf.y + offset.y, size = leaf.size * mix(1, leaf.full, morph);
      if (leaf.kind === "homing" && target) {
        const pull = smooth((t - 1.05) / .95);
        x = mix(x, target.x, pull); y = mix(y, target.y - Math.sin(pull * Math.PI) * 70, pull); size *= 1 - smooth((pull - .82) / .18);
      }
      const alpha = leaf.kind === "empty" ? 1 - smooth((tau - .12) / .5) : leaf.kind === "near" ? .62 : 1;
      if (alpha <= 0 || size <= .3 || x > W + 80 || y > H + 80) continue;
      const angle = (offset.r * (leaf.kind === "empty" ? 1 : 1.5) + morph * 24) * Math.PI / 180;
      const flap = mix(1, .32 + .68 * Math.abs(Math.cos(tau * 6 + leaf.seed)), morph), c = Math.cos(angle) * ratio, s = Math.sin(angle) * ratio, half = size * SPAN / 2;
      pen.globalAlpha = alpha;
      pen.setTransform(c, s, -s * flap, c * flap, x * ratio, y * ratio);
      pen.drawImage(sheet, Math.round(morph * (MORPH - 1)) * TILE, leaf.row * TILE, TILE, TILE, -half, -half, half * 2, half * 2);
    }
    requestAnimationFrame(draw);
  })();
}

// ---------- Pogo ----------
/** Tumbles to mid-screen, opens a leaf there, and glides to his spot. The real Pogo waits hidden and takes over on landing. */
function flyPogo(ride: Ride) {
  const pet = document.querySelector<HTMLElement>("[data-companion] > button");
  if (!pet) return;
  const flight = (flying: boolean) => document.dispatchEvent(new CustomEvent("portfolio:flight", { detail: flying }));
  const rect = pet.getBoundingClientRect(), W = innerWidth, H = innerHeight, big = W < 640 ? 1.5 : 1.8;
  const spot = { x: rect.left, y: rect.top + ride.from }, mid = { x: W * .56 - rect.width / 2, y: H * .46 };
  flight(true);
  const actor = document.createElement("div");
  actor.className = "wind-pogo"; actor.inert = true;
  actor.style.width = `${rect.width}px`; actor.style.height = `${rect.height}px`;
  actor.innerHTML = `<div class="wind-swing"><svg class="wind-chute" viewBox="0 0 120 92"><defs><linearGradient id="wind-chute" x1="0" y1="0" x2="1" y2=".4"><stop stop-color="#a6c9a9"/><stop offset="1" stop-color="#8da7ff"/></linearGradient></defs>
    <path class="wind-line" d="M35.5 79 22 38M84.5 79 98 36"/><path fill="url(#wind-chute)" d="M2 44C14 8 74-10 118 34 88 24 40 26 2 44Z"/><path class="wind-vein" d="M2 44C36 20 78 14 118 34M40 26 34 14M62 20 60 7M84 20 90 11"/></svg></div>`;
  // A copy of the real button keeps his sunglasses in the light theme.
  const swing = actor.firstElementChild as HTMLElement, chute = swing.firstElementChild!, rider = pet.cloneNode(true) as HTMLElement;
  rider.style.transform = ""; swing.append(rider);
  const wear = (cell: number) => {
    rider.querySelector<HTMLElement>(`.${companion.sprite}`)!.style.backgroundPosition = `${(cell % 8) / 7 * 100}% ${Math.floor(cell / 8) / 3 * 100}%`;
    const [x, y, scale, angle] = glassesAnchors[cell];
    rider.querySelector(`.${companion.accessory} > g`)!.setAttribute("transform", `translate(${x} ${y}) rotate(${angle}) scale(${scale} 1)`);
  };
  wear(TUMBLE);
  document.body.append(actor);
  let landed = false;
  const land = () => { if (landed) return; landed = true; rider.remove(); flight(false); };
  ride.cleanup(() => { land(); actor.remove(); });

  const path = Array.from({ length: 160 }, (_, index) => {
    const t = index / 159 * LAND;
    if (t < OPEN) {
      const p = t / OPEN;
      return { x: mix(-rect.width * 1.1, mid.x, 1 - (1 - p) ** 1.3), y: mid.y + Math.sin(p * Math.PI * 2) * H * .06, r: 540 * (1 - (1 - p) ** 1.4) - 180, size: mix(1, big, smooth(p / .45)) };
    }
    // Lifted above his spot, then down. The angle keeps counting from 360 so he does not unwind when the leaf opens.
    const q = (t - OPEN) / (LAND - OPEN), sway = Math.sin(q * 11) * (1 - q);
    return { x: mix(mid.x, spot.x, smooth(q)) + sway * 20, y: mix(mid.y, spot.y - 64, smooth(q / .75)) + 64 * clamp((q - .6) / .4) ** 1.5, r: 360 + sway * 17, size: mix(big, 1, smooth(q / .85)) };
  });
  ride.play(actor, path.map(({ x, y, size }) => ({ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`, scale: size.toFixed(3) })), { duration: LAND });
  ride.play(swing, path.map(({ r }) => ({ rotate: `${r.toFixed(1)}deg` })), { duration: LAND });
  ride.play(chute, [{ opacity: 0, scale: .1 }, { opacity: 1, scale: 1.18, offset: .55 }, { opacity: 1, scale: 1 }], { delay: OPEN - .04, duration: .32 });
  // Not filled backwards: that would show the leaf from the first frame.
  ride.play(chute, steps.map(p => {
    const { x, y, r } = drift(p * .7, 2, .9);
    return { translate: `${(x * .8).toFixed(1)}px ${(y * .25 - p * 60).toFixed(1)}px`, rotate: `${(r * .7).toFixed(1)}deg`, opacity: 1 - smooth((p - .45) / .55) };
  }), { delay: LAND, duration: END - LAND, fill: "forwards" });
  // He spins around his middle, then swings from the leaf. The switch happens at exactly one full turn.
  ride.at(OPEN, () => { wear(HANG); swing.style.transformOrigin = "50% -40%"; });
  ride.at(LAND, land);
}

// ---------- Ride ----------
let current: { cancel: () => void } | null = null;

/** Drops a ride whose page is going away, without touching scroll or focus. */
export function cancelWind() { current?.cancel(); }

export function rideWind(toTop: () => void) {
  if (current) return;
  const root = document.documentElement, width = innerWidth, listeners = new AbortController();
  const animations: Animation[] = [], cleanups: (() => void)[] = [];
  let queue: Animation[] = [], sprouted = false;
  const create = (target: Element, keyframes: Keyframe[], { delay = 0, duration, fill = "both" }: Options) => {
    const animation = new Animation(new KeyframeEffect(target, keyframes, { delay: delay * 1000, duration: duration * 1000, fill }));
    animation.playbackRate = RATE; animations.push(animation); queue.push(animation);
    return animation;
  };
  const clock = create(root, [], { duration: END });
  const self = { cancel: () => finish(false) };
  const ride: Ride = {
    from: scrollY,
    now: () => Number(clock.currentTime ?? 0) / 1000,
    active: () => current === self,
    play: create,
    // Prepared first and started together: calling element.animate() one by one costs about twice as much.
    start: () => {
      const time = clock.currentTime ?? 0;
      queue.forEach(animation => { animation.play(); animation.currentTime = time; });
      queue = [];
    },
    at: (seconds, callback) => { create(root, [], { duration: seconds }).finished.then(() => { if (ride.active()) callback(); }, () => { /* Cancelled. */ }); },
    cleanup: callback => { cleanups.push(callback); },
  };
  // The hero leaf stays hidden until it regrows from its new stem.
  const sprout = () => {
    if (sprouted) return;
    sprouted = true;
    flushSync(() => { document.dispatchEvent(new Event("portfolio:back-to-top")); });
    root.dataset.gust = "arriving";
  };
  function finish(complete: boolean) {
    if (!ride.active()) return;
    current = null;
    listeners.abort();
    animations.forEach(animation => animation.cancel());
    cleanups.forEach(callback => callback());
    if (complete) {
      toTop(); sprout();
      const active = document.activeElement;
      if (!active || active === document.body || active.matches(".back-top-control")) document.getElementById("home")?.focus({ preventScroll: true });
    }
    delete root.dataset.gust;
  }
  current = self;
  // Both measure before they touch the page; the other way round costs a phone an extra style pass.
  paintWind(ride); flyPogo(ride);
  root.dataset.gust = "leaving";
  ride.at(JUMP, toTop);
  ride.at(SPROUT, sprout);
  // The real dotted rules take over once every dot has landed.
  clock.finished.then(() => finish(true), () => { /* Cancelled. */ });
  ride.at(.4, () => movePieces(ride, ride.from, true));
  ride.start();
  // Two frames: the leaves and Pogo are painted before the page itself is measured.
  requestAnimationFrame(() => requestAnimationFrame(() => { if (ride.active()) movePieces(ride, 0, false); }));

  // Deliberate input wins: settle at the top right away.
  const settle = () => finish(true), { signal } = listeners;
  for (const type of ["wheel", "touchmove", "keydown"]) addEventListener(type, settle, { passive: true, signal });
  // One stray click lets the gust play on; a control or a double click ends it. Timed by hand: touch does not reliably send dblclick.
  // The click that started the ride is not counted, so double-clicking the button itself still plays it.
  let last = -Infinity;
  addEventListener("click", event => {
    if (event.timeStamp - last < 500 || (event.target as Element).closest("a, button:not(.back-top-control), input, [role=button]")) settle();
    last = event.timeStamp;
  }, { capture: true, signal });
  addEventListener("popstate", self.cancel, { signal });
  // Only the width: an address bar sliding in changes the height.
  addEventListener("resize", () => { if (innerWidth !== width) settle(); }, { signal });
}
