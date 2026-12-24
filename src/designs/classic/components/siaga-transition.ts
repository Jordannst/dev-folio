import styles from "./siaga-demo.module.css";

export const spriteFrame = (frame: number) =>
  `${(frame % 8) / 7 * 100}% ${Math.floor(frame / 8) / 3 * 100}%`;

// Preserve the exact video frame before React suspends the card preview.
export function capturePreview(card: HTMLElement) {
  const video = card.querySelector("video");
  const image = card.querySelector("img")!;
  if (!video || video.readyState < 2 || video.paused || !card.querySelector('[data-playing="true"]')) {
    return image.cloneNode() as HTMLImageElement;
  }
  const still = document.createElement("canvas");
  still.width = video.videoWidth;
  still.height = video.videoHeight;
  still.getContext("2d")?.drawImage(video, 0, 0);
  return still;
}

type Box = Pick<DOMRect, "left" | "top" | "width" | "height">;
const flip = (from: Box, to: Box) =>
  `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})`;
const unit = "translate(0px,0px) scale(1,1)";

export async function transition(card: HTMLElement, dialog: HTMLDialogElement, cover: HTMLElement, opening: boolean, signal: AbortSignal) {
  const doc = dialog.querySelector("iframe")!.contentDocument!;
  const inner = (selector: string) => doc.querySelector<HTMLElement>(selector)!;
  const stage = inner("#stage");
  const media = card.querySelector<HTMLElement>("[data-playing]")!;
  const start = media.getBoundingClientRect(), end = stage.getBoundingClientRect();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (signal.aborted || reduced.matches || document.hidden || !end.width || !start.width) return;

  const animations: Animation[] = [];
  const layers: HTMLElement[] = [];
  const duration = opening ? 840 : 590;
  const ease = opening ? "cubic-bezier(.22,.75,.18,1)" : "cubic-bezier(.36,0,.16,1)";
  const dir = (from: Keyframe, to: Keyframe) => opening ? [from, to] : [to, from];
  function play(el: Element, frames: Keyframe[], ms: number, delay = 0, easing = "cubic-bezier(.22,.78,.18,1)") {
    animations.push(el.animate(frames, { duration: ms, delay, fill: "both", easing }));
  }
  function layer(name: string, box: Box, element: HTMLElement = document.createElement("div")) {
    element.className = name;
    element.setAttribute("aria-hidden", "true");
    Object.assign(element.style, {
      left: box.left + "px", top: box.top + "px", width: box.width + "px", height: box.height + "px",
    });
    dialog.append(element);
    layers.push(element);
    return element;
  }

  // A viewport change invalidates the measured rectangles. Finish at the new responsive layout.
  const finish = () => animations.forEach(animation => animation.finish());
  window.addEventListener("resize", finish);
  reduced.addEventListener("change", finish);
  signal.addEventListener("abort", finish);
  dialog.addEventListener("close", finish);
  try {
    const titleBox = inner("h1").getBoundingClientRect();
    const heading = card.querySelector("h2,h3")!.getBoundingClientRect();
    const from = card.querySelector("[data-demo-sprite]")!.getBoundingClientRect();
    const to = inner("#pogo").getBoundingClientRect();
    const shot = layer(styles.shot, end, cover);
    const title = layer(styles.heading, titleBox);
    title.style.fontSize = doc.defaultView!.getComputedStyle(inner("h1")).fontSize;
    title.style.color = "white";
    title.textContent = "SIAGA";
    doc.body.classList.add("moving");
    card.dataset.animatingSiaga = "";

    const transform = flip(start, end);
    play(dialog.firstElementChild!, dir({ opacity: 0 }, { opacity: 1 }), opening ? 500 : 440, opening ? 0 : 70);
    play(stage, dir({ transform, transformOrigin: "0 0" }, { transform: unit, transformOrigin: "0 0" }), duration, 0, ease);
    play(shot, dir({ transform, borderRadius: getComputedStyle(media).borderRadius }, { transform: unit, borderRadius: "20px" }), duration, 0, ease);
    if (CSS.supports("mask-image", "linear-gradient(black,transparent)")) {
      play(shot, dir({ maskPosition: "100% 0%" }, { maskPosition: "0% 0%" }), opening ? 480 : 300, opening ? 24 : 60, "ease-in-out");
    } else play(shot, dir({ opacity: 1 }, { opacity: 0 }), opening ? 300 : 240, opening ? 75 : 75, "ease-in-out");
    play(title, dir({ transform: flip(heading, titleBox) }, { transform: unit }), duration, 0, ease);
    const fade = [{ opacity: 1, offset: 0 }, { opacity: 0, offset: .08 }, { opacity: 0, offset: .57 }, { opacity: 1, offset: .83 }, { opacity: 1, offset: 1 }];
    play(title, opening ? fade : fade.reverse().map(k => ({ ...k, offset: 1 - k.offset })), duration, 0, ease);

    if (to.width) {
      const pet = layer(styles.fly, to);
      const dx = from.left - to.left, dy = from.top - to.top;
      const lift = Math.min(130, Math.max(48, Math.abs(dx) * .32, Math.abs(dy) * .18));
      const mid = `translate(${dx * .31}px,${Math.min(0, dy) - lift}px) scale(.89) rotate(${opening ? 12 : -12}deg)`;
      play(pet, opening ? [
        { transform: flip(from, to), easing: "cubic-bezier(.24,.04,.26,1)" },
        { transform: mid, offset: .57, easing: "ease-in" }, { transform: unit, offset: .84 },
        { transform: "translateY(3px) scale(1.04,.94)", offset: .90 }, { transform: unit },
      ] : [
        { transform: unit, easing: "ease-out" }, { transform: mid, offset: .34, easing: "ease-in" }, { transform: flip(from, to) },
      ], opening ? 910 : 550, 0, "linear");
      const frames = opening ? [0,25,26,25,26,27,28,0] : [0,25,26,27,28,0];
      play(pet, frames.map(n => ({ backgroundPosition: spriteFrame(n), easing: "steps(1,end)" })), opening ? 910 : 550, 0, "linear");
    }

    const delays = { nav: 315, ".award": 435, ".track": 455, "#osm": 450, "#pin": 385, "#office": 320, "#district": 305, "#tools": 410, "#vehicle": 320 };
    for (const [selector, delay] of Object.entries(delays)) {
      const el = inner(selector);
      if (!el.hidden) play(el, dir({ opacity: 0 }, { opacity: 1 }), opening ? 350 : 160, opening ? delay : 0);
    }
    // Match the phone in the cover artwork. On mobile it becomes a bottom sheet.
    const phone = inner("#phone");
    const art = { left: end.left + end.width * .592, top: end.top + end.height * .118, width: end.width * .215, height: end.height * .8 };
    const origin = innerWidth < 760 ? "translateY(60px)" : flip(art, phone.getBoundingClientRect());
    play(phone, dir({ transform: origin, transformOrigin: "0 0" }, { transform: unit, transformOrigin: "0 0" }), duration, 0, ease);
    play(phone, dir({ opacity: 0 }, { opacity: 1 }), 260, opening ? 195 : 90);
    play(inner("#map"), dir({ scale: "1.16" }, { scale: "1" }), duration, 0, ease);
    await Promise.allSettled(animations.map(a => a.finished));
  } finally {
    window.removeEventListener("resize", finish);
    reduced.removeEventListener("change", finish);
    signal.removeEventListener("abort", finish);
    dialog.removeEventListener("close", finish);
    animations.forEach(a => a.cancel());
    layers.forEach(el => el.remove());
    doc.body.classList.remove("moving");
    delete card.dataset.animatingSiaga;
  }
}
