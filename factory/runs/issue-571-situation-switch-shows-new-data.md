# Card #571: Situation switch shows no new data

Card: https://github.com/danielplan/software-factory-core/issues/571

## Plan (from the card)

Switching a situation starts the shared world again at version 1; an open
prototype reloads only when the version changes, so on an unchanged world it
kept its old data. Fix: the version keeps counting up across a start, and the
factory tells the board to load every open prototype frame again on a switch
(a push, as the own-demo path already does). Polling stays for changes made on
other devices. Own demo: the reset runs and the board shows the page again
when it is up, the frame shows the situation picked (`run.situation`).

## Done

- `ExplorationWorlds.start` (worlds.ts) saves the new world at the old
  version + 1 (never back to 1); this also holds for `reset` and a persona's
  start. New `switchTo` (the team's pick) starts the world and counts the
  switch; `switches(id)` is kept in memory (a restart reloads the board anyway).
- `situations.switches` on the exploration page (situation-route.ts, views.ts,
  dashboard schema). The prototype node gives it through `SwitchContext`
  (switch-reload.ts); the board's frames (`LiveScreen`, the Bigger panel's two
  frames) take it as the iframe `key`, so a higher number loads the page again.
- Own demo: already correct (`switchTo` of prototype mode restarts the run, the
  card remounts the frame when it is up; the frame shows `run.situation`); no
  change needed.
- Docs: `docs/reference/features/prototypes.md`. No migration: nothing a
  company writes changes.

## Checked

Tests: `situation-switch.test.ts` (new: switch twice on an unchanged world,
version 3, 4, 5, Doodle's removed row gone, `switches` 1, 2, 3, a refused
switch changes nothing), `worlds.test.ts` (reset: version 3, not 1),
`situation-view.test.ts` (type only). All dashboard tests, near server tests,
tsc, eslint on the changed files, knip, dashboard borders, docs check pass.

## Not looked at

Not seen in a browser: the frame remount is a `key` on the iframe, covered
only by types, not by a DOM test (the dashboard tests have no DOM library).
The feature check should pick a situation twice and see the prototype show the
other data without a reload.

## Refactor review

Followed the change from the pick (`situation-route.ts`) through
`ExplorationWorlds.switchTo` to the page's `situations.switches` and the frame
keys. One finding, fixed: Doodle's `change_world` with a situation
(`world-tools.ts`) also starts the world from a situation, but used `start`,
so the board was not told; it now uses `switchTo` (test in `worlds.test.ts`).
The world's reset route and a persona's start keep `start`: they are not a
pick, and a polling prototype sees their new version. Nothing else to change:
the context + `key` is the smallest way to remount a frame, and the three
frames share `useFrameKey`.
