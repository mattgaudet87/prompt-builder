// Two storage back-ends behind one async API:
//  - DATABASE_URL set (Vercel): hosted Postgres (Neon)
//  - otherwise (local pm2): SQLite file at data/prompts.db
import fs from "fs";
import path from "path";
import options from "@/data/image-options.json";
import { assemble } from "./assemble";
import type { BuilderState, ImageOptions, Mode, PromptRecord } from "./types";

type Filter = { mode?: string; source?: string };
type NewPrompt = { name: string; mode: Mode; state: unknown; prompt_text: string };
type Patch = { name?: string; state?: unknown; prompt_text?: string; favorite?: boolean };
type Preset = ImageOptions["presets"][number];

const PRESETS = (options as unknown as ImageOptions).presets;
const PG_URL = process.env.DATABASE_URL || process.env.POSTGRES_URL;

function presetState(p: Preset): BuilderState {
  return p.mode === "edit"
    ? { mode: "edit", editType: p.editType, fields: p.fields ?? {}, preserve: p.preserve ?? [], selections: {}, custom: {} }
    : { mode: "create", selections: p.selections ?? {}, custom: p.custom ?? {} };
}

function orderBy(f: Filter) {
  return f.source === "preset" ? "id ASC" : "favorite DESC, created_at DESC, id DESC";
}
function cleanFilter(f: Filter) {
  const where: string[] = [];
  const args: string[] = [];
  if (f.mode === "create" || f.mode === "edit") { args.push(f.mode); where.push(`mode = ?`); }
  if (f.source === "preset" || f.source === "user") { args.push(f.source); where.push(`source = ?`); }
  return { where, args };
}

interface Store {
  list(f: Filter): Promise<PromptRecord[]>;
  get(id: number): Promise<PromptRecord | undefined>;
  create(p: NewPrompt): Promise<PromptRecord>;
  update(id: number, p: Patch): Promise<PromptRecord | undefined>;
  remove(id: number): Promise<void>;
}

/* ---------------- SQLite (local) ---------------- */

