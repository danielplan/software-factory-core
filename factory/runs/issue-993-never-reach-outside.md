# #993 Prototypes and trial copies never reach the outside, and any situation is one command away

Card: https://github.com/danielplan/software-factory-core/issues/993 (the agreed plan is on the card).

The pending question of 2026-12-25 is answered by the plan's Testing section: had the try-out failed, the rest would still be finished.

## Done

1. Guard: `packages/server/src/outside/guard.ts` (preload) and `closed-copy.ts` (env; prototype env filter; real-AI file `factory/scratch/real-ai`), wired in `prototypes/command.ts`, `mode-process.ts`, `builder/copy-servers.ts`, `try-it/run.ts`. Test `server/test/closed-copy.test.ts`.
2. Backend starter: `src/outside/`, `src/database/situations.ts` + `situation.controller.ts`, `npm run situation`; kit library row Nodemailer.
3. Try-out (step 2), passed first time.

## Try-out

Four fresh subagents (not the real Bolt), the card's one sentence only. Today's starter: both invented their own mail folder with `PRETEND_EMAIL=1`, needing a setting nothing sets (255 s, 101k tokens, 297 lines; 269 s, 101k, 366 lines). New starter: both used `src/outside/email.ts` (241 s, 92k, 179 lines; 171 s, 84k, 179 lines). One new run built and run: the made-up email read on `/api/outside` (picture), a situation loaded by `npm run situation`, the real product refuses both addresses.

## Traps

- Auto mode refused `docker run` of a throwaway PostgreSQL: not retried. PGlite, in a scratch folder, stood in; a real PostgreSQL server is not proven.
- Nodemailer resolves names itself: the guard remembers them for the refusal.
- Prettier from the root differs from the starter's: check the starter with its own `npm run format:check`.
- `test:file` with many copy test files in one process makes port clashes; each file alone passes.

## Also done

4. `tryIt` for new backends, "You can start with: …" for Build and Try it, the AI switch (check's words, Try it, Doodle's `run_app` `realAi`).
5. The example company (made-up email, "sold out"), the stand-in paragraphs out of the three kits' lessons, docs, decision 0993. Web and phone starters: unchanged, their pretend backends already have the situations.

## Seen with the real Doodle (copy's Kobble, restarted on this code)

- "Email customers a confirmation": built a made-up email without being told to (picture).
- A talking garden coach: switched the real AI on for that copy and asked it a real question (picture).

## Trap

The release build compiles only TypeScript: the guard is `guard.ts`, not `.mjs`.

## Feature check

### Journeys

1. **A starter backend as a real product and as a closed copy.** A scratch copy of the starter with one made-up products table, an order route and a small shop page; PGlite behind a socket as the PostgreSQL server, a local stand-in SMTP server. The real product sent the email to the SMTP server and answered 404 for `/api/outside` and the situation address. The closed copy kept the same order's email on `/api/outside`, `npm run situation -- "sold out"` showed on the page, an unknown name listed the ones there are, and nodemailer and fetch to outside hosts were refused.
2. **The owner's Try it** (`TryIts`, the real start and situation steps; only the copy-making stood in): `normal-day` and `sold-out, real AI` loaded; the second wrote `factory/scratch/real-ai`.
3. **Doodle** in the demo project (X-7): the order email was made up without being asked; the garden coach used the real AI and said so.
4. **Bolt** in the demo project (#916): its first message had "You can start with: everyday, first visit, monthly buyers, sold out." Bolt is off again.
5. **A real `claude`** started by a program in a closed copy, AI not switched on: no answer (stopped after 40 s).

Console: the only errors were the prototype's frame while it restarted.

### Fixed while checking

- `npm run situation` took any 200 answer as loaded: with a page server among the addresses that answers 200 to everything, it said "Loaded" and changed nothing. It now counts only the backend's own answer.

### Later

- `.claude/skills` and `.agents/skills` `check-feature/limited.md` still send the builder to "the kit's lessons" for the stand-in sign-in; that paragraph is gone. These are installed copies, not this repository's source.
- With several backends, `npm run situation` loads the first one that answers.
