# Card #594: Prototype changes made in the chat reach the builder

Card: https://github.com/danielplan/software-factory-core/issues/594

## Plan and checks

1. **Every turn keeps the copies' changes** (`explorations/keeping.ts`,
   `finishing.ts`): a turn's end commits and pushes every prototype copy that
   holds changes, not only the ones Doodle started this turn. Before, only
   prototypes in the `building` map (started by the `prototype` tool this turn)
   were kept, so a chat turn that edited a copy it already knew was never
   committed. Check: `prototype-changes-kept.test.ts` (first test).
2. **A hand-off keeps first** (`ExplorationPrototypes.keepAll`): commit what is
   left, push; a push that fails stops the hand-off with a plain line. Check:
   same file (second test).
3. **A copy with changes is never removed** (`removeIdeaCopies`, now async and
   returning the copies it left). Check: same file (third test).
4. **The card follows** (`card-update.ts`): the card is rewritten at every
   hand-off (after keeping), and in a turn that changed the prototype when
   Doodle did not write the card itself.
5. Guides and docs say it.

## Reach

- `removeIdeaCopies` users: `ExplorationPrototypes.removeAll` (hand-off, drop,
  the settle on page read) and `tidyCopies` (finished explorations).
- `Makers.finish` now answers the keys of the prototypes kept.
- `finishTurn` users: `ExplorationPrototypes.finish` (every turn's end, and
  `pickUpCutOff` after a restart).

## Done

- Steps 1–5 are built and tested (`prototype-changes-kept`,
  `card-follows-prototype`, `card-update`, `copy-uncommitted` tests pass; the
  prototype and exploration tests around them pass: 245 of 246).
- Docs: decision 0091, the explorations and prototype-versions feature pages,
  the coach guide (`exploration-coach.md`) and `card-update.md`.
- Lint's `max-lines` made two moves: `start-plan.ts` (what a start is about,
  out of `ExplorationPrototypes.start`) and `followsTurn` in `card-update.ts`.

## Traps

- `explorations.test.ts` "people agree, choose, add pictures and remove their
  own" fails on main too (X-7 instead of X-6): not this card's.
- `npm run check:borders:server` has 5 violations in `environment/` on main
  too: not this card's.
- Decision numbers: the code once cited 0052 (Sieve) for this; it is 0091.

## Refactor review

Reviewed the whole diff against main: `keeping.ts`, `finishing.ts`,
`card-update.ts`, `hand-off-now.ts`, `prototypes.ts`, `start-plan.ts`,
`copies.ts` and the core's `changedFiles` / `Workspace.uncommitted()`, with
their callers (`ExplorationPrototypes.finish`, `keepAll`, `removeAll`, the
talk's `turnOver`, `pickUpCutOff`). Nothing was changed: no behaviour is
duplicated, the keeping has one place (`keeping.ts`) used by the turn's end
and the hand-off, and the card writing has one place (`cardUpdater`) used by
both the hand-off and the turn. No library covers any of it (git calls
through the core's own `Workspace`).

Later (optional, not needed now):
- The core has two ways in to the same check: `changedFiles(folder)` (used by
  `removeIdeaCopies`, which only has a folder) and `Workspace.uncommitted()`.
  Both are one line apart; if a third caller appears, keep only one.
- `explorations.md` and `exploration-coach.md` are past the size limits (they
  did not grow); splitting them by question would help parallel work.

## Result (feature check)

### Feature check limited

Reason: the hand-off rewrites the card with a live AI (Doodle) and keeping pushes to a real git remote; the demo has no stand-in for either, and clicking "Hand off" in the demo would change its data. The server side was checked through its tests instead. Not tried by hand (how the owner tries each):

- A chat turn that changes a prototype: in an exploration with a prototype, ask Doodle for a change, then `git log proto/X-n-a` on origin shows a new pushed commit and the card's lines follow.
- Hand-off with an uncommitted change in the prototype's copy: edit a file in the copy, press "Hand off", check the branch holds it and `handoff.md` has the newer card lines.
- A refused push at hand-off: the hand-off stops with the plain line "The hand-off stopped. Prototype … could not be kept …".

### What was built
Every turn's end commits and pushes every prototype copy with changes; a hand-off keeps first, then rewrites the card, then hands off; a copy with uncommitted changes is never removed; the card is rewritten in a turn that changed the prototype when Doodle did not write it. No new screens.

### Journeys
1. **A person wants to open an exploration and its plan card.** Steps: Explorations, "The basket is empty…" (X-1), the board loads, press Plan. Happened: board, chat, Plan card all show as before; no console errors, all `/api` requests 200. (The two hydration errors on Home, a button in a button in Sprocket's closed bar, are on code this branch does not touch.)
   ![the exploration](factory/runs/issue-594-exploration.png)
   ![the plan card](factory/runs/issue-594-plan-card.png)
2. **A person wants a chat change kept on the branch / a hand-off to keep first and rewrite the card / a copy with changes not to be removed.** Not clicked (limited, above). Run instead: `prototype-changes-kept`, `card-follows-prototype`, `card-update`, `copy-uncommitted`, `prototype-copies` tests: 13 of 13 pass, covering each line of the card's Testing section (turn commit + push, hand-off keeps first and stops with a plain line on refusal, card written in the turn, card rewritten at every hand-off before anything is handed off, copy not removed while uncommitted).

Screens in reach (the exploration board, Plan card) were looked at; nothing changed there (no dashboard files changed). Not compared with main (no dashboard change). `check:docs-follow` passes.

### Fixed while checking
Nothing.

### Later
- `changedFiles` and `Workspace.uncommitted()` do the same check (the builder noted it).

## Record learnings

Lessons: two bullets in `docs/reference/lessons/running-prototypes.md` (a copy
changes in any turn; `removeIdeaCopies` is async). Decision 0091 and the
feature page `prototype-changes-kept.md` were written in the build.

Later, for the factory core: nothing company-specific here; the lessons above
are general.
