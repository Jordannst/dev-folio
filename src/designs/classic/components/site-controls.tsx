"use client";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Lenis from "lenis";
import { cancelWind, rideWind } from "../wind";
import { Icon, NoteArrow } from "./icon";

function scrollOptions(target: number) {
  const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  const distance = Math.abs(Math.min(max, Math.max(0, target)) - window.scrollY);
  return { duration: Math.min(1.1, 0.4 + distance / 3000), easing: (t: number) => 1 - Math.pow(1 - t, 3) };
}

// Where a visitor left for a case study. The offset runs from the project's card, because the tabs and accordions
// above it start over when that page mounts again. A project without a card there keeps the plain scroll position.
type Spot = { path: string; slug: string; offset: number };
let origin: Spot | undefined;
let landing: Spot | undefined;

function cardTop(slug: string) {
  let top = 0;
  // Unlike a client rect, offsetTop leaves out the transform of a section that is still being revealed.
  for (let node = document.querySelector<HTMLElement>(`[data-project="${slug}"]`); node; node = node.offsetParent as HTMLElement | null) top += node.offsetTop;
  return top;
}

// Without a known origin (a direct visit, a reload, the SIAGA demo) Back leads to the project's card on Home.
export function BackLink({ slug }: { slug: string }) {
  const spot = origin ?? { path: "/", slug, offset: -96 };
  return <Link href={spot.path} scroll={false} transitionTypes={["nav-back"]} onNavigate={() => { landing = spot; }}><Icon name="back" /> Back</Link>;
}

