# Wolf Prompt Builder

Internal Wolf Creative tool for building AI prompts by clicking through preset options, plus a library of pre-made and saved prompts. Image Generation is the only live category. Writing & Editing, Video Generation and Video Editing show as "coming soon".

## Who you're working with
Matt is not a developer. Explain decisions in plain language. After completing each task, tell me clearly: what you did, what you created or changed, and what the next step is. If you run into a decision that requires my input, give me two options with your recommendation.

## Stack
- Next.js 15 (App Router) + TypeScript + Tailwind CSS
- SQLite via better-sqlite3, database file at `data/prompts.db` (gitignored)
- No external APIs, no auth. Runs locally for Matt only.

## Running (pm2 only, never `npm run dev`)
- Port: **3014**, pm2 name: **wolf-prompts**
- First start: `npm run build && pm2 start ecosystem.config.js && pm2 save`
- After ANY code change: `npm run build && pm2 restart wolf-prompts`
- Logs: `pm2 logs wolf-prompts --lines 50`
- Stop: `pm2 stop wolf-prompts`
- Run `pm2 save` after any structural pm2 change.

## Key files
- `src/data/image-options.json`: SOURCE OF TRUTH for every section, option group, edit type and the 10 seeded presets. Never hardcode option lists in components. Read from this file.
- `src/lib/db.ts`: database connection, schema, preset seeding
- `src/lib/assemble.ts`: turns builder state into the final prompt text (pure functions, no React)
- `src/lib/types.ts`: shared types (BuilderState, PromptRecord, options types)
- `scripts/check-assembly.ts`: prints all presets assembled, run with `npx tsx scripts/check-assembly.ts`

## Data
One table, `prompts`: id, name, category ('image'), mode ('create' | 'edit'), source ('preset' | 'user'), state_json, prompt_text, favorite (0/1), created_at, updated_at.
Presets are seeded from the JSON on first run only (when no preset rows exist). Presets are read-only. Opening one and saving creates a new 'user' row.

BuilderState: `{ mode, selections: Record<groupId, string[]>, custom: Record<sectionId, string>, editType?, fields?: Record<string, string | string[]>, preserve?: string[] }`

## Builder rules
- Create mode sections run in this order: Subject, Action/Pose, Setting, Style/Medium, Composition, Lighting, Mood/Color, Camera Details, Format, Exclusions.
- Respect `showWhen` (hide a section/group unless the condition is met), `multi`, `max`, `more` (hidden behind a "More options" toggle) and `oneAcrossGroups` (only one pick across all groups in that section).
- Edit mode: ONE edit per prompt. Pick an edit type, show only that type's fields, then the Preserve checklist (defaults from JSON).
- The prompt preview updates live on every click. Output is natural language (not Midjourney syntax).
- Single-select chips toggle off when clicked again.

## Design
Wolf Creative dark-gold look: background `#0d0d0b`, gold accent `#c9a84c`, cards slightly lighter than background, selected chips filled gold with dark text. Clean, spacious, desktop first.

## Conventions
- Small focused components in `src/components/`. API routes in `src/app/api/`.
- Do not rename or restructure `image-options.json` without asking Matt.
- Commit after every phase: `git add . && git commit -m "Phase N: description"`
