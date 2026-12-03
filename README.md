# Wolf Prompt Builder

Internal Wolf Creative tool for building AI image prompts by clicking through options, plus a library of pre-made and saved prompts. Runs locally at **http://localhost:3014**.

## Start, stop, restart (pm2 only, never `npm run dev`)

| What | Command |
| --- | --- |
| First start | `npm run build && pm2 start ecosystem.config.js && pm2 save` |
| After ANY code or options change | `npm run build && pm2 restart wolf-prompts` |
| See logs | `pm2 logs wolf-prompts --lines 50` |
| Stop | `pm2 stop wolf-prompts` |

## Adding or changing options

Every option lives in `src/data/image-options.json`. Edit it, then run `npm run build && pm2 restart wolf-prompts`. No code changes needed.

New presets go in the `presets` array. Presets are loaded into the database the first time it is created, so to add one to an existing database, ask Claude Code to insert it.

## Checking the prompt wording

`npx tsx scripts/check-assembly.ts` prints all 10 presets as assembled prompts.

## Your saved prompts

Saved prompts live in `data/prompts.db`. Deleting that file wipes them (the 10 presets are re-created automatically).
