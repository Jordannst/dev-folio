"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { capturePreview, spriteFrame, transition } from "./siaga-transition";
import cardStyles from "./projects.module.css";
import styles from "./siaga-demo.module.css";

type Exhibit = { prepare(): void; arrive(keyboard: boolean): void; cleanup(): void; readonly active: boolean };
export type DemoHandle = { warm(): void; open(origin: HTMLButtonElement): void };
type Props = { ref: RefObject<DemoHandle | null>; poster: string; onOpenChange: (open: boolean) => void };
const demoHash = "#siaga-demo";
const notify = (open: boolean) => document.dispatchEvent(new CustomEvent("portfolio:dialog", { detail: open }));

// The map owns its markup, input handlers and animation loop in a same-origin frame.
// Share the fonts Next already loaded, without copying hashed files from the build.
function shareFonts(doc: Document) {
  const parent = getComputedStyle(document.body);
  for (const key of ["--font-inter", "--font-note", "--font-instrument-serif"]) {
    doc.documentElement.style.setProperty(key, parent.getPropertyValue(key));
  }
  // CSS-connected FontFaces cannot be added to another document's FontFaceSet.
  const styles = doc.createElement("style");
  for (const sheet of document.styleSheets) {
    if (sheet.href && new URL(sheet.href).origin !== location.origin) continue;
    for (const rule of sheet.cssRules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      styles.textContent += rule.cssText.replace(/url\(["']?([^"')]+)["']?\)/g,
        (_, path) => `url("${new URL(path, sheet.href || location.href).href}")`);
    }
  }
  doc.head.append(styles);
}

