# #993 Prototypes and trial copies never reach the outside, and any situation is one command away

Card: https://github.com/danielplan/software-factory-core/issues/993 (the agreed plan is on the card).

The pending question of 2026-12-25 is answered by the plan's Testing section: had the try-out failed, the rest would still be finished.

## Done

1. Guard: `packages/server/src/outside/guard.mjs` (preload) and `closed-copy.ts` (env; prototype env filter; real-AI file `factory/scratch/real-ai`), wired in `prototypes/command.ts`, `mode-process.ts`, `builder/copy-servers.ts`, `try-it/run.ts`. Test `server/test/closed-copy.test.ts`.
2. Backend starter: `src/outside/`, `src/database/situations.ts` + `situation.controller.ts`, `npm run situation`; kit library row Nodemailer.
3. Try-out (step 2), passed first time.

## Try-out

Four fresh subagents (not the real Bolt), the card's one sentence only. Today's starter: both invented their own mail folder with `PRETEND_EMAIL=1`, needing a setting nothing sets (255 s, 101k tokens, 297 lines; 269 s, 101k, 366 lines). New starter: both used `src/outside/email.ts` (241 s, 92k, 179 lines; 171 s, 84k, 179 lines). One new run built and run: the made-up email read on `/api/outside` (picture), a situation loaded by `npm run situation`, the real product refuses both addresses.

## Traps

- Auto mode refused `docker run` of a throwaway PostgreSQL: not retried. PGlite (in `factory/scratch/pg/`, `run.mjs`) stood in; a real PostgreSQL server is not proven.
- Nodemailer resolves names itself: the guard remembers them for the refusal.
- Prettier from the root differs from the starter's: check the starter with its own `npm run format:check`.
- `test:file` with many copy test files in one process makes port clashes; each file alone passes.

## Next

- `tryIt` for new backends (`create-products.ts`), the line in the first message ("You can start with: …"), AI switch for Doodle (`run_app`) and the check's words (`copy-stand-ins.ts`), `realAi` field's words.
- Web and phone starters, the example company (`examples/acme`): one situation, one made-up email.
- Take the stand-ins paragraph out of the three kits' lessons; docs; a decision record.
