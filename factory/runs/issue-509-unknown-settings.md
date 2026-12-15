# Card #509: Settings for demo situations and reset are silently ignored by the installed core

Card: https://github.com/danielplan/software-factory-core/issues/509

## Plan (from the card)

`readCompany` drops every key of factory.json it does not know, without a
word. List them by full name and warn; the factory still starts and the
known settings work as before. The reference page says so.

## Done

- `readCompany` (core) returns `unknown`: the names in the file the schema
  dropped (`prototype.situationz`), found by comparing what was written with
  what the schema kept. `Factory.unknownSettings` carries them.
- Server: `State.unknownSettings`, `StartedFactory.unknownSettings`, and
  `software-factory` prints a `Warning:` line per name at start.
- Dashboard: an amber notice above the page (`ProblemBox warning`) with
  words in en/it/de (`shell.unknownSettings`). A warning, not a problem:
  `problems` would stop a headless start.
- Docs: `docs/reference/factory-json.md`.
- Tests: `company-situations.test.ts` (listing), `embedded-start.test.ts`
  (start says it, state has it, no problem, nothing said once removed).

## Not done / left

No migration: nothing a company has to change by hand. Arrays of objects
report the key without an index.

## Checked

tsc, prettier, knip, depcruise, docs-follow, core (207), dashboard (286) and
server (1085) tests pass. The example company's factory test expected an old
start command for Orders (changed in b3140424); fixed in passing. Not looked
at in the browser by me (the factory's check-feature does).

## Noticed

`eslint` finds `packages/server/src/extensions/factory/builder/jobs.ts` at
301 lines (limit 300), not from this card. `npm test` as a whole runs longer
than ten minutes here; run it in parts.

## Refactor review

Reviewed the diff against the card and its callers: `readCompany` (its other
callers read `"company" in read`, so the added `unknown` field is harmless),
`Factory.unknownSettings` (set only by `loadFactory`; `assembleFactory` gives
`[]`), the state, `startFactory`'s result, the command's warning lines, and
the dashboard notice. The key-diff is one small local function; no library
does it better (zod's `strict` would refuse the file, not warn). The notices
already sit in their own component after the builder's complexity fix. Nothing
worth changing; no wider recommendations.
