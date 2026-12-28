import { NextResponse } from "next/server";

export function proxy(request) {
  const session = request.cookies.get("wot_session")?.value;
  const path = request.nextUrl.pathname;
  const protectedPath =
    path.startsWith("/projects") ||
    path.startsWith("/site") ||
    path.startsWith("/home") ||
    path.startsWith("/dashboard") ||
    path.startsWith("/job-walk");

  if (path === "/" && session) {
    return NextResponse.redirect(new URL("/home", request.url));
  }

  if (path === "/job-walk/ShareSurvey" || path.startsWith("/job-walk/ShareSurvey/")) {
    return NextResponse.next();
  }

  if (path === "/job-walk/ShareSubGroup" || path.startsWith("/job-walk/ShareSubGroup/")) {
    return NextResponse.next();
  }

  if (protectedPath && !session) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/projects",
    "/projects/:path*",
    "/site/:path*",
    "/home",
    "/home/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/job-walk",
    "/job-walk/:path*",
  ],
};