async function sqliteStore(): Promise<Store> {
  const Database = (await import("better-sqlite3")).default;
  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, "prompts.db"));
  db.pragma("journal_mode = WAL");
  db.exec(`CREATE TABLE IF NOT EXISTS prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'image',
    mode TEXT NOT NULL, source TEXT NOT NULL, state_json TEXT NOT NULL, prompt_text TEXT NOT NULL DEFAULT '',
    favorite INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);

  // Presets: the JSON file is the source of truth. Insert missing, refresh changed.
  const now = new Date().toISOString();
  const existing = new Map(
    (db.prepare("SELECT id, name, state_json, prompt_text FROM prompts WHERE source='preset'").all() as PromptRecord[]).map((r) => [r.name, r])
  );
  const ins = db.prepare(`INSERT INTO prompts (name, category, mode, source, state_json, prompt_text, favorite, created_at, updated_at) VALUES (?, 'image', ?, 'preset', ?, ?, 0, ?, ?)`);
  const upd = db.prepare("UPDATE prompts SET state_json=?, prompt_text=?, updated_at=? WHERE id=?");
  db.transaction(() => {
    for (const p of PRESETS) {
      const st = presetState(p), sj = JSON.stringify(st), text = assemble(st), row = existing.get(p.name);
      if (!row) ins.run(p.name, p.mode, sj, text, now, now);
      else if (row.state_json !== sj || row.prompt_text !== text) upd.run(sj, text, now, row.id);
    }
  })();

  const get = (id: number) => db.prepare("SELECT * FROM prompts WHERE id = ?").get(id) as PromptRecord | undefined;
  return {
    async list(f) {
      const { where, args } = cleanFilter(f);
      return db.prepare(`SELECT * FROM prompts ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY ${orderBy(f)}`).all(...args) as PromptRecord[];
    },
    async get(id) { return get(id); },
    async create(p) {
      const t = new Date().toISOString();
      const r = db.prepare(`INSERT INTO prompts (name, category, mode, source, state_json, prompt_text, favorite, created_at, updated_at) VALUES (?, 'image', ?, 'user', ?, ?, 0, ?, ?)`)
        .run(p.name, p.mode, JSON.stringify(p.state), p.prompt_text, t, t);
      return get(Number(r.lastInsertRowid))!;
    },
    async update(id, p) {
      const sets: string[] = [], args: (string | number)[] = [];
      if (p.name !== undefined) { sets.push("name = ?"); args.push(p.name); }
      if (p.state !== undefined) { sets.push("state_json = ?"); args.push(JSON.stringify(p.state)); }
      if (p.prompt_text !== undefined) { sets.push("prompt_text = ?"); args.push(p.prompt_text); }
      if (p.favorite !== undefined) { sets.push("favorite = ?"); args.push(p.favorite ? 1 : 0); }
      sets.push("updated_at = ?"); args.push(new Date().toISOString());
      db.prepare(`UPDATE prompts SET ${sets.join(", ")} WHERE id = ?`).run(...args, id);
      return get(id);
    },
    async remove(id) { db.prepare("DELETE FROM prompts WHERE id = ?").run(id); },
  };
}

/* ---------------- Postgres (hosted) ---------------- */

async function pgStore(url: string): Promise<Store> {
  const { neon } = await import("@neondatabase/serverless");
  const sql = neon(url);
  const q = (text: string, params: unknown[] = []) => sql.query(text, params) as unknown as Promise<PromptRecord[]>;

  await q(`CREATE TABLE IF NOT EXISTS prompts (
    id SERIAL PRIMARY KEY, name TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'image',
    mode TEXT NOT NULL, source TEXT NOT NULL, state_json TEXT NOT NULL, prompt_text TEXT NOT NULL DEFAULT '',
    favorite INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`);

  const now = new Date().toISOString();
  const rows = await q("SELECT id, name, state_json, prompt_text FROM prompts WHERE source='preset'");
  const existing = new Map(rows.map((r) => [r.name, r]));
  for (const p of PRESETS) {
    const st = presetState(p), sj = JSON.stringify(st), text = assemble(st), row = existing.get(p.name);
    if (!row)
      await q(`INSERT INTO prompts (name, category, mode, source, state_json, prompt_text, favorite, created_at, updated_at) VALUES ($1,'image',$2,'preset',$3,$4,0,$5,$5)`, [p.name, p.mode, sj, text, now]);
    else if (row.state_json !== sj || row.prompt_text !== text)
      await q("UPDATE prompts SET state_json=$1, prompt_text=$2, updated_at=$3 WHERE id=$4", [sj, text, now, row.id]);
  }

  return {
    async list(f) {
      const { where, args } = cleanFilter(f);
      let i = 0;
      const w = where.map((c) => c.replace("?", `$${++i}`));
      return q(`SELECT * FROM prompts ${w.length ? "WHERE " + w.join(" AND ") : ""} ORDER BY ${orderBy(f)}`, args);
    },
    async get(id) { return (await q("SELECT * FROM prompts WHERE id = $1", [id]))[0]; },
    async create(p) {
      const t = new Date().toISOString();
      return (await q(`INSERT INTO prompts (name, category, mode, source, state_json, prompt_text, favorite, created_at, updated_at) VALUES ($1,'image',$2,'user',$3,$4,0,$5,$5) RETURNING *`, [p.name, p.mode, JSON.stringify(p.state), p.prompt_text, t]))[0];
    },
    async update(id, p) {
      const sets: string[] = [], args: unknown[] = [];
      const add = (col: string, v: unknown) => { args.push(v); sets.push(`${col} = $${args.length}`); };
      if (p.name !== undefined) add("name", p.name);
      if (p.state !== undefined) add("state_json", JSON.stringify(p.state));
      if (p.prompt_text !== undefined) add("prompt_text", p.prompt_text);
      if (p.favorite !== undefined) add("favorite", p.favorite ? 1 : 0);
      add("updated_at", new Date().toISOString());
      args.push(id);
      return (await q(`UPDATE prompts SET ${sets.join(", ")} WHERE id = $${args.length} RETURNING *`, args))[0];
    },
    async remove(id) { await q("DELETE FROM prompts WHERE id = $1", [id]); },
  };
}

/* ---------------- shared entry points ---------------- */

const g = globalThis as unknown as { __wolfStore?: Promise<Store> };
function store(): Promise<Store> {
  if (!g.__wolfStore) {
    g.__wolfStore = (PG_URL ? pgStore(PG_URL) : sqliteStore()).catch((e) => {
      g.__wolfStore = undefined; // retry on next request
      throw e;
    });
  }
  return g.__wolfStore;
}

export const listPrompts = async (f: Filter) => (await store()).list(f);
export const getPrompt = async (id: number) => (await store()).get(id);
export const createPrompt = async (p: NewPrompt) => (await store()).create(p);
export const updatePrompt = async (id: number, p: Patch) => (await store()).update(id, p);
export const deletePrompt = async (id: number) => (await store()).remove(id);
