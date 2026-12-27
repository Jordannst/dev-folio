"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { preload } from "react-dom";
import { clampCompanion, clampDrag, needsJetpack } from "@/lib/companion-bounds";
import { createLandingSequence, launchJetpack, pickLandingX, sampleJetpack, type JetpackFlight } from "@/lib/companion-jetpack";
import { companionPoses as poses, readCompanionState, type CompanionPose as Pose, type CompanionState } from "@/lib/companion-state";
import { glassesAnchors, themeReactionPhase } from "@/lib/companion-theme";
import styles from "./companion.module.css";
import { PogoReport } from "./pogo-report";

const storageKey = "portfolio:pogo:v1";

// Sample recent nozzle positions on a fixed clock so the trail follows the curve at any frame rate.
const embers = ["#fff1a6", "#ffca42", "#ff9a27", "#fa7535db", "#ed975e99", "#ba927766"];
function exhaust(trip: JetpackFlight, now: NonNullable<ReturnType<typeof sampleJetpack>>, scale: number) {
  const pixels: string[] = [];
  const interval = 24;
  const latest = Math.floor(trip.elapsed / interval) * interval;
  for (let i = 0; i < embers.length; i++) {
    const time = latest - i * interval;
    const past = sampleJetpack(trip, time);
    if (!past?.flame) continue;
    const age = (trip.elapsed - time) / (interval * embers.length);
    const angle = past.tilt * Math.PI / 180;
    const side = past.cell >= 4;
    const length = 4 + past.flame * 2 + age * 26;
    const size = Math.max(1, Math.round((3 - age * 2.5) * scale));
    // Offsets from the 80 × 64 sprite's pivot to the single side nozzle or the front pair.
    for (const nozzle of side ? [-23] : [-23, 23]) {
      const spread = Math.sin(time + nozzle) * (1 + 5 * age);
      const nx = (nozzle + spread - (side ? length * .23 : 0)) * (past.mirror ? -1 : 1);
      const ny = 15 + length;
      const dx = (past.x - now.x) * .35 + (nx * Math.cos(angle) - ny * Math.sin(angle)) * scale;
      const dy = (now.lift - past.lift) * .35 + (nx * Math.sin(angle) + ny * Math.cos(angle)) * scale;
      pixels.push(`${Math.round(dx)}px ${Math.round(dy)}px 0 ${size}px ${embers[i]}`);
    }
  }
  return pixels.join(",") || "none";
}

