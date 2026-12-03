import { NextRequest, NextResponse } from "next/server";
import { getDb, getPrompt, listPrompts } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const rows = listPrompts({
    mode: sp.get("mode") ?? undefined,
    source: sp.get("source") ?? undefined,
  });
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== "string" || !body.name.trim() || !["create", "edit"].includes(body.mode) || !body.state) {
    return NextResponse.json({ error: "name, mode and state are required" }, { status: 400 });
  }
  const now = new Date().toISOString();
  const info = getDb()
    .prepare(
      `INSERT INTO prompts (name, category, mode, source, state_json, prompt_text, favorite, created_at, updated_at)
       VALUES (?, 'image', ?, 'user', ?, ?, 0, ?, ?)`
    )
    .run(body.name.trim(), body.mode, JSON.stringify(body.state), String(body.prompt_text ?? ""), now, now);
  return NextResponse.json(getPrompt(Number(info.lastInsertRowid)), { status: 201 });
}