export function SiteControls() {
  const lenis = useRef<Lenis | null>(null);
  const pending = useRef<string | null>(null);
  const progress = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      lenis.current?.destroy();
      lenis.current = motion.matches ? null : new Lenis({ autoRaf: true, lerp: 0.085, smoothWheel: true, syncTouch: false, anchors: true, prevent: node => !!node.closest("[data-lenis-prevent]") });
      if (document.querySelector('[role="dialog"]')) lenis.current?.stop();
    };
    const dialog = (event: Event) => { if ((event as CustomEvent<boolean>).detail) lenis.current?.stop(); else lenis.current?.start(); };
    const scroll = () => { const max = document.documentElement.scrollHeight - innerHeight; if (progress.current) progress.current.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`; };
    sync(); scroll(); motion.addEventListener("change", sync); document.addEventListener("portfolio:dialog", dialog); window.addEventListener("scroll", scroll, { passive: true }); window.addEventListener("resize", scroll);
    return () => { lenis.current?.destroy(); motion.removeEventListener("change", sync); document.removeEventListener("portfolio:dialog", dialog); window.removeEventListener("scroll", scroll); window.removeEventListener("resize", scroll); };
  }, []);
  // Lenis outlives route changes: drop an in-flight smooth scroll before its next frame drags the new page toward the old target.
  useLayoutEffect(() => {
    lenis.current?.stop();
    if (landing?.path === pathname) window.scrollTo({ top: cardTop(landing.slug) + landing.offset, behavior: "instant" });
    landing = undefined;
    if (!document.querySelector('[role="dialog"]')) lenis.current?.start();
  }, [pathname]);
  useEffect(() => {
    const leave = (event: Event) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="/projects/"]');
      if (!link || location.pathname.startsWith("/projects/")) return;
      const slug = link.pathname.slice("/projects/".length);
      origin = { path: location.pathname, slug, offset: window.scrollY - cardTop(slug) };
    };
    document.addEventListener("click", leave, true);
    return () => document.removeEventListener("click", leave, true);
  }, []);
  // A plain #hash link leaves a history entry without router state, and Next ignores Back to such an entry.
  useEffect(() => {
    const adopt = () => { if (!history.state) history.replaceState(null, "", location.href); };
    window.addEventListener("hashchange", adopt);
    return () => window.removeEventListener("hashchange", adopt);
  }, []);
  useEffect(() => {
    function focusDestination(id: string) {
      const heading = document.getElementById(id); if (!heading) return;
      heading.focus({ preventScroll: true });
      // Use a numeric target so Lenis does not also subtract CSS scroll padding/margin.
      const target = Math.max(0, window.scrollY + heading.getBoundingClientRect().top - 96);
      if (lenis.current) {
        // Lenis re-measures 250 ms after a route change; until then it clamps to the previous page's height.
        lenis.current.resize();
        lenis.current.scrollTo(target, scrollOptions(target));
      }
      else window.scrollTo({ top: target, behavior: "instant" });
    }
    if (pending.current) { const id = pending.current; pending.current = null; requestAnimationFrame(() => focusDestination(id)); }
    const navigate = (event: Event) => {
      const href = (event as CustomEvent<string>).detail;
      const url = new URL(href, location.origin); const id = url.hash.slice(1) || "home";
      if (pathname === url.pathname) { history.pushState(null, "", href); requestAnimationFrame(() => focusDestination(id)); }
      else { pending.current = id; router.push(href, { scroll: false }); }
    };
    // Restarting Lenis drops its remaining momentum, which would otherwise pull the page back down.
    const jumpToTop = () => { lenis.current?.stop(); window.scrollTo({ top: 0, behavior: "instant" }); lenis.current?.start(); };
    function backToTop() {
      // The gust is staged for Home. Other pages, short distances, and reduced motion keep the plain return.
      if (lenis.current && document.querySelector(".hero") && window.scrollY > innerHeight * 1.5) { rideWind(jumpToTop); return; }
      const replay = () => {
        if (window.scrollY > 1) return;
        document.getElementById("home")?.focus({ preventScroll: true });
        document.dispatchEvent(new Event("portfolio:back-to-top"));
      };
      if (lenis.current) lenis.current.scrollTo(0, { ...scrollOptions(0), onComplete: replay });
      else { window.scrollTo({ top: 0, behavior: "instant" }); replay(); }
    }
    document.addEventListener("portfolio:navigate", navigate);
    document.addEventListener("portfolio:scroll-top", backToTop);
    return () => {
      cancelWind();
      document.removeEventListener("portfolio:navigate", navigate);
      document.removeEventListener("portfolio:scroll-top", backToTop);
    };
  }, [pathname, router]);
  return <><div className="bottom-blur" aria-hidden="true" /><div className="scroll-progress" ref={progress} aria-hidden="true" /></>;
}

export function BackToTop() {
  return <button className="back-top-control" onClick={() => document.dispatchEvent(new Event("portfolio:scroll-top"))}>
    Back to top <Icon name="up" />
    <span className="back-top-note" aria-hidden="true"><NoteArrow />try me!</span>
  </button>;
}

function subscribeTheme(update: () => void) {
  document.addEventListener("portfolio:theme", update);
  return () => document.removeEventListener("portfolio:theme", update);
}

export function ThemeToggle() {
  // Each page mounts its own toggle, so the first client render must already match the document.
  const dark = useSyncExternalStore(subscribeTheme, () => document.documentElement.dataset.theme === "dark", () => true);
  const themeTransition = useRef<ViewTransition | null>(null);
  function toggleTheme(event: MouseEvent<HTMLButtonElement>) {
    themeTransition.current?.skipTransition();
    const animate = !!document.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const apply = () => {
      const next = document.documentElement.dataset.theme !== "dark";
      document.documentElement.dataset.theme = next ? "dark" : "light";
      flushSync(() => { document.dispatchEvent(new CustomEvent("portfolio:theme", { detail: { light: !next, delay: animate ? 450 : 0 } })); });
      try { localStorage.setItem("portfolio-theme", next ? "dark" : "light"); } catch { /* Keep the selection for this session. */ }
    };
    if (!animate) { apply(); return; }
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    const x = left + width / 2, y = top + height / 2;
    const style = document.documentElement.style;
    style.setProperty("--theme-x", `${x}px`);
    style.setProperty("--theme-y", `${y}px`);
    // Extend the soft mask beyond the farthest corner so the final frame is fully covered.
    style.setProperty("--theme-diameter", `${3 * Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
    // Scope the circular reveal to theme changes; page navigations also use view transitions.
    document.documentElement.classList.add("theme-transition");
    const transition = themeTransition.current = document.startViewTransition(apply);
    void transition.ready.catch(() => { /* A newer toggle can skip this animation. */ });
    void transition.finished.finally(() => { if (themeTransition.current === transition) document.documentElement.classList.remove("theme-transition"); });
  }
  return <button type="button" className="theme-control" onClick={toggleTheme}
    aria-label={`Switch to ${dark ? "light" : "dark"} theme`}>
    <Icon name={dark ? "sun" : "moon"} />
  </button>;
}
