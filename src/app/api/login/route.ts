import { NextRequest, NextResponse } from "next/server";
import { COOKIE, MAX_AGE, authMode, passwordMatches, sessionToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Best-effort brute-force brake (per server instance): 8 wrong tries per 15 minutes per IP.
const fails = new Map<string, { n: number; first: number }>();
const WINDOW = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  if (authMode() !== "password") return NextResponse.json({ error: "Login is not configured" }, { status: 503 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const rec = fails.get(ip);
  if (rec && Date.now() - rec.first < WINDOW && rec.n >= 8) {
    return NextResponse.json({ error: "Too many attempts. Try again in a few minutes." }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const ok = typeof body.password === "string" && (await passwordMatches(body.password));
  if (!ok) {
    const fresh = !rec || Date.now() - rec.first >= WINDOW;
    fails.set(ip, { n: fresh ? 1 : rec!.n + 1, first: fresh ? Date.now() : rec!.first });
    await new Promise((r) => setTimeout(r, 800));
    return NextResponse.json({ error: "Wrong password" }, { status: 401 });
  }

  fails.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, await sessionToken(), {
    httpOnly: true,
    secure: !!process.env.VERCEL,
    sameSite: "strict",
    path: "/",
    maxAge: MAX_AGE,
  });
  return res;
}
