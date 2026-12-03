import { NextRequest, NextResponse } from "next/server";
import { deletePrompt, getPrompt, updatePrompt } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function load(ctx: Ctx) {
  const id = Number((await ctx.params).id);
  return Number.isInteger(id) && id > 0 ? getPrompt(id) : undefined;
}

export async function GET(_req: NextRequest, ctx: Ctx) {
  const row = await load(ctx);
  return row ? NextResponse.json(row) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

export async function PATCH(req: NextRequest, ctx: Ctx) {
  const row = await load(ctx);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.source === "preset") return NextResponse.json({ error: "Presets are read-only" }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const patch: Parameters<typeof updatePrompt>[1] = {};
  if (typeof b.name === "string" && b.name.trim()) patch.name = b.name.trim().slice(0, 200);
  if (b.state && typeof b.state === "object") patch.state = b.state;
  if (typeof b.prompt_text === "string") patch.prompt_text = b.prompt_text.slice(0, 20000);
  if (b.favorite !== undefined) patch.favorite = !!b.favorite;
  if (!Object.keys(patch).length) return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  return NextResponse.json(await updatePrompt(row.id, patch));
}

export async function DELETE(_req: NextRequest, ctx: Ctx) {
  const row = await load(ctx);
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.source === "preset") return NextResponse.json({ error: "Presets are read-only" }, { status: 403 });
  await deletePrompt(row.id);
  return NextResponse.json({ ok: true });
}
