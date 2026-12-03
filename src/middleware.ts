import { NextRequest, NextResponse } from "next/server";
import { COOKIE, authMode, safeEqual, sessionToken } from "@/lib/auth";

const PUBLIC = ["/login", "/api/login"];

export async function middleware(req: NextRequest) {
  const mode = authMode();
  if (mode === "open") return NextResponse.next();

  const { pathname } = req.nextUrl;
  if (PUBLIC.some((p) => pathname === p)) return NextResponse.next();

  if (mode === "password") {
    const cookie = req.cookies.get(COOKIE)?.value ?? "";
    if (cookie && safeEqual(cookie, await sessionToken())) return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