export function Companion() {
  const stageRef = useRef<HTMLDivElement>(null);
  const petRef = useRef<HTMLButtonElement>(null);
  const spriteRef = useRef<HTMLSpanElement>(null);
  const accessoryRef = useRef<SVGGElement>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const closeReport = useCallback(() => setReportOpen(false), []);

  useEffect(() => {
    const stage = stageRef.current!, pet = petRef.current!, sprite = spriteRef.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let pose: Pose = "idle", frame = 0, elapsed = 0, age = 0, cooldown = 0;
    let x = 0, direction = -1, width = 0, petWidth = 80, petHeight = 64;
    let homeX = 0, jetpack: JetpackFlight | null = null;
    const landings = createLandingSequence();
    let lift = 0, velocity = 0, dropping = false, keyboardDrag = false, suppressClick = false;
    let drag: { id: number; startX: number; startY: number; x: number; lift: number; moved: boolean } | null = null;
    let hovered = false, focused = false, visible = false, dialog = false, flying = false;
    let raf = 0, last = 0, idleDelay = 900;
    let departureSaved = false;
    let lastTap = 0, secretAge: number | null = null;
    let light = document.documentElement.dataset.theme !== "dark";
    let reaction: { light: boolean; elapsed: number } | null = null;
    const needsReturn = () => jetpack !== null || needsJetpack(x, lift, width, petWidth, petHeight);
    const railX = () => Math.max(0, Math.min(x, width - petWidth));
    const save = () => {
      if (departureSaved) return;
      const state: CompanionState = {
        version: 1, pose, frame, xRatio: width ? x / width : 0,
        liftRatio: stage.clientHeight ? lift / stage.clientHeight : 0,
        direction, elapsed, age, cooldown, idleDelay, velocity,
      };
      // Viewport coordinates are transient. A reload or route change should restore a valid rail position.
      if (pose === "drag" && (needsReturn() || x !== railX() || lift < 0)) {
        const landingX = needsReturn() ? homeX : railX();
        state.xRatio = width ? landingX / width : 0;
        state.pose = "idle";
        state.frame = state.elapsed = state.age = state.velocity = state.liftRatio = 0;
      }
      try { sessionStorage.setItem(storageKey, JSON.stringify(state)); } catch { /* Storage can be disabled. */ }
    };
    const saveDeparture = () => { save(); departureSaved = true; };
    const target = () => width - petWidth * .8125;
    const middle = () => (width - petWidth) / 2;
    const seated = () => pose === "sitDown" || pose === "sit" || pose === "standUp";
    const position = () => { pet.style.transform = `translate(${x}px, ${-lift}px)`; };
    const moveGrab = () => {
      ({ x, lift } = clampDrag(x, lift, stage.getBoundingClientRect(), innerWidth, innerHeight, petWidth, petHeight));
      position();
    };
    const paint = () => {
      if (jetpack) { pet.dataset.sunglasses = String(light); return; }
      const phase = reaction ? themeReactionPhase(reaction.light, reaction.elapsed) : null;
      const reacting = !!phase && phase !== "waiting";
      const index = reacting ? 0 : poses[pose].offset + frame;
      sprite.style.backgroundPosition = `${(index % 8) / 7 * 100}% ${Math.floor(index / 8) / 3 * 100}%`;
      const mirrored = !reacting && pose === "walk" && direction < 0;
      sprite.style.transform = mirrored ? "scaleX(-1)" : "";
      stage.dataset.touching = String(pose === "curious" && frame === 2);
      pet.dataset.pose = pose;
      pet.dataset.frame = String(frame);
      const progress = Math.min(1, age / 500);
      const settle = pose === "sitDown" ? progress : pose === "standUp" ? 1 - progress : pose === "sit" ? 1 : 0;
      pet.style.setProperty("--sit", String(settle * settle * (3 - 2 * settle)));
      pet.style.setProperty("--swing", `${pose === "sit" ? Math.sin(age / 260) * 22 : 0}deg`);
      if (phase) pet.dataset.themeReaction = phase;
      else delete pet.dataset.themeReaction;
      pet.dataset.sunglasses = String(reaction ? (phase === "waiting" ? !reaction.light : phase !== "squint" && phase !== "shade") : light);
      const [ax, ay, scale, angle] = glassesAnchors[index];
      const sittingOffset = seated() ? settle * settle * (3 - 2 * settle) * 6 : 0;
      accessoryRef.current!.setAttribute("transform", `${mirrored ? "translate(80 0) scale(-1 1) " : ""}translate(${ax} ${ay + sittingOffset}) rotate(${angle}) scale(${scale} 1)`);
    };
    const cancelReaction = () => { reaction = null; paint(); };
    const change = (next: Pose) => {
      pose = next; frame = 0; elapsed = 0; age = 0;
      if (next === "idle") idleDelay = 1000 + Math.random() * 1000;
      paint();
    };
    const resize = () => {
      if (width === stage.clientWidth && petWidth === pet.offsetWidth) return;
      if (drag || keyboardDrag || dropping) finish(true);
      const ratio = width ? x / width : 0;
      width = stage.clientWidth; petWidth = pet.offsetWidth; petHeight = pet.offsetHeight;
      x = seated() ? middle() : pose === "curious" ? target() : Math.max(0, Math.min(target(), width * ratio));
      position();
    };
    const clearJetpack = () => {
      jetpack = null;
      delete pet.dataset.jetpack;
      pet.style.removeProperty("--flight");
      pet.style.removeProperty("--exhaust");
    };
    const flyHome = (trip: JetpackFlight, dt: number) => {
      trip.elapsed += dt;
      const step = sampleJetpack(trip);
      if (!step) {
        x = trip.homeX; lift = 0; dropping = false;
        landings.landed();
        clearJetpack(); change("land");
      } else {
        x = step.x; lift = step.lift;
        pet.dataset.jetpack = step.phase;
        pet.style.setProperty("--flight", `rotate(${step.tilt}deg) scaleX(${step.mirror ? -1 : 1})`);
        pet.style.setProperty("--exhaust", exhaust(trip, step, petHeight / 64));
        sprite.style.backgroundPosition = `${step.cell / 6 * 100}% 0`;
        // The glasses turn with the whole visual, including the mirrored left-facing sprite.
        const anchor = step.cell === 0 ? "translate(24.5 27)" : step.cell < 4 ? "translate(24.5 25)" : "translate(38 26) scale(.76 1)";
        accessoryRef.current!.setAttribute("transform", anchor);
      }
      position();
    };
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 80) : 0; last = now;
      if (jetpack) {
        flyHome(jetpack, dt);
        raf = requestAnimationFrame(tick);
        return;
      }
      if (secretAge !== null) {
        secretAge += dt;
        if (secretAge < 1800) {
          const phase = secretAge < 650 ? "reveal" : secretAge < 1100 ? "reach" : "press";
          if (phase === "press" && pet.dataset.secret !== "press") setReportOpen(true);
          pet.dataset.secret = phase;
          raf = requestAnimationFrame(tick);
          return;
        }
        secretAge = null; delete pet.dataset.secret;
        change("idle");
      }
      if (reaction) {
        reaction.elapsed += dt;
        const phase = themeReactionPhase(reaction.light, reaction.elapsed);
        if (!phase) reaction = null;
        else if (phase !== "waiting") {
          paint();
          raf = requestAnimationFrame(tick);
          return;
        }
      }
      elapsed += dt; age += dt; cooldown = Math.max(0, cooldown - dt);
      if (dropping) {
        velocity += dt * .002;
        lift = Math.max(0, lift - velocity * dt);
        if (!lift) { dropping = false; change("land"); }
        position();
      }
      if (elapsed >= poses[pose].durations[frame]) {
        elapsed = 0; frame++;
        if (frame === poses[pose].durations.length) {
          if (pose === "curious") { direction = -1; cooldown = 30000; change("idle"); }
          else if (pose === "wave") { change("idle"); idleDelay = 500; }
          else if (pose === "land") { change("idle"); idleDelay = 450; }
          else if (pose === "dizzy") change("wave");
          else if (pose === "sitDown") change("sit");
          else if (pose === "sit") change("standUp");
          else if (pose === "standUp") { cooldown = 30000; change("walk"); }
          else frame = 0;
        }
        paint();
      }
      if (pose === "idle" && age > idleDelay && !hovered && !focused && !drag && !keyboardDrag) change("walk");
      if (pose === "walk") {
        const previousX = x;
        x += direction * dt * .022;
        if (!cooldown && (previousX - middle()) * (x - middle()) <= 0 && !hovered && !focused && !drag) {
          x = middle(); change("sitDown");
        } else if (x >= target()) {
          x = target();
          if (!cooldown) change("curious");
          else { direction = -1; change("idle"); }
        } else if (x <= 0) { x = 0; direction = 1; change("idle"); }
        else if (age > 5500) change("idle");
        position();
      }
      if (seated()) paint();
      raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(raf); raf = 0; last = 0;
      const active = visible && !document.hidden && !reduced.matches && !dialog && !flying;
      stage.dataset.paused = String(!active);
      if (!active) { cancelReaction(); secretAge = null; delete pet.dataset.secret; finish(true); }
      if (reduced.matches) change("idle");
      if (active) raf = requestAnimationFrame(tick);
    };
    const revealReport = () => {
      if (secretAge !== null) return;
      finish(true); cancelReaction(); change("idle");
      if (reduced.matches) setReportOpen(true);
      else {
        pet.dataset.secretSide = x + petWidth * 1.2 > width ? "left" : "right";
        secretAge = 0; pet.dataset.secret = "reveal";
      }
    };
    const hello = (event?: Event) => {
      if (event?.type === "click" && suppressClick) { suppressClick = false; lastTap = 0; return; }
      if (event?.type === "click" && !drag?.moved && !keyboardDrag && !dropping) {
        const now = performance.now();
        if ((event as MouseEvent).detail === 2 || (lastTap && now - lastTap < 400)) {
          lastTap = 0;
          revealReport();
          return;
        }
        lastTap = now;
      }
      if (secretAge !== null) return;
      if (drag?.moved || keyboardDrag || dropping || reduced.matches || pose === "wave" || (!event && pose === "land")) return;
      if (reaction) return;
      if (pose === "curious") { cooldown = 30000; direction = -1; }
      if (seated()) cooldown = 30000;
      change("wave");
    };
    const enter = (event: PointerEvent) => { if (event.pointerType !== "touch") { hovered = true; hello(); } };
    const resumeSoon = () => { if (pose === "idle") { age = 0; idleDelay = 450; } };
    const leave = () => { hovered = false; resumeSoon(); };
    const grab = () => {
      // Catching Pogo mid-flight must not move his home to the catch point.
      if (!jetpack) homeX = x;
      else clearJetpack();
      if (!reduced.matches) preload("/images/pogo-jetpack.webp", { as: "image" });
      dropping = false; velocity = 0; lastTap = 0;
      change("drag"); stage.dataset.dragging = "true";
    };
    const finish = (immediate = false) => {
      const wasMoving = drag?.moved || keyboardDrag || dropping;
      const pointer = drag?.id;
      drag = null; keyboardDrag = false;
      if (pointer !== undefined && pet.hasPointerCapture(pointer)) pet.releasePointerCapture(pointer);
      stage.dataset.dragging = "false";
      if (!wasMoving) return;
      hovered = false; velocity = 0; cooldown = 30000;
      const animate = !immediate && !reduced.matches;
      const returnHome = needsReturn();
      // Choose once on release. Interruptions and reloads keep the same destination.
      if (returnHome && !immediate) {
        homeX = pickLandingX(width, petWidth, homeX);
        direction = homeX < middle() ? 1 : -1;
      }
      if (returnHome && animate) {
        dropping = true;
        jetpack = launchJetpack(x, lift, homeX, stage.getBoundingClientRect().bottom, innerHeight, petHeight, landings.wobble);
        flyHome(jetpack, 0);
        return;
      }
      if (jetpack) clearJetpack();
      x = returnHome ? homeX : railX();
      dropping = animate && lift > 0;
      if (!dropping) { lift = 0; change(animate ? "land" : "idle"); idleDelay = 450; }
      position();
    };
    const pointerDown = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || drag || keyboardDrag || secretAge !== null) return;
      cancelReaction();
      focused = false; suppressClick = false;
      const catching = dropping;
      if (catching) { suppressClick = true; grab(); }
      if (pose === "walk" || seated()) { if (seated()) cooldown = 30000; change("idle"); }
      drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x, lift, moved: catching };
      pet.setPointerCapture(event.pointerId);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      if (!drag.moved) { drag.moved = true; suppressClick = true; grab(); }
      x = drag.x + dx; lift = drag.lift - dy;
      moveGrab();
    };
    const pointerEnd = (event: PointerEvent) => { if (drag?.id === event.pointerId) finish(event.type !== "pointerup"); };
    const keyDown = (event: KeyboardEvent) => {
      if (event.key === "Enter" && event.shiftKey && !event.repeat && !keyboardDrag) {
        event.preventDefault(); revealReport();
        return;
      }
      if (secretAge !== null) return;
      if (event.code === "Space" && !drag) {
        event.preventDefault();
        if (event.repeat) return;
        cancelReaction();
        if (keyboardDrag) finish();
        else { keyboardDrag = true; grab(); moveGrab(); }
      } else if (keyboardDrag && (event.key === "Enter" || event.key === "Escape")) {
        event.preventDefault(); finish();
      } else if (keyboardDrag && event.key.startsWith("Arrow")) {
        event.preventDefault();
        x += event.key === "ArrowRight" ? 12 : event.key === "ArrowLeft" ? -12 : 0;
        lift += event.key === "ArrowUp" ? 12 : event.key === "ArrowDown" ? -12 : 0;
        moveGrab();
      }
    };
    const focus = () => { focused = pet.matches(":focus-visible"); if (focused && pose === "walk") change("idle"); };
    const blur = () => { focused = false; if (keyboardDrag) finish(); resumeSoon(); };
    // A viewport height change can strand a drag below the fold without resizing the stage.
    const cancelMove = () => { if (drag || keyboardDrag || dropping) finish(true); };
    const onDialog = (event: Event) => { dialog = (event as CustomEvent<boolean>).detail; sync(); };
    // ../wind.ts flies a stand-in while the real Pogo waits at his landing spot.
    const onFlight = (event: Event) => {
      flying = (event as CustomEvent<boolean>).detail;
      stage.dataset.flying = String(flying);
      sync(); change(flying ? "idle" : "dizzy");
    };
    const onTheme = (event: Event) => {
      if (secretAge !== null) { secretAge = null; delete pet.dataset.secret; }
      const { light: next, delay } = (event as CustomEvent<{ light: boolean; delay: number }>).detail;
      light = next;
      // Freeze activity timers rather than replacing the current pose, so sitting/walking resumes.
      reaction = visible && !document.hidden && !dialog && !reduced.matches && !drag && !keyboardDrag && !dropping
        ? { light, elapsed: -delay } : null;
      paint();
    };
    const themeObserver = new MutationObserver(() => {
      light = document.documentElement.dataset.theme !== "dark";
      if (reaction && reaction.light !== light) reaction = null;
      paint();
    });
    const visibility = () => {
      if (document.hidden) saveDeparture();
      else departureSaved = false;
      sync();
    };
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const sizing = new ResizeObserver(resize);
    resize();
    const initialRect = stage.getBoundingClientRect();
    visible = initialRect.bottom > 0 && initialRect.top < innerHeight;
    try {
      const saved = readCompanionState(sessionStorage.getItem(storageKey));
      if (saved) {
        ({ pose, frame, direction, elapsed, age, cooldown, idleDelay, velocity } = saved);
        x = Math.min(target(), saved.xRatio * width);
        lift = saved.liftRatio * stage.clientHeight;
        if (pose === "curious") x = target();
        if (seated()) x = middle();
        // A browser refresh cannot retain a pressed pointer or a keyboard grab.
        if (lift > 0 || pose === "drag") {
          ({ x, lift } = clampCompanion(x, lift, width, Math.min(initialRect.height, initialRect.bottom), petWidth, petHeight));
          dropping = lift > 0;
          if (!dropping) change("land");
          else if (pose !== "drag") change("drag");
        }
      }
    } catch { /* Start normally when session storage is unavailable. */ }
    position(); paint(); stage.dataset.ready = "true";
    intersection.observe(stage); sizing.observe(stage);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("portfolio:theme", onTheme);
    pet.addEventListener("pointerenter", enter); pet.addEventListener("pointerleave", leave);
    pet.addEventListener("pointerdown", pointerDown);
    pet.addEventListener("pointermove", pointerMove); pet.addEventListener("pointerup", pointerEnd);
    pet.addEventListener("pointercancel", pointerEnd); pet.addEventListener("lostpointercapture", pointerEnd);
    pet.addEventListener("keydown", keyDown);
    window.addEventListener("scroll", cancelMove, { passive: true }); window.addEventListener("resize", cancelMove);
    pet.addEventListener("click", hello); pet.addEventListener("focus", focus); pet.addEventListener("blur", blur);
    reduced.addEventListener("change", sync); document.addEventListener("visibilitychange", visibility);
    window.addEventListener("beforeunload", saveDeparture); window.addEventListener("pagehide", saveDeparture);
    window.addEventListener("pageshow", visibility);
    document.addEventListener("portfolio:dialog", onDialog);
    document.addEventListener("portfolio:flight", onFlight);
    return () => {
      save();
      cancelAnimationFrame(raf); intersection.disconnect(); sizing.disconnect(); themeObserver.disconnect();
      document.removeEventListener("portfolio:theme", onTheme);
      pet.removeEventListener("pointerenter", enter); pet.removeEventListener("pointerleave", leave);
      pet.removeEventListener("pointerdown", pointerDown);
      pet.removeEventListener("pointermove", pointerMove); pet.removeEventListener("pointerup", pointerEnd);
      pet.removeEventListener("pointercancel", pointerEnd); pet.removeEventListener("lostpointercapture", pointerEnd);
      pet.removeEventListener("keydown", keyDown);
      window.removeEventListener("scroll", cancelMove); window.removeEventListener("resize", cancelMove);
      pet.removeEventListener("click", hello); pet.removeEventListener("focus", focus); pet.removeEventListener("blur", blur);
      reduced.removeEventListener("change", sync); document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("beforeunload", saveDeparture); window.removeEventListener("pagehide", saveDeparture);
      window.removeEventListener("pageshow", visibility);
      document.removeEventListener("portfolio:dialog", onDialog);
      document.removeEventListener("portfolio:flight", onFlight);
    };
  }, []);

  return <><div ref={stageRef} className={styles.stage} data-companion="pogo">
    <span className={styles.dot} aria-hidden="true" />
    <button ref={petRef} type="button" className={styles.pet} aria-label="Say hello to Pogo" aria-describedby="pogo-controls">
      <span className={styles.visual}>
      <span ref={spriteRef} className={styles.sprite} aria-hidden="true" />
      <span className={styles.seated} aria-hidden="true">
        <span className={styles.seatedBody} />
        <span className={styles.happyEyeLeft} /><span className={styles.happyEyeRight} />
        <span className={styles.leftLeg} /><span className={styles.rightLeg} />
      </span>
      <svg className={styles.accessory} viewBox="0 0 80 64" aria-hidden="true" shapeRendering="crispEdges">
        <g ref={accessoryRef}>
          <g className={styles.reactionEyes}>
            <path fill="#92b8e1" d="M2 0h8v8H2zM20 0h9v8h-9z" />
            <path className={styles.squintEyes} fill="#293e50" d="M3 4h6v2H3zM22 4h6v2h-6z" />
            <path className={styles.smileEyes} fill="#293e50" d="M3 5V3h2V1h2v2h2v2H7V3H5v2zM22 5V3h2V1h2v2h2v2h-2V3h-2v2z" />
          </g>
          <g className={styles.panicFace}>
            <path fill="#88b4e2" d="M1 -1h29v11H1z" />
            <path fill="#232425" d="M2 -1h4v2h3v2h3v3H9v2H6v2H2V7h3V5h3V4H5V2H2zM29 -1h-4v2h-3v2h-3v3h3v2h3v2h4V7h-3V5h-3V4h3V2h3zM12.5 8h6v2h-6z" />
            <path className={styles.sweat} fill="#effaff" d="M32 -4h2v2h1v2h1v4h-1v1h-4V4h-1V0h1v-2h1z" />
          </g>
          <g className={styles.glasses}>
            <path fill="#20272c" d="M0 0h12v3h7V0h12v8H19V6h-7v2H0z" />
            <path fill="#899499" d="M2 2h2v2H2zM21 2h2v2h-2z" />
          </g>
          <path className={styles.shadeHand} fill="#92b8e1" d="M-6 17v-9h3V0h4v-3h13v5H2v8h-3v7z" />
          <path className={styles.glassesHand} fill="#92b8e1" d="M29 19V8h-2V1h6v6h3v12z" />
        </g>
      </svg>
      <svg className={styles.secretProp} viewBox="0 0 96 64" aria-hidden="true" shapeRendering="crispEdges">
        <g className={styles.redSwitch}>
          <path fill="#292f36" d="M70 55h18v9H70z" />
          <path fill="#4e5761" d="M68 53h22v4H68z" />
          <path className={styles.switchCap} fill="#e74b4b" d="M72 46h14v7H72z" />
          <path className={styles.switchCap} fill="#ff9290" d="M74 46h10v2H74z" />
          <path className={styles.switchSpark} fill="#f4d5a3" d="M78 34h2v6h-2zM67 37h2v2h2v2h-2v-2h-2zM90 37h2v2h-2v2h-2v-2h2z" />
        </g>
        <g className={styles.switchArm}>
          <path fill="#92b8e1" d="M58 44h8v-2h8v2h4v4h-4v2H58z" />
          <path fill="#7da3ca" d="M58 48h14v2H58z" />
        </g>
      </svg>
      </span>
    </button>
    <span id="pogo-controls" className="sr-only">Drag Pogo anywhere on screen. Drop him outside his area and he’ll return home. Keyboard: Space to pick up, arrow keys to move, Enter or Escape to put down. Shift+Enter opens Pogo’s little report.</span>
  </div><PogoReport open={reportOpen} close={closeReport} /></>;
}