export function SiagaDemo({ ref, poster, onOpenChange }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const modal = useRef<HTMLDialogElement>(null);
  const [resume, setResume] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const button = trigger.current!;
    const sprite = button.querySelector<HTMLElement>("[data-demo-sprite]")!;
    const card = button.closest("article")!;
    const dialog = modal.current!;
    const controller = new AbortController();
    const { signal } = controller;
    let frame: HTMLIFrameElement | undefined;
    let ready: Promise<Exhibit | null> | undefined;
    let drawn: Promise<void> | undefined;
    let api: Exhibit | null = null;
    let origin = button;
    let cover: HTMLElement;
    let attempt = 0;
    let savedScroll = 0;
    let closing = false;
    let queued = false;
    let loadFailed = false;
    const phase = (name: string) => { dialog.dataset.phase = name; };
    const archive = location.pathname.endsWith("/projects");
    const atDemo = () => location.hash === demoHash;

    function load() {
      if (ready) return ready;
      const view = document.createElement("iframe");
      view.title = "SIAGA × Pogo";
      view.src = "/demos/siaga/index.html";
      view.addEventListener("siaga:close", requestClose);
      ready = new Promise<Exhibit | null>(resolve => {
        view.addEventListener("load", () => {
          // A failed request still fires load, on a cross-origin error page without a readable document.
          const doc = view.contentDocument;
          const exhibit = doc && (view.contentWindow as Window & { siaga?: Exhibit }).siaga;
          resolve(exhibit ?? null);
          if (exhibit) shareFonts(doc);
          else { view.remove(); ready = undefined; }
        }, { once: true });
      });
      frame = view;
      drawn = undefined;
      dialog.append(view);
      return ready;
    }

    // The first drawing can keep the GPU busy for most of a second. Do it unseen, before anything moves.
    function draw() {
      return drawn ??= (async () => {
        const view = frame!;
        view.inert = true;
        dialog.dataset.drawing = "";
        for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
        delete dialog.dataset.drawing;
        view.inert = false;
      })();
    }

    function warm() {
      if (dialog.open) return;
      const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
      if (!connection?.saveData && !loadFailed) void load().then(exhibit => {
        if (!exhibit || drawn || dialog.open || signal.aborted) return;
        exhibit.prepare();
        return draw();
      }).catch(() => { /* Opening the demo reports the failure. */ });
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      sprite.getAnimations().forEach(a => a.cancel());
      sprite.animate([0,14,15,16,17,18,19,20,0].map((n,i) => ({
        backgroundPosition: spriteFrame(n), easing: "steps(1,end)", transform: `translateY(${[0,0,-2,-4,-5,-4,-2,0,0][i]}px)`,
      })), { duration: 850 });
    }

    function dismiss() {
      attempt++;
      queued = false;
      phase("closed");
      dialog.close();
      notify(false);
      onOpenChange(false);
      origin.focus({ preventScroll: true });
      if (Math.abs(scrollY - savedScroll) > 1) window.scrollTo({ top: savedScroll, behavior: "instant" });
      closing = false;
    }

    function unavailable() {
      frame?.remove();
      ready = undefined;
      api = null;
      loadFailed = true;
      setFailed(true);
      if (atDemo()) history.replaceState(null, "", archive ? location.pathname : "#projects");
      dismiss();
    }

    async function show(source: HTMLButtonElement, fromHistory = false) {
      if (dialog.open || signal.aborted) return;
      const current = ++attempt;
      origin = source;
      const keyboard = origin.matches(":focus-visible");
      savedScroll = scrollY;
      cover = capturePreview(card);
      phase("loading");
      dialog.showModal();
      notify(true);
      onOpenChange(true);
      // Count from the click: a hover can start this download long before anyone waits for it.
      let timeout = 0;
      const exhibit = await Promise.race([load(), new Promise<null>(resolve => { timeout = window.setTimeout(resolve, 15000, null); })]);
      clearTimeout(timeout);
      if (signal.aborted || current !== attempt) return;
      if (!exhibit || !frame?.contentDocument) return unavailable();
      api = exhibit;
      loadFailed = false;
      setFailed(false);
      try {
        api.prepare();
      } catch {
        return unavailable();
      }
      await draw();
      if (signal.aborted || current !== attempt) return;
      if (!fromHistory) history.pushState({ siaga: true }, "", demoHash);
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
      if (signal.aborted || current !== attempt) return;
      phase("opening");
      await transition(card, dialog, cover, true, signal);
      if (signal.aborted || current !== attempt) return;
      phase("open");
      api.arrive(keyboard);
      // The case study opens with this image, and the demo leads there.
      new Image().src = poster;
      if (queued) { queued = false; requestClose(); }
    }

    async function hide() {
      if (!dialog.open || closing) return;
      if (dialog.dataset.phase === "loading") { dismiss(); return; }
      if (dialog.dataset.phase !== "open") { queued = true; return; }
      closing = true;
      phase("closing");
      api?.cleanup();
      setResume(!!api?.active);
      frame?.contentWindow?.scrollTo(0, 0);
      await transition(card, dialog, cover, false, signal);
      if (signal.aborted) return;
      dismiss();
      if (atDemo()) void show(button, true);
    }

    function requestClose() {
      if (closing) return;
      if (atDemo() && history.state?.siaga) history.back();
      else {
        if (atDemo()) history.replaceState(null, "", archive ? location.pathname : "#projects");
        void hide();
      }
    }
    function syncHistory() {
      if (atDemo()) void show(button, true);
      else void hide();
    }
    function shortcut(event: KeyboardEvent) {
      if (dialog.open && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }
    ref.current = { warm, open: show };
    window.addEventListener("popstate", syncHistory, { signal });
    window.addEventListener("hashchange", syncHistory, { signal });
    window.addEventListener("keydown", shortcut, { signal, capture: true });
    dialog.addEventListener("cancel", event => { event.preventDefault(); requestClose(); }, { signal });
    // Browsers let a page cancel only one close request per interaction, so a second Escape or Back closes the dialog anyway.
    dialog.addEventListener("close", () => {
      if (dialog.open || dialog.dataset.phase === "closed") return;
      api?.cleanup();
      setResume(!!api?.active);
      dismiss();
    }, { signal });
    dialog.querySelector("button")!.addEventListener("click", requestClose, { signal });
    if (atDemo()) {
      requestAnimationFrame(() => {
        if (signal.aborted || !atDemo()) return;
        card.scrollIntoView({ block: "center", behavior: "instant" });
        void show(button, true);
      });
    }
    return () => {
      controller.abort();
      ref.current = null;
      if (dialog.open) { api?.cleanup(); dialog.close(); notify(false); }
      frame?.remove();
    };
  }, [ref, poster, onOpenChange]);

  return <>
    <button ref={trigger} className={cardStyles.demoButton} type="button" aria-haspopup="dialog"
      aria-label={resume ? "Resume demo" : "Try demo"}
      onPointerEnter={() => ref.current?.warm()} onFocus={() => ref.current?.warm()}
      onClick={event => ref.current?.open(event.currentTarget)}>
      <span data-demo-sprite="" aria-hidden="true" className={cardStyles.demoSprite} />
      <span>{resume ? <>Resume<span className={cardStyles.demoLong}> demo</span></> : "Try demo"}</span>
    </button>
    <dialog ref={modal} aria-label="SIAGA interactive demo" className={styles.dialog} data-lenis-prevent="">
      <div className={styles.veil} />
      <div className={styles.loading}>
        <span role="status">Loading map…</span>
        <button type="button">Cancel</button>
      </div>
    </dialog>
    {failed && <span role="alert" className={cardStyles.demoError}>Couldn’t load the map. Try again or read the case study.</span>}
  </>;
}
