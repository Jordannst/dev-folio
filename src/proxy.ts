import { NextResponse, type NextRequest } from "next/server";
import { readActiveDesign } from "@/designs/edge-config";
import { decideRoute, isPortfolioPath } from "@/designs/routing";
import { PREVIEW_COOKIE, previewCookie, SESSION_COOKIE, verifySession } from "@/designs/session";

export const config = { matcher: ["/", "/projects/:path*", "/designs/:path*"] };

// Serves the design chosen in /admin: public paths rewrite to /designs/<id>, which stay hidden outside development.
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const previewDesign = request.cookies.get(PREVIEW_COOKIE)?.value;
  const hasAdminSession = previewDesign !== undefined && await verifySession(request.cookies.get(SESSION_COOKIE)?.value, process.env.SESSION_SECRET, process.env.ADMIN_GITHUB_ID);
  const activeDesign = isPortfolioPath(pathname) ? (await readActiveDesign()).id : undefined;
  const decision = decideRoute({ pathname, activeDesign, previewDesign, hasAdminSession, dev: process.env.NODE_ENV === "development" });
  if (decision.kind === "next") return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = decision.kind === "not-found" ? "/__design-not-found" : decision.pathname;
  const response = decision.kind === "redirect" ? NextResponse.redirect(url) : NextResponse.rewrite(url);
  if (decision.kind !== "not-found" && decision.clearPreview) response.cookies.set(PREVIEW_COOKIE, "", { ...previewCookie, maxAge: 0 });
  return response;
}
