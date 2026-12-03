import Database from "better-sqlite3";
import path from "path";
import { assemble } from "../src/lib/assemble";

const db = new Database(path.join(process.cwd(), "data", "prompts.db"), { readonly: true });
const rows = db.prepare("SELECT name, mode, state_json FROM prompts WHERE source='preset' ORDER BY id").all() as {
  name: string; mode: string; state_json: string;
}[];
for (const r of rows) {
  console.log(`\n=== ${r.name} (${r.mode}) ===`);
  console.log(assemble(JSON.parse(r.state_json)));
}
