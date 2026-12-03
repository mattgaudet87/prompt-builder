import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import options from "@/data/image-options.json";
import type { BuilderState, ImageOptions, PromptRecord } from "./types";
import { assemble } from "./assemble";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "prompts.db");

const globalForDb = globalThis as unknown as { __wolfDb?: Database.Database };

function open(): Database.Database {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS prompts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'image',
      mode TEXT NOT NULL,
      source TEXT NOT NULL,
      state_json TEXT NOT NULL,
      prompt_text TEXT NOT NULL DEFAULT '',
      favorite INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  seedPresets(db);
  return db;
}

function seedPresets(db: Database.Database) {
  const { n } = db
    .prepare("SELECT COUNT(*) AS n FROM prompts WHERE source = 'preset'")
    .get() as { n: number };
  const now = new Date().toISOString();
  if (n === 0) {
    const insert = db.prepare(
      `INSERT INTO prompts (name, category, mode, source, state_json, prompt_text, favorite, created_at, updated_at)
       VALUES (?, 'image', ?, 'preset', ?, '', 0, ?, ?)`
    );
    const tx = db.transaction(() => {
      for (const p of (options as unknown as ImageOptions).presets) {
        const state: BuilderState =
          p.mode === "edit"
            ? {
                mode: "edit",
                editType: p.editType,
                fields: p.fields ?? {},
                preserve: p.preserve ?? [],
                selections: {},
                custom: {},
              }
            : { mode: "create", selections: p.selections ?? {}, custom: p.custom ?? {} };
        insert.run(p.name, p.mode, JSON.stringify(state), now, now);
      }
    });
    tx();
  }
  // Fill in prompt text for any preset that doesn't have it yet.
  const empty = db
    .prepare("SELECT id, state_json FROM prompts WHERE source = 'preset' AND prompt_text = ''")
    .all() as { id: number; state_json: string }[];
  const upd = db.prepare("UPDATE prompts SET prompt_text = ? WHERE id = ?");
  for (const r of empty) upd.run(assemble(JSON.parse(r.state_json)), r.id);
}

export function getDb(): Database.Database {
  if (!globalForDb.__wolfDb) globalForDb.__wolfDb = open();
  return globalForDb.__wolfDb;
}

export function listPrompts(filter: { mode?: string; source?: string }): PromptRecord[] {
  const where: string[] = [];
  const args: string[] = [];
  if (filter.mode === "create" || filter.mode === "edit") {
    where.push("mode = ?");
    args.push(filter.mode);
  }
  if (filter.source === "preset" || filter.source === "user") {
    where.push("source = ?");
    args.push(filter.source);
  }
  const sql = `SELECT * FROM prompts ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY ${filter.source === "preset" ? "id ASC" : "favorite DESC, created_at DESC, id DESC"}`;
  return getDb().prepare(sql).all(...args) as PromptRecord[];
}

export function getPrompt(id: number): PromptRecord | undefined {
  return getDb().prepare("SELECT * FROM prompts WHERE id = ?").get(id) as PromptRecord | undefined;
}
