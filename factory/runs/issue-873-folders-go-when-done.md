# Folders go when their card or exploration is done, never with work still needed

Card: https://github.com/danielplan/software-factory-core/issues/873 (agreed
plan on the card, 2026-12-23).

## Plan and checks

1. One function takes a card's folder with what is beside it and the check of
   main: `builder/card-folders.ts`, used by `card-copies.ts`.
2. Merged or closed cards lose everything (prototype folder too), after saving:
   `builder/finished-cards.ts`; `-data` stays while the card is open.
3. Stuck cards keep their folder; idle folders are emptied of packages and
   build output.
4. Hub: the same for closed projects (`builder/closed-project.ts`).
5. Explorations: push before a copy goes; unused copies only with commits on
   the code host.
6. Decision 0113 and the pages.

Checks: `card-folders.test.ts`, `prototype-copies.test.ts`,
`copy-upkeep.test.ts`, `prototype-changes-kept.test.ts`,
`tidy-projects.test.ts`, all with real git.

## Reach

Board reading (`board-work.ts` calls `settle`), the hub's tidying, Drop and
Hand off of an exploration, the prototypes' upkeep, saved work. No screen
changes: what is kept is said in the server's log, as before.

## Later

- An older Kobble's `build-demo…` folders beside `build` still stay.
- The sweep of merged copies does not check for unpushed commits; the branch
  stays on the computer.
- `docs/decisions/index.md` clashed with main (every decision adds a row): a
  candidate to split. The card's decision moved from 0110 to 0113.
- `docs/reference/features/index.md` is at its word limit, so
  `folder-cleanup.md` is linked from `build-copies.md` only.

## After bringing main in (2026-12-24)

Type check, lint, unused code, copy-paste, server module borders, format,
docs-follow, the size and docs checks, and the test files near the change
pass. The full verify is the factory's.

## Refactor (2026-12-24)

Reviewed the diff and its callers (board reading, hub tidying, Drop and Hand
off, upkeep). The card folder's name (`cardCopyName`, now in
`card-folders.ts`) and "does the project have an origin" (`hasOrigin` in
`copy-changes.ts`) are each written once. No behaviour changed; type check,
lint, unused code, copy-paste, module borders and 66 tests nearby pass.

Later: a finished card whose folder has to stay is tried again, with a fetch,
at every board reading.
