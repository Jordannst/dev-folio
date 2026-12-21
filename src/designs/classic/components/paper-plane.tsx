"use client";

import { useEffect, useRef } from "react";
import { PaperStar } from "./paper-star";

const trail = " C244 199 264 251 221 260 C167 271 163 219 203 221 C230 223 239 286 315 299";
const width = 480, height = 354;

// The 7 × 3 atlas runs from left bank to right bank. Blend adjacent views
// so a slow turn stays smooth without loading a 3D engine.
function drawBank(ctx: CanvasRenderingContext2D, atlas: HTMLImageElement, bank: number) {
  const index = Math.floor(bank), mix = bank - index;
  function draw(frame: number, alpha: number) {
    ctx.globalAlpha = alpha;
    ctx.drawImage(atlas, frame % 7 * width, Math.floor(frame / 7) * height, width, height, 0, 0, width, height);
  }
  ctx.clearRect(0, 0, width, height);
  ctx.globalCompositeOperation = "lighter";
  draw(index, 1 - mix);
  if (mix) draw(index + 1, mix);
}

export function PaperPlane() {
  const frameRef = useRef<HTMLDivElement>(null);
  const planeRef = useRef<HTMLCanvasElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const frame = frameRef.current!, plane = planeRef.current!, path = pathRef.current!;
    const motion = matchMedia("(width >= 1024px) and (prefers-reduced-motion: no-preference)");
    let visible = false, dialog = false, raf = 0, elapsed = 0, last = 0;
    let targetX = 0, targetY = 0, dx = 0, dy = 0, lastGlance = -Infinity;
    let atlas: HTMLImageElement | undefined;
    let ctx: CanvasRenderingContext2D | null = null;

    function glance() {
      if (elapsed - lastGlance < 7000) return;
      lastGlance = elapsed;
      document.dispatchEvent(new Event("portfolio:flyby"));
    }

    function animate(now: number) {
      raf = requestAnimationFrame(animate);
      const dt = now - last;
      if (dt < 1000 / 32) return;
      last = now;
      if (elapsed < 600 && elapsed + dt >= 600) glance();
      elapsed += dt;
      const follow = 1 - Math.exp(-dt / 300);
      dx += (targetX - dx) * follow;
      dy += (targetY - dy) * follow;
      const phase = elapsed * 2 * Math.PI / 7200;
      const tilt = Math.sin(phase);
      const entry = Math.max(0, 1 - elapsed / 1780) ** 3;
      const x = Math.sin(phase / 2) * 1.85 - dx * 2.5 + entry * 105;
      const y = -tilt * 4 + dy * 3.4 + entry * 69;
      const angle = Math.sin(phase + .6) * 2.6 + dy * 2 + entry * 11;
      plane.style.transform = `translate(${x}%, ${y}%) rotate(${angle}deg)`;
      // Convert percentage offsets on the plane to the trail's 300 × 345 viewBox.
      path.setAttribute("d", `M${190 + x * 2.16} ${167 + y * 1.593 - tilt * 3}${trail}`);
      path.style.opacity = String(.72 * Math.max(0, 1 - entry * 5));
      if (atlas?.complete && atlas.naturalWidth && ctx) {
        drawBank(ctx, atlas, 10 + tilt * 6.8 + dy * 3.1);
        if (!plane.style.backgroundImage) plane.style.backgroundImage = "none";
      }
      if (!frame.dataset.ready) frame.dataset.ready = "true";
    }

    function pointer(event: PointerEvent) {
      if (!raf || event.pointerType === "touch") return;
      const rect = frame.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width, y = (event.clientY - rect.top) / rect.height;
      targetX = Math.max(-1, Math.min(1, (x - .5) * 2));
      targetY = Math.max(-1, Math.min(1, (y - .35) * 2));
      if (x > 0 && x < 1 && y > 0 && y < .6 && elapsed > 600) glance();
    }
    function center() { targetX = targetY = 0; }
    // Reset off screen so the old pose never flashes during the scroll back.
    function replay() {
      elapsed = dx = dy = 0;
      lastGlance = -Infinity;
      center();
      delete frame.dataset.ready;
    }
    function sync() {
      const active = visible && motion.matches && !document.hidden && !dialog;
      if (active && !raf) {
        if (!atlas) {
          ctx = plane.getContext("2d");
          atlas = new Image();
          atlas.decoding = "async";
          atlas.fetchPriority = "low";
          atlas.src = "/images/paper-plane-bank.webp";
        }
        last = performance.now();
        raf = requestAnimationFrame(animate);
      } else if (!active && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      frame.dataset.active = String(active);
      if (!motion.matches) {
        replay();
        ctx?.clearRect(0, 0, width, height);
        plane.removeAttribute("style");
        path.removeAttribute("style");
        path.setAttribute("d", "M190 167" + trail);
      }
    }
    function onDialog(event: Event) { dialog = (event as CustomEvent<boolean>).detail; sync(); }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    observer.observe(frame);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    document.addEventListener("portfolio:dialog", onDialog);
    document.addEventListener("portfolio:scroll-top", replay);
    document.addEventListener("pointermove", pointer, { passive: true });
    document.addEventListener("pointerleave", center);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      document.removeEventListener("portfolio:dialog", onDialog);
      document.removeEventListener("portfolio:scroll-top", replay);
      document.removeEventListener("pointermove", pointer);
      document.removeEventListener("pointerleave", center);
    };
  }, []);

  return <div className="paper-flight" ref={frameRef} aria-hidden="true">
    <svg viewBox="0 0 300 345">
      <path ref={pathRef} className="paper-path" d={"M190 167" + trail} />
      <PaperStar x={71} y={159} scale={.89} />
      <PaperStar x={54} y={178} scale={.41} />
      <PaperStar x={246} y={41} scale={.6} />
    </svg>
    <canvas ref={planeRef} width={width} height={height} />
  </div>;
}
