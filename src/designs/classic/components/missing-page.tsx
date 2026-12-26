"use client";

import { useEffect, useRef, useState } from "react";
import { glassesAnchors } from "@/lib/companion-theme";
import { NoteArrow } from "./icon";
import styles from "./missing-page.module.css";

// Outlines from Instrument Serif, centred on x = 0 and standing on y = 0. Pogo has to hit the crossbar, so the shapes cannot wait for the font.
const four = "M-8.5 0Q-13.7 0-13.7-3.8T-9.2-8L5.7-10.1Q13-11.1 15.3-13.7T17.5-22.9V-68.1Q17.5-72.9 12.7-72.9H-57.5Q-64.1-72.9-64.1-78.8-64.1-80.6-63.2-82.5T-60.9-87.5L22.4-246.5Q23.8-250 27.9-250H34.9Q41.1-250 38-244.1L-45.3-97.2Q-47.7-92.4-42.5-92.4H12.7Q17.5-92.4 17.5-97.2V-165.3Q17.5-168.4 21-170.8L33.9-178.1Q36.3-179.5 38-178.7T39.8-175V-97.2Q39.8-92.4 44.6-92.4H59.9Q64.1-92.4 64.1-88.2V-77.1Q64.1-72.9 59.9-72.9H44.6Q39.8-72.9 39.8-68.1V-22.9Q39.8-15.6 42-13.2T51.6-9.4L59.5-8Q64.1-6.9 64.1-3.8 64.1 0 58.9 0Z";
const zero = "M0 128.3Q-20.1 128.3-35.4 111.3T-59 65.1Q-67.4 36-67.4-.1T-59-65.2Q-50.7-94.2-35.4-111.3T0-128.3Q20.1-128.3 35.2-111.3T58.9-65.2Q67.4-36.3 67.4-.1T58.9 65.1Q50.4 94.3 35.2 111.3T0 128.3ZM0 118.9Q21.9 118.9 32.1 89.4T42.4-.1Q42.4-60.2 32.1-89.6T0-118.9Q-21.9-118.9-32.1-89.6T-42.4-.1Q-42.4 59.9-32.1 89.4T0 118.9Z";
// hide: where the page ducks behind the digit. stand: where Pogo stops to look, clear of the 0 but under the crossbar of a 4.
const digits = [
  { name: "first 4", x: 118, hide: 29, stand: -48 },
  { name: "0", x: 320, hide: 47, stand: -98 },
  { name: "last 4", x: 522, hide: 29, stand: -48 },
];
const size = 1.4;
// The detective poses hang below the shared atlas as a fifth row, so they count on from 32.
const pose = { rest: 0, wave: 14, crouch: 27, pleased: 28, dizzy: 31, walk: 32, inspect: 36, reach: 37, charge: 38, shrug: 39 };
const anchors = [
  ...glassesAnchors,
  [37, 32, .75, 0], [37, 31, .75, 0], [37, 32, .75, 0], [37, 31, .75, 0],
  [0, 0, 0, 0], // No sunglasses while he looks through the lens.
  [24, 29, 1, 0], [42.5, 32.5, .75, 12], [28, 30, 1, 0],
];

const cell = (frame: number) => `translate(${-80 * (frame % 8)} ${-64 * Math.floor(frame / 8)})`;
const glasses = (frame: number) => {
  const [x, y, scale, angle] = anchors[frame];
  return `translate(${x} ${y}) rotate(${angle}) scale(${scale} 1)`;
};
const place = (x: number, y: number, side = 1, turn = 0) => `translate(${x} ${y}) rotate(${turn}) scale(${side * size} ${size})`;
function lean(index: number, angle: number) {
  const { x } = digits[index], degrees = angle * 180 / Math.PI;
  // A 4 pivots on the far end of its foot. The 0 rolls on its curve, so its centre drops as it leans.
  if (index !== 1) return `translate(${x} ${-angle * 26}) rotate(${degrees} 64 0)`;
  return `translate(${x + 126 * angle} ${-Math.hypot(67.4 * Math.sin(angle), 128.3 * Math.cos(angle))}) rotate(${degrees})`;
}

