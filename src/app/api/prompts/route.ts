import { NextRequest, NextResponse } from "next/server";
import { createPrompt, listPrompts } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  return NextResponse.json(await listPrompts({ mode: sp.get("mode") ?? undefined, source: sp.get("source") ?? undefined }));
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== "string" || !body.name.trim() || !["create", "edit"].includes(body.mode) || !body.state || typeof body.state !== "object") {
    return NextResponse.json({ error: "name, mode and state are required" }, { status: 400 });
  }
  const created = await createPrompt({
    name: body.name.trim().slice(0, 200),
    mode: body.mode,
    state: body.state,
    prompt_text: String(body.prompt_text ?? "").slice(0, 20000),
  });
  return NextResponse.json(created, { status: 201 });
}
