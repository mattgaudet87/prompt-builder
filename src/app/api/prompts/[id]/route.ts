import { NextRequest, NextResponse } from "next/server";
import { getDb, getPrompt } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function load(ctx: Ctx) {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) ? getPrompt(id) : undefined;
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const row = await load(ctx);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(row);
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const row = await load(ctx);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.source === "preset") return NextResponse.json({ error: "Presets are read-only" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const sets: string[] = [];
  const args: (string | number)[] = [];
  if (typeof body.name === "string" && body.name.trim()) { sets.push("name = ?"); args.push(body.name.trim()); }
  if (body.state !== undefined) { sets.push("state_json = ?"); args.push(JSON.stringify(body.state)); }
  if (typeof body.prompt_text === "string") { sets.push("prompt_text = ?"); args.push(body.prompt_text); }
  if (body.favorite !== undefined) { sets.push("favorite = ?"); args.push(body.favorite ? 1 : 0); }
  if (!sets.length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  sets.push("updated_at = ?"); args.push(new Date().toISOString());
  getDb().prepare(`UPDATE prompts SET ${sets.join(", ")} WHERE id = ?`).run(...args, row.id);
  return NextResponse.json(getPrompt(row.id));
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const row = await load(ctx);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.source === "preset") return NextResponse.json({ error: "Presets are read-only" }, { status: 403 });
  getDb().prepare("DELETE FROM prompts WHERE id = ?").run(row.id);
  return NextResponse.json({ ok: true });
}
