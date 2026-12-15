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

## Result (feature check)

**Built:** Kobble lists each setting in `factory.json` it does not know by its
full name (`prototype.situationz`) and warns: a line per name when
`software-factory` starts, an amber notice above every page of the dashboard,
and a paragraph in `docs/reference/factory-json.md`. The factory still starts
and known settings work as before.

**How to try it:** add `"colour": "red"` and `"prototype": {"situationz": []}`
to a project's `factory/factory.json`, start `software-factory`, and read the
`Warning:` lines and the notice at the top of the page. Take them out and
restart: both are gone.

### Journeys

1. **A person wants to know why a setting does nothing (command line).**
   Steps: added `prototype.situationz` and `colour` to the demo project's
   `factory.json`, ran `software-factory` on it. Happened: it printed one
   `Warning: factory.json has "prototype.situationz", which this Kobble does
not know, so it does nothing. Upgrade Kobble (software-factory upgrade), or
check the spelling.` per name, then started normally (no error, not stopped).
2. **A person wants to see it on the page.** Steps: opened Home with the
   server's state saying two unknown settings. Happened: an amber notice above
   Home, "This Kobble does not know 2 settings in factory.json:
   `prototype.situationz`, `colour` do nothing. An upgrade of Kobble or a
   spelling fix may be needed." Singular wording for one name also right.
   Shows on Settings and on the no-page screen too.
   ![the notice](factory/runs/issue-509-warning.png)
3. **A person on a phone.** At 390 px the notice wraps cleanly, no overflow.
   ![on a phone](factory/runs/issue-509-phone.png)
4. **A person fixes the file.** Steps: restored the file, restarted: no
   `Warning:` line; page has no alert.
   ![clean Home](factory/runs/issue-509-clean.png)

Console: the two errors on Home (`<button>` inside `<button>` in Sprocket's
"Ask anything" dock) are there without this branch's changes and not from it.

### Not checked

- The page's notice with a live restarted server: the factory's running demo
  server had read its file before I edited it and I may not start products, so
  I gave the page the state a restarted server returns (`unknownSettings` in
  `/api/state`, whose shape the server tests and the command run above cover)
  by intercepting that one request in the browser. Italian and German wording
  read in the files, not on screen.

### Fixed while checking

Nothing needed.

### Noticed

- Home shows a React console error: `<button>` cannot be a descendant of
  `<button>` (the Sprocket face button inside the "Ask anything" button).
- A running factory does not re-read `factory.json`; the warning appears at the
  next start (as for the other settings).

## Knowledge base

Reference page `docs/reference/factory-json.md` (written with the build); the
design values say how a warning looks (amber `ProblemBox`); a new lessons page,
`lessons/checking-the-core.md`, holds what this run learnt about running the
core's checks. Uncertain: the 'few minutes' for the server tests is a guess
from one run.

## Later

Nothing for the factory core beyond this card: these lessons are about the
core itself.
