"use client";

import { useEffect, useRef, useState } from "react";
import { glassesAnchors } from "@/lib/companion-theme";
import { NoteArrow } from "./icon";
import styles from "./missing-page.module.css";

// Outlines from Instrument Serif, centred on x = 0 and standing on y = 0. Pogo has to hit the crossbar, so the shapes cannot wait for the font.
const four = "M-8.5 0Q-13.7 0-13.7-3.8T-9.2-8L5.7-10.1Q13-11.1 15.3-13.7T17.5-22.9V-68.1Q17.5-72.9 12.7-72.9H-57.5Q-64.1-72.9-64.1-78.8-64.1-80.6-63.2-82.5T-60.9-87.5L22.4-246.5Q23.8-250 27.9-250H34.9Q41.1-250 38-244.1L-45.3-97.2Q-47.7-92.4-42.5-92.4H12.7Q17.5-92.4 17.5-97.2V-165.3Q17.5-168.4 21-170.8L33.9-178.1Q36.3-179.5 38-178.7T39.8-175V-97.2Q39.8-92.4 44.6-92.4H59.9Q64.1-92.4 64.1-88.2V-77.1Q64.1-72.9 59.9-72.9H44.6Q39.8-72.9 39.8-68.1V-22.9Q39.8-15.6 42-13.2T51.6-9.4L59.5-8Q64.1-6.9 64.1-3.8 64.1 0 58.9 0Z";
const zero = "M0 128.3Q-20.1 128.3-35.4 111.3T-59 65.1Q-67.4 36-67.4-.1T-59-65.2Q-50.7-94.2-35.4-111.3T0-128.3Q20.1-128.3 35.2-111.3T58.9-65.2Q67.4-36.3 67.4-.1T58.9 65.1Q50.4 94.3 35.2 111.3T0 128.3ZM0 118.9Q21.9 118.9 32.1 89.4T42.4-.1Q42.4-60.2 32.1-89.6T0-118.9Q-21.9-118.9-32.1-89.6T-42.4-.1Q-42.4 59.9-32.1 89.4T0 118.9Z";
// hide: where the page ducks behind the digit. ledge: where it perches, measured from the digit's own origin.
// stand: where Pogo stops to look, clear of the 0 but under the crossbar of a 4.
const digits = [
  { name: "first 4", x: 118, hide: 29, ledge: [32, 249], stand: -48 },
  { name: "0", x: 320, hide: 47, ledge: [0, 127], stand: -98 },
  { name: "last 4", x: 522, hide: 29, ledge: [32, 249], stand: -48 },
];
const size = 1.4;
// Frames 0 to 31 are the shared Pogo atlas. The poses drawn for this page hang below it, so they count on from 32.
const pose = {
  wave: 14, crouch: 27, cheer: 30, jump: 79, dizzy: [31, 72, 73, 74],
  inspect: 36, peer: [36, 36, 36, 76, 36], glance: 77, lookUp: 56, spotted: 57, equip: 67,
  reach: 37, windup: 58, bonk: 59, shrug: [39, 78], stomp: [68, 69],
  ready: 62, catch: 63, salute: 66, dance: [64, 65],
  uhOh: 40, gripLeft: 41, gripRight: 42, gripLow: 43, tiptoe: 44, lifted: 45, squash: 46, gasp: 47,
  leap: 52, flop: 53, flopLook: 54, getUp: 55, pant: [70, 71],
};
const gait = {
  sneak: { frames: [32, 33, 34, 35], pace: 125, stride: 18 },
  run: { frames: [48, 49, 50, 51], pace: 260, stride: 22 },
  charge: { frames: [38, 75], pace: 300, stride: 24 },
  under: { frames: [60, 61], pace: 270, stride: 22 },
};
// Where the page sits while he holds it: sideways from his middle, and up from his feet. Every other pose carries it at 68.
const grip: Record<number, [number, number]> = {
  [pose.gripLeft]: [-9, 68], [pose.gripRight]: [9, 68], [pose.gripLow]: [0, 55], [pose.tiptoe]: [0, 79], [pose.lifted]: [0, 79], [pose.squash]: [0, 43],
};
// Where the sunglasses go: x, y, width, angle. Zeros leave them off while he looks through the lens.
const bare = [0, 0, 0, 0], spun = [25, 30, 1, -12];
const anchors = [
  ...glassesAnchors,
  [37, 32, .75, 0], [37, 31, .75, 0], [37, 32, .75, 0], [37, 31, .75, 0], bare, [24, 29, 1, 0], [42.5, 32.5, .75, 12], [28, 30, 1, 0],
  [24.5, 24, 1, 0], [21, 30, 1, -11], [28.5, 24, 1, 11], [24.5, 35, 1, 0], [24.5, 25.5, 1, 0], [24.5, 25.5, 1, 0], [24.5, 40, 1, 0], [27.5, 27.5, 1, 0],
  [37.5, 29, .75, 8], [37.5, 28, .75, 8], [37.5, 29, .75, 8], [37.5, 28, .75, 8], [44, 38.5, .75, 0], [45, 47.5, .75, 0], [43.5, 41.5, .75, -12], [42, 35.5, .75, 0],
  bare, [36, 28.5, .75, 0], [33, 32.5, .75, -13], [38.5, 31, .75, 0], [33, 27.5, .75, -13], [33, 26.5, .75, -13], [24.5, 24, 1, 0], [24.5, 31, 1, 0],
  [24.5, 29, 1, 0], [24.5, 29, 1, 0], [24, 30, 1, 0], [23.5, 30.5, 1, 0], [24.5, 28, 1, 0], [24.5, 28, 1, 0], [24.5, 33.5, 1, 0], [24.5, 35.5, 1, 0],
  spun, spun, spun, [42.5, 31.5, .75, 12], bare, bare, [21, 30, 1, 0], [24, 28, 1, 0],
];
const eyes = { open: "M-2-9h1v2h-1zM2-8h1v2H2z", wide: "M-2-10h1v3h-1zM2-9h1v3H2z", shut: "M-3-8h2v1h-2zM2-7h2v1H2z", angry: "M-3-10h1v1h1v2h-1v-2h-1zM3-9h1v1H3v2H2v-2h1z" };
const stride = ["M-3-2h2v1h-1v1h-1zM2-2h1v1H2z", "M-2-2h1v1h-1zM1-2h2v1H2v1H1z"];
const notes = ["go on, catch it", "so close!", "one more!", "nice catch!", "hold on tight!", "it got away!"];
const confetti = ["#8da7ff", "#a6c9a9", "#e9bf62"];