export function MissingPage() {
  const scene = useRef<SVGSVGElement>(null);
  const bumpRef = useRef((_index: number) => {});
  const [live, setLive] = useState(false);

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
    const floor = part("floor"), paper = part("page"), legs = part("legs"), pet = part("pogo"), sprite = part("sprite"), shades = part("glasses");
    const blocks = digits.map((_, index) => part(`digit-${index}`));
    const pogo = { x: digits[0].x + digits[0].stand, y: 0, speed: 0, side: 1, frame: pose.inspect };
    const page = { at: 0, x: digits[0].x + digits[0].hide + 17, y: 0, speed: 0, side: -1 };
    const tilts = digits.map(() => ({ angle: 0, speed: 0 }));
    let ripples: { x: number; age: number; height: number }[] = [];
    let dots: number[] = [], unit = 1;
    let raf = 0, last = 0, time = 0, greeting = 0;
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
      if (!page.y) page.speed = height * 11;
    };
    const flee = () => {
      const others = [0, 1, 2].filter(index => index !== page.at);
      page.at = others[Math.floor(Math.random() * others.length)];
      page.speed = 230;
    };
    const bump = bumpRef.current = (index: number) => {
      if (tilts[index].angle > .12) return;
      tilts[index].speed = 2.5;
      if (page.at === index) flee();
    };

    // The search reads as a script: each step runs inside tick() until it reports that it is done.
    const until = (step: (dt: number) => boolean) => new Promise<void>(resolve => { waiting = { step, resolve }; });
    const hold = (frame: number, seconds: number) => {
      pogo.frame = frame;
      return until(dt => (seconds -= dt) <= 0);
    };
    const walk = (x: number, charging = false) => {
      const pace = charging ? 270 : 125;
      const side = pogo.side = x < pogo.x ? -1 : 1;
      let gone = 0;
      return until(dt => {
        gone += pace * dt;
        pogo.x += side * pace * dt;
        pogo.frame = charging ? pose.charge : pose.walk + Math.floor(gone / 18) % 4;
        if (charging && !pogo.y) pogo.speed = 95;
        if ((x - pogo.x) * side > 0) return false;
        pogo.x = x;
        return true;
      });
    };
    const search = async () => {
      for (;;) {
        const index = page.at, { x, stand } = digits[index];
        if (pogo.x !== x + stand) await walk(x + stand);
        pogo.side = 1;
        await hold(pose.inspect, 1.1);
        if (index !== 1) {
          await hold(pose.crouch, .2);
          pogo.frame = pose.reach; pogo.speed = 235;
          await until(() => pogo.y > 7);
          bump(index);
          await until(() => !pogo.y);
          await hold(pose.crouch, .22);
        } else {
          await walk(x + stand - 74);
          await walk(x + stand + 8, true);
          bump(index);
          await hold(pose.pleased, .3);
          await until(() => tilts[1].angle < 0);
          pogo.speed = 120;
          const back = pogo.x - 34;
          pogo.frame = pose.dizzy;
          await until(dt => (pogo.x = Math.max(back, pogo.x - 150 * dt)) === back);
          await hold(pose.dizzy, 1);
        }
        await hold(pose.shrug, .9);
        await hold(pose.rest, .35);
      }
    };

    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 40) / 1000 : 0;
      last = now; time += dt;

      tilts.forEach((tilt, index) => {
        if (index === 1) tilt.speed -= (58 * tilt.angle + 2.4 * tilt.speed) * dt;
        else if (tilt.angle || tilt.speed) tilt.speed -= 8.5 * dt;
        tilt.angle += tilt.speed * dt;
        if (index !== 1 && tilt.angle <= 0) {
          if (tilt.speed < -.6) thud(digits[index].x, -tilt.speed * 7);
          tilt.angle = 0; tilt.speed = tilt.speed < -.6 ? -tilt.speed * .28 : 0;
        }
        blocks[index].setAttribute("transform", lean(index, tilt.angle));
        blocks[index].style.translate = `0 ${-.5 * rise(digits[index].x)}px`;
      });

      if (greeting > 0) greeting -= dt;
      else if (waiting?.step(dt)) { const { resolve } = waiting; waiting = null; resolve(); }
      for (const body of [pogo, page]) {
        if (!body.y && !body.speed) continue;
        body.speed -= 900 * dt; body.y += body.speed * dt;
        if (body.y <= 0) body.y = body.speed = 0;
      }

      const home = digits[page.at].x + digits[page.at].hide;
      const close = Math.abs(pogo.x - page.x) < 130;
      const goal = home + (close || Math.sin(time * 1.3) < .2 ? 0 : pogo.x < home ? 17 : -17);
      const gap = goal - page.x, running = Math.abs(home - page.x) > 20;
      page.x += Math.sign(gap) * Math.min(Math.abs(gap), (running ? 290 : 60) * dt);
      if (running) { page.side = Math.sign(gap); if (!page.y) page.speed = 95; }
      else page.side = pogo.x < page.x ? -1 : 1;

      if (ripples.length) {
        ripples = ripples.filter(ripple => (ripple.age += dt) < 2.4);
        drawFloor();
      }
      paper.setAttribute("transform", `translate(${page.x} ${-page.y - rise(page.x)}) rotate(${running ? page.side * 9 : 0}) scale(${page.side * 3.5} 3.5)`);
      legs.setAttribute("d", running && Math.sin(time * 34) > 0 ? "M-3-2h2v1h-1v1h-1zM2-2h1v1h-1z" : "M-2-2h1v1h-1zM1-2h2v1h-1v1h-1z");
      const frame = greeting > 0 ? pose.wave + Math.min(6, Math.floor((1.7 - greeting) / .24)) : pogo.frame;
      sprite.setAttribute("transform", cell(frame));
      shades.setAttribute("transform", glasses(frame));
      pet.setAttribute("transform", place(pogo.x, -pogo.y - rise(pogo.x), greeting > 0 ? 1 : pogo.side, frame === pose.dizzy ? Math.sin(time * 9) * 5 : 0));
      raf = requestAnimationFrame(tick);
    };

    const greet = () => { if (greeting <= 0 && !pogo.y && pogo.frame !== pose.dizzy) greeting = 1.7; };
    const startle = () => { if (Math.abs(digits[page.at].x + digits[page.at].hide - page.x) < 20) flee(); };
    pet.addEventListener("pointerenter", greet);
    paper.addEventListener("pointerdown", startle);
    const sizing = new ResizeObserver(measure);
    sizing.observe(svg);
    measure();
    void search();
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf); sizing.disconnect();
      pet.removeEventListener("pointerenter", greet);
      paper.removeEventListener("pointerdown", startle);
    };
  }, []);

  return <div className={styles.scene} data-live={live}>
    <svg ref={scene} viewBox="0 -290 640 290" role="group" aria-label="Pogo looks for the missing page behind a giant 404.">
      <path data-part="floor" className={styles.floor} />
      <g data-part="page" className={styles.page} transform={`translate(${digits[0].x + digits[0].hide + 17} 0) scale(-3.5 3.5)`}>
        <path fill="#c8953c" d="M-5-13H2v1h1v1h1v1h1v8H-5z" />
        <path fill="#ffe9a8" d="M-4-12H1v3h3v6h-8z" />
        <path fill="#e9bf62" d="M2-12v1h1v1h1v1H2zM-3-5h5v1h-5z" />
        <path fill="#232425" d="M-2-9h1v2h-1zM2-8h1v2H2z" />
        <path data-part="legs" fill="#c8953c" d="M-2-2h1v2h-1zM1-2h1v2H1z" />
      </g>
      {digits.map(({ name }, index) => <g key={name} data-part={`digit-${index}`} className={styles.digit} transform={lean(index, 0)}
        {...live && {
          role: "button", tabIndex: 0, "aria-label": `Bump the ${name}`,
          onClick: () => bumpRef.current(index),
          onKeyDown: (event: React.KeyboardEvent) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault(); bumpRef.current(index);
          },
        }}>
        <rect x="-66" y={index === 1 ? -128 : -250} width="132" height={index === 1 ? 256 : 250} rx="6" fill="none" pointerEvents={live ? "all" : "none"} />
        <path d={index === 1 ? zero : four} />
      </g>)}
      <g data-part="pogo" transform={place(digits[0].x + digits[0].stand, 0)}>
        <svg x="-40" y="-64" width="80" height="64" viewBox="0 0 80 64">
          <g data-part="sprite" className={styles.sprite} transform={cell(pose.inspect)}>
            <image href="/images/pogo.webp" width="640" height="256" />
            <image href="/images/pogo-detective.webp" y="256" width="640" height="64" />
          </g>
          <g data-part="glasses" className={styles.glasses} transform={glasses(pose.inspect)}>
            <path fill="#20272c" d="M0 0h12v3h7V0h12v8H19V6h-7v2H0z" />
            <path fill="#899499" d="M2 2h2v2H2zM21 2h2v2h-2z" />
          </g>
        </svg>
      </g>
    </svg>
    {live && <p className={styles.note} aria-hidden="true"><NoteArrow />go on, bump one</p>}
  </div>;
}
