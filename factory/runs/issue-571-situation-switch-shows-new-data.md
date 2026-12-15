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

## Result (feature check)

**Built:** picking a situation on a prototype's frame starts the shared world
again at the old version + 1 and counts the switch (`situations.switches`);
the board loads every open prototype frame again when the count grows.

**How to try it:** open an exploration with a prototype and more than one
situation (the demo project's "The basket is empty…", prototype B). Pick
"A first visit" on the frame, then "An everyday evening", then the same one
again: each pick loads the frame's page again within a second and the
world's version rises (2, 3, 4).

### Journeys

1. **A person wants to see another situation's data in a running prototype.**
   Steps: Explorations, open X-1, wait for prototype B to run, tag its iframe,
   click "A first visit". Happened: the iframe was a new element, the page
   was fetched again (`GET :59011/` and its modules after
   `POST /api/kobble/explorations/situation`), world `first-visit` v2, page
   `current: first-visit`, `switches: 1`. No console error.
   ![prototype B after a pick](factory/runs/issue-571-after-switch.png)
2. **A person goes back to the first situation (unchanged data).** Steps:
   click "An everyday evening". Happened: world `everyday` v3 (not 1), frame
   loaded again, `switches: 2`.
3. **A person picks the situation that is already on.** Steps: click "An
   everyday evening" again. Happened: v4, frame loaded again, `switches: 3`
   (a pick always starts fresh, as the card says).
4. **A person opens the frame bigger and closes it.** Steps: Bigger, look,
   reload the page. Happened: the panel shows the page, the board is back
   after a reload with the situation still the one picked.
   ![bigger panel](factory/runs/issue-571-bigger.png)

### Not checked

- **Visible data change in the frame:** the demo prototype B is the stock
  starter app ("No items yet"); it never reads the world, so no different data
  can show on screen (the card's own drawn case "page doesn't read the world").
  What I saw is the reload and the world's version and data (via the API),
  and the server tests (`situation-switch.test.ts`: polling prototype gets
  the other data) cover the rest.
- **Own demo (`prototype.situations`):** the demo project has no product
  with situations of its own, so I did not click it; only its server test
  (switch runs the reset command, told the situation) was run, and passes.
- **A switch while the Bigger panel is open:** the panel has no switch of its
  own and a hand-made POST is refused (403), so I could not trigger one; the
  panel's frames use the same key as the board's.

### Fixed while checking

Nothing.

### Later

- The console shows an existing React warning ("button cannot be a
  descendant of button", Sprocket's dock on Home); not from this card.

## Learnings

Two lessons written in `docs/reference/lessons/running-prototypes.md`: a
polled version cannot show a restart that keeps it (and the push that fixes
it), and a world's times move with the clock in tests.

## Later

Suggestion for the factory core (already core): the kits' pretend backends
(React web app, Expo) refresh only when the world's version changes; with the
version counting up they now do on a switch, but a prototype whose page does
not read the world at all (own data in code) has nothing to refresh: the
board's frame reload covers it only for the page, not for state held in code.