const cell = (frame: number) => `translate(${-80 * (frame % 8)} ${-64 * Math.floor(frame / 8)})`;
const glasses = (frame: number) => {
  const [x, y, scale, angle] = anchors[frame];
  return `translate(${x} ${y}) rotate(${angle}) scale(${scale} 1)`;
};
const place = (x: number, y: number, side = 1, turn = 0) => `translate(${x} ${y}) rotate(${turn}) scale(${side * size} ${size})`;
const drop = (angle: number) => Math.hypot(67.4 * Math.sin(angle), 128.3 * Math.cos(angle));
function lean(index: number, angle: number) {
  const { x } = digits[index], degrees = angle * 180 / Math.PI;
  // A 4 pivots on the far end of its foot. The 0 rolls on its curve, so its centre drops as it leans.
  if (index !== 1) return `translate(${x} ${-angle * 26}) rotate(${degrees} 64 0)`;
  return `translate(${x + 126 * angle} ${-drop(angle)}) rotate(${degrees})`;
}
// The same movement for the page on top of a digit. Heights count upwards from the floor.
function perch(index: number, angle: number) {
  const { x, ledge: [across, up] } = digits[index], sin = Math.sin(angle), cos = Math.cos(angle);
  if (index !== 1) return { x: x + 64 + (across - 64) * cos + up * sin, y: up * cos - (across - 64) * sin + angle * 26 };
  return { x: x + 126 * angle + across * cos + up * sin, y: drop(angle) + up * cos - across * sin };
}

