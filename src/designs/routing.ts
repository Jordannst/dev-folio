import { caseSlugs } from "../data/portfolio.ts";
import { isDesignId, resolveDesign } from "./registry.ts";

export type RouteDecision = { kind: "rewrite" | "redirect"; pathname: string; clearPreview: boolean } | { kind: "not-found" } | { kind: "next" };

export function isPortfolioPath(pathname: string) {
  return pathname === "/" || pathname === "/projects" || caseSlugs.some(slug => pathname === `/projects/${slug}`);
}

// Pure routing for src/proxy.ts: public paths rewrite to the active design (or the admin's preview),
// internal /designs paths stay hidden outside development.
export function decideRoute({ pathname, activeDesign, previewDesign, hasAdminSession, dev }: { pathname: string; activeDesign: unknown; previewDesign: string | undefined; hasAdminSession: boolean; dev: boolean }): RouteDecision {
  if (pathname === "/designs" || pathname.startsWith("/designs/")) return dev ? { kind: "next" } : { kind: "not-found" };
  if (!isPortfolioPath(pathname)) return { kind: "next" };
  const preview = hasAdminSession && isDesignId(previewDesign) ? previewDesign : undefined;
  const design = preview ?? resolveDesign(activeDesign);
  const clearPreview = previewDesign !== undefined && !preview;
  // Keep shared case links useful when the selected design only provides an archive.
  if (design !== "classic" && pathname.startsWith("/projects/")) {
    return { kind: "redirect", pathname: "/projects", clearPreview };
  }
  return { kind: "rewrite", pathname: `/designs/${design}${pathname === "/" ? "" : pathname}`, clearPreview };
}