export function MissingPage() {
  const scene = useRef<SVGSVGElement>(null);
  const game = useRef({ bump: (_index: number) => {}, grab: () => {}, nudge: (_index: number) => {}, land: (_index: number) => {} });
  const [live, setLive] = useState(false);
  // Counts the failed grabs, then 3: caught, 4: fighting back, 5: gone again. The stylesheet crosses out "not" in the heading at 3 and 4.
  const [stage, setStage] = useState(0);
  // The story loops, so screen readers hear about it only while one of the digits has focus.
  const [playing, setPlaying] = useState(false);

  // The client router changes the address but keeps showing this page, so the command menu has to load its destination in full.
  useEffect(() => {
    const leave = (event: Event) => { event.stopImmediatePropagation(); location.assign((event as CustomEvent<string>).detail); };
    document.addEventListener("portfolio:navigate", leave, true);
    return () => document.removeEventListener("portfolio:navigate", leave, true);
  }, []);

  useEffect(() => {
    // Reduced motion keeps the drawing as rendered: Pogo looks behind the first 4 while the page sits on its other side.
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setLive(true);
    const svg = scene.current!;
    const part = (name: string) => svg.querySelector<SVGGraphicsElement>(`[data-part="${name}"]`)!;
    const floor = part("floor"), paper = part("page"), face = part("eyes"), legs = part("legs"), grabber = part("grab");
    const pet = part("pogo"), sprite = part("sprite"), shades = part("glasses");
    const blocks = digits.map((_, index) => part(`digit-${index}`));
    const papers = confetti.map((_, index) => part(`confetti-${index}`));

    type Point = { x: number; y: number };
    // Both run in from behind the left rail and cross the whole scene to the last 4, the page well ahead.
    const pogo = { x: -200, y: 0, speed: 0, side: 1, frame: gait.run.frames[0] };
    const page = { at: 2, high: false, held: false, lift: 68, x: -40, y: 0, speed: 0, side: 1, squash: 0, turn: 0 };
    let flight: { from: Point; to: () => Point; age: number; time: number; height: number; spin: number; landed?: () => void } | null = null;
    const tilts = digits.map(() => ({ angle: 0, speed: 0 }));
    let ripples: { x: number; age: number; height: number }[] = [];
    let scraps: { x: number; y: number; across: number; up: number; life: number; color: number }[] = [];
    let dots: number[] = [], unit = 1;
    // The visitor's cursor. The page ducks and shivers when it comes close.
    let hand: Point = { x: -999, y: 0 };
    let raf = 0, last = 0, time = 0, greeting = 0, tries = 0, lastTry = 0, rage = 0, helped = false;
    let waiting: { step: (dt: number) => boolean; resolve: () => void } | null = null;

    const rise = (x: number) => ripples.reduce((sum, { x: from, age, height }) =>
      sum + height * Math.exp(-(((Math.abs(x - from) - age * 430) / 36) ** 2) - age * 2), 0);
    const drawFloor = () => floor.setAttribute("d", dots.map(x => `M${x} ${.5 / unit - rise(x)}h0`).join(""));
    const measure = () => {
      const { a: scale, e: left } = svg.getScreenCTM()!;
      const wide = innerWidth >= 640, start = wide ? 0 : innerWidth * .05, end = wide ? innerWidth : innerWidth * .95;
      unit = scale;
      // The same 7 px pattern as .cross-line, which the stylesheet hides once these dots take over.
      dots = Array.from({ length: Math.ceil((end - start) / 7) }, (_, index) => (start + index * 7 + 3.5 - left) / unit);
      drawFloor();
    };
    const thud = (x: number, height: number) => {
      ripples.push({ x, age: 0, height });
      if (!page.y && !flight) page.speed = height * 11;
    };

    const den = () => page.high ? perch(page.at, tilts[page.at].angle) : { x: digits[page.at].x + digits[page.at].hide, y: 0 };
    const settled = () => !flight && !page.held && Math.abs(den().x - page.x) < 24;
    const leap = (to: () => Point, seconds: number, height: number, spin: number, landed?: () => void) => {
      flight = { from: { x: page.x, y: page.y }, to, age: 0, time: seconds, height, spin, landed };
    };
    const flee = (extra = 0, to?: number) => {
      const others = [0, 1, 2].filter(index => index !== page.at), wasHigh = page.high;
      page.at = to ?? others[Math.floor(Math.random() * others.length)];
      page.high = Math.random() < .5;
      if (!page.high && !wasHigh && !flight && !page.held) { page.speed = 230; return; }
      const gap = den().x - page.x;
      page.held = false;
      leap(den, .62 + Math.abs(gap) / 900, 80 + extra + Math.abs(gap) * .15, Math.sign(gap));
    };
    // A shove from below or from the side. Whatever hides there has to go.
    const shove = (index: number) => {
      if (tilts[index].angle > .12) return false;
      tilts[index].speed = 2.5;
      return true;
    };
    // Every bump that finds the page counts, the visitor's or Pogo's own. The third one gets it.
    const startle = () => {
      helped = false;
      if (++tries === 3) return true;
      flee(); setStage(tries);
      return false;
    };

    // The story reads as a script: each step runs inside tick() until it reports that it is done.
    const until = (step: (dt: number) => boolean) => new Promise<void>(resolve => { waiting = { step, resolve }; });
    // Several frames take turns, a beat each. during() runs every tick, and is told when the frame has just changed.
    const hold = (frames: number | number[], seconds: number, beat = .2, during?: (gone: number, turned: boolean) => void) => {
      const turns = [frames].flat();
      let gone = 0, turn = 0;
      pogo.frame = turns[0];
      return until(dt => {
        gone += dt;
        const now = Math.floor(gone / beat);
        pogo.frame = turns[now % turns.length];
        during?.(gone, now !== turn);
        turn = now;
        return gone >= seconds;
      });
    };
    const go = (x: number, { frames, pace, stride }: typeof gait.run) => {
      const side = pogo.side = x < pogo.x ? -1 : 1;
      let gone = 0;
      return until(dt => {
        gone += pace * dt;
        pogo.x += side * pace * dt;
        pogo.frame = frames[Math.floor(gone / stride) % frames.length];
        if ((x - pogo.x) * side > 0) return false;
        pogo.x = x;
        return true;
      });
    };
    const jump = (frame: number, speed: number, drift = 0) => {
      pogo.frame = frame; pogo.speed = speed; pogo.y = .01;
      return until(dt => { pogo.x += drift * dt; return !pogo.y; });
    };
    const stamp = (height: number) => ripples.push({ x: pogo.x, age: 0, height });

    const enter = async () => {
      await go(digits[2].x + digits[2].stand, gait.run);
      await hold(pose.equip, .5);
    };
    const search = async () => {
      for (;;) {
        const index = page.at, { x, stand } = digits[index];
        if (pogo.x !== x + stand) await go(x + stand, gait.sneak);
        pogo.side = 1;
        await hold(pose.peer, 1);
        if (page.at === index && page.high) { await hold(pose.glance, .35); await hold(pose.lookUp, .9); }
        else if (page.at === index) await hold(pose.spotted, .5);
        // The visitor may have chased it off in the meantime.
        if (page.at !== index) { await hold(pose.shrug, .9, .45); continue; }

        const flush = () => shove(index) && page.at === index && settled() && startle();
        if (index !== 1) {
          await hold(pose.crouch, .2);
          pogo.frame = pose.reach; pogo.speed = 235;
          await until(() => pogo.y > 7);
          if (flush()) return;
          await until(() => !pogo.y);
          await hold(pose.crouch, .22);
        } else {
          await go(x + stand - 74, gait.sneak);
          pogo.side = 1;
          await hold(pose.windup, .55);
          await go(x + stand + 9, gait.charge);
          if (flush()) return;
          await hold(pose.bonk, .3);
          const from = pogo.x;
          pogo.speed = 120;
          await hold(pose.dizzy, 1.3, .12, gone => { pogo.x = Math.max(from - 34, from - 150 * gone); });
        }
        if (tries === 2) await hold(pose.stomp, 1.1, .16, (_, turned) => { if (turned) stamp(4); });
        else await hold(pose.shrug, .9, .45);
        await hold(pose.equip, .45);
      }
    };
    // The third bump throws the page high enough for Pogo to run under it.
    const celebrate = async () => {
      const spot = pogo.x < 320 ? 219 : 421, away = Math.abs(spot - pogo.x);
      leap(() => ({ x: pogo.x, y: pogo.y + 68 }), Math.max(1.35, away / gait.under.pace + .45), 250, spot > page.x ? 2 : -2, () => { page.held = true; });
      if (away) await go(spot, gait.under);
      pogo.side = 1; pogo.frame = pose.ready;
      await until(() => page.held);
      setStage(3);
      stamp(20);
      scraps = Array.from({ length: 42 }, (_, index) => ({
        x: spot, y: 110, across: (Math.random() - .5) * 460, up: 240 + Math.random() * 330, life: 2.6 + Math.random() * 2.4, color: index % confetti.length,
      }));
      await hold(pose.catch, .25);
      for (const index of digits.keys()) {
        shove(index);
        await jump(pose.jump, 250);
        stamp(9);
        await hold(pose.catch, .1);
      }
      if (helped) await hold(pose.salute, 1.1);
      await hold(pose.dance, 2.6, .26);
    };
    // The page wakes up on his head, fights back harder each time, stomps him flat and gets away. He goes after it, and misses.
    const escape = async () => {
      const spot = pogo.x, side = spot < 320 ? 1 : -1;
      tries = 4;
      await hold(pose.uhOh, .8);
      setStage(4);
      rage = .5;
      await hold([pose.gripLeft, pose.gripRight], 1.05, .15, gone => { pogo.x = spot - Math.sin(gone / .15 * Math.PI) * 12; });
      rage = 0;
      await hold(pose.uhOh, .4);
      rage = .7;
      await hold([pose.tiptoe, pose.gripLow], 1.32, .22, (_, turned) => { if (turned && pogo.frame === pose.gripLow) stamp(5); });
      rage = 0;
      await hold(pose.uhOh, .3);
      rage = 1;
      await hold(pose.lifted, 1.2, .2, gone => {
        pogo.y = 46 * Math.sin(Math.min(1, gone / .35) * Math.PI / 2); pogo.speed = 0;
        pogo.x = spot + Math.sin(gone * 9) * 18;
        pogo.side = Math.sin(gone * 28) < 0 ? -1 : 1;
      });
      await until(() => !pogo.y);
      rage = tries = 0; page.squash = 1; pogo.side = side;
      stamp(18);
      await hold(pose.squash, .4);
      setStage(5);
      flee(60, side > 0 ? 2 : 0);
      await hold(pose.gasp, .6);

      const dive = 95, slide = 22, end = den().x - side * 62;
      await go(end - side * (dive + slide), gait.run);
      await jump(pose.leap, 190, side * dive / .42);
      stamp(14);
      const landed = pogo.x;
      await hold(pose.flop, .8, 1, gone => { pogo.x = landed + side * slide * (1 - Math.exp(-8 * gone)); });
      await hold(pose.flopLook, .8);
      await hold(pose.getUp, .45);
      await hold(pose.pant, 1.2, .3);
      await hold(pose.equip, .45);
    };
    const acts = [enter, search, celebrate, escape];
    const play = async (act: number) => {
      waiting = null;
      for (;; act = act % 3 + 1) await acts[act]();
    };
    // Once the winning throw is in the air, nothing may knock the page off course.
    const won = () => tries >= 3;
    const attempt = () => {
      if (time - lastTry < .4) return;
      lastTry = time;
      if (page.held && tries === 3) void play(3);
      else if (!won() && startle()) { helped = true; void play(2); }
    };
    const bump = (index: number) => {
      const found = page.held || page.at === index && settled();
      if (shove(index) && found) attempt();
    };
    game.current = {
      bump,
      grab: () => { if (settled()) shove(page.at); attempt(); },
      nudge: index => { if (Math.abs(tilts[index].angle) < .01 && Math.abs(tilts[index].speed) < .3) tilts[index].speed = .55; },
      land: index => { thud(digits[index].x, 17); tilts[index].speed = index === 1 ? .8 : 1; },
    };

    const tick = (now: number) => {
      // The winning throw plays in slow motion.
      const pace = flight && won() ? .7 : 1;
      const dt = last ? Math.min(now - last, 40) / 1000 * pace : 0;
      last = now; time += dt;

      tilts.forEach((tilt, index) => {
        const before = tilt.angle;
        if (index === 1) tilt.speed -= (58 * tilt.angle + 2.4 * tilt.speed) * dt;
        else if (tilt.angle || tilt.speed) tilt.speed -= 8.5 * dt;
        tilt.angle += tilt.speed * dt;
        if (index !== 1 && tilt.angle <= 0) {
          if (tilt.speed < -.6) thud(digits[index].x, -tilt.speed * 7);
          tilt.angle = 0; tilt.speed = tilt.speed < -.6 ? -tilt.speed * .28 : 0;
        }
        // At full tilt a digit knocks into the one on its right.
        if (index < 2 && before < .24 && tilt.angle >= .24 && tilts[index + 1].angle < .05) tilts[index + 1].speed += 1.1;
        blocks[index].setAttribute("transform", lean(index, tilt.angle));
        blocks[index].style.translate = `0 ${-.5 * rise(digits[index].x)}px`;
      });

      if (greeting > 0) greeting -= dt;
      else if (waiting?.step(dt)) { const { resolve } = waiting; waiting = null; resolve(); }
      if (pogo.y || pogo.speed) {
        pogo.speed -= 900 * dt; pogo.y += pogo.speed * dt;
        if (pogo.y <= 0) pogo.y = pogo.speed = 0;
      }

      let running = false;
      const near = Math.abs(pogo.x - page.x) < 130 || Math.hypot(hand.x - page.x, hand.y - page.y - 23) < 110;
      if (flight) {
        const { from, to, height, spin } = flight, end = to();
        const part = Math.min(1, (flight.age += dt) / flight.time);
        page.x = from.x + (end.x - from.x) * part;
        page.y = from.y + (end.y - from.y) * part + 4 * height * part * (1 - part);
        page.turn = 360 * spin * part;
        page.side = Math.sign(end.x - from.x) || 1;
        if (part === 1) {
          const { landed } = flight;
          flight = null; page.turn = 0; page.squash = 1; page.speed = 0;
          if (landed) landed();
          else if (!page.high) ripples.push({ x: page.x, age: 0, height: 5 });
        }
      } else if (page.held) {
        const [across, up] = grip[pogo.frame] ?? [0, 68];
        page.lift += (up - page.lift) * Math.min(1, dt * 22);
        page.x = pogo.x + across; page.y = pogo.y + page.lift; page.side = 1;
        page.turn = rage ? Math.sin(time * 34) * 26 * rage : Math.sin(time * 5) * 5;
        page.x += Math.sin(time * 27) * 6 * rage; page.y += Math.abs(Math.sin(time * 21)) * 6 * rage;
      } else if (page.high) {
        const { x, y } = den();
        page.x = x; page.y = y; page.turn = tilts[page.at].angle * 57 + Math.sin(time * 2.4) * 4;
        page.side = pogo.x < x ? -1 : 1;
      } else {
        const home = den().x;
        const goal = home + (near || Math.sin(time * 1.3) < .2 ? 0 : pogo.x < home ? 17 : -17);
        const gap = goal - page.x;
        running = Math.abs(home - page.x) > 24;
        page.x += Math.sign(gap) * Math.min(Math.abs(gap), (running ? 290 : 60) * dt);
        if (running) { page.side = Math.sign(gap); if (!page.y) page.speed = 95; }
        else page.side = pogo.x < page.x ? -1 : 1;
        page.turn = running ? page.side * 9 : 0;
        page.speed -= 900 * dt; page.y += page.speed * dt;
        if (page.y <= 0) page.y = page.speed = 0;
      }
      page.squash *= Math.exp(-9 * dt);

      if (ripples.length) {
        ripples = ripples.filter(ripple => (ripple.age += dt) < 2.4);
        drawFloor();
      }
      if (scraps.length) {
        for (const scrap of scraps) {
          scrap.life -= dt; scrap.up -= 620 * dt;
          scrap.across *= Math.exp(-.9 * dt);
          if (scrap.y > 0) scrap.x += scrap.across * dt;
          scrap.y = Math.max(0, scrap.y + Math.max(-190, scrap.up) * dt);
        }
        scraps = scraps.filter(({ life }) => life > 0);
        papers.forEach((path, color) => path.setAttribute("d", scraps.filter(scrap => scrap.color === color).map(({ x, y, life }) => {
          const side = Math.min(5, life * 12), width = side * (y ? Math.abs(Math.cos(life * 7 + x)) : 1);
          return `M${x} ${-y - rise(x)}h${width}v${-side}h${-width}z`;
        }).join("")));
      }

      const scared = !page.held && (running || !!flight || near);
      const shiver = scared && !running && !flight ? Math.sin(time * 60) * .7 : 0;
      const ground = page.high || flight || page.held ? 0 : rise(page.x);
      // Spin around the middle of the sheet rather than its feet.
      paper.setAttribute("transform", `translate(${page.x + shiver} ${-page.y - ground}) rotate(${page.turn} 0 ${flight ? -23 : 0}) scale(${page.side * 3.5 * (1 + .25 * page.squash)} ${3.5 * (1 - .3 * page.squash)})`);
      face.setAttribute("d", rage ? eyes.angry : page.held && tries === 3 || time % 3.4 < .13 ? eyes.shut : scared ? eyes.wide : eyes.open);
      legs.setAttribute("d", stride[(running || flight || rage) && Math.sin(time * 34) > 0 ? 0 : 1]);
      grabber.setAttribute("transform", `translate(${page.x} ${-page.y})`);

      const frame = greeting > 0 ? pose.wave + Math.min(6, Math.floor((1.7 - greeting) / .24)) : pogo.frame;
      sprite.setAttribute("transform", cell(frame));
      shades.setAttribute("transform", glasses(frame));
      pet.setAttribute("transform", place(pogo.x, -pogo.y - rise(pogo.x), greeting > 0 ? 1 : pogo.side, pose.dizzy.includes(frame) ? Math.sin(time * 9) * 5 : pogo.y ? Math.sin(time * 11) * 9 * rage : 0));
      raf = requestAnimationFrame(tick);
    };

    // He only has time to wave back while he is searching.
    const greet = () => { if (greeting <= 0 && pogo.frame >= gait.sneak.frames[0] && pogo.frame <= pose.inspect) greeting = 1.7; };
    const reach = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const { a: scale, e: left, f: top } = svg.getScreenCTM()!;
      hand = { x: (event.clientX - left) / scale, y: (top - event.clientY) / scale };
    };
    document.addEventListener("pointermove", reach);
    pet.addEventListener("pointerenter", greet);
    const sizing = new ResizeObserver(measure);
    sizing.observe(svg);
    measure();
    void play(0);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); sizing.disconnect();
      document.removeEventListener("pointermove", reach);
      pet.removeEventListener("pointerenter", greet);
    };
  }, []);

  const block = (index: number) => live && {
    role: "button", tabIndex: 0, "aria-label": `Bump the ${digits[index].name}`,
    onClick: () => game.current.bump(index),
    onPointerEnter: (event: React.PointerEvent) => { if (event.pointerType === "mouse") game.current.nudge(index); },
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault(); game.current.bump(index);
    },
  };
  return <div className={styles.scene} data-live={live} data-stage={stage}>
    <svg ref={scene} viewBox="0 -290 640 290" role="group" onFocus={() => setPlaying(true)} onBlur={() => setPlaying(false)} aria-label="Pogo looks for the missing page behind a giant 404.">
      <clipPath id="between-rails"><rect x="-24" y="-1200" width="688" height="1260" /></clipPath>
      <path data-part="floor" className={styles.floor} />
      <g clipPath="url(#between-rails)" className={styles.actor}>
        <g data-part="page" transform={`translate(${digits[0].x + digits[0].hide + 17} 0) scale(-3.5 3.5)`}>
          <path fill="#c8953c" d="M-5-13H2v1h1v1h1v1h1v8H-5z" />
          <path fill="#ffe9a8" d="M-4-12H1v3h3v6h-8z" />
          <path fill="#e9bf62" d="M2-12v1h1v1h1v1H2zM-3-5h5v1h-5z" />
          <path data-part="eyes" fill="#232425" d={eyes.open} />
          <path data-part="legs" fill="#c8953c" d="M-2-2h1v2h-1zM1-2h1v2H1z" />
        </g>
      </g>
      {digits.map(({ name }, index) => <g key={name} className={styles.drop} style={{ "--i": index } as React.CSSProperties}
        onAnimationEnd={() => game.current.land(index)}>
        <g data-part={`digit-${index}`} className={styles.digit} transform={lean(index, 0)} {...block(index)}>
          <rect x="-66" y={index === 1 ? -128 : -250} width="132" height={index === 1 ? 256 : 250} rx="6" fill="none" pointerEvents={live ? "all" : "none"} />
          <path d={index === 1 ? zero : four} />
        </g>
      </g>)}
      <g clipPath="url(#between-rails)" className={styles.actor}>
        <g data-part="pogo" transform={place(digits[0].x + digits[0].stand, 0)}>
          {/* One pixel short at the top, or the feet of the pose above show through as a thin line. */}
          <svg x="-40" y="-63" width="80" height="63" viewBox="0 1 80 63">
            <g data-part="sprite" className={styles.sprite} transform={cell(pose.inspect)}>
              <image href="/images/pogo.webp" width="640" height="256" />
              <image href="/images/pogo-detective.webp" y="256" width="640" height="384" />
            </g>
            <g data-part="glasses" className={styles.glasses} transform={glasses(pose.inspect)}>
              <path fill="#20272c" d="M0 0h12v3h7V0h12v8H19V6h-7v2H0z" />
              <path fill="#899499" d="M2 2h2v2H2zM21 2h2v2h-2z" />
            </g>
          </svg>
        </g>
      </g>
      {/* On top of everything, and big enough for a thumb. */}
      <g data-part="grab" className={styles.grab} onPointerDown={() => game.current.grab()}>
        <rect x="-42" y="-65" width="84" height="84" fill="none" pointerEvents={live ? "all" : "none"} />
      </g>
      {confetti.map((color, index) => <path key={color} data-part={`confetti-${index}`} fill={color} pointerEvents="none" />)}
    </svg>
    {live && <p className={styles.note} aria-live={playing ? "polite" : "off"}><NoteArrow /><span key={stage}>{notes[stage]}</span></p>}
  </div>;
}
