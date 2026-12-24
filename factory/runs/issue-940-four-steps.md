# Four steps: build, all tests, try it, merge (card #940)

Card: <https://github.com/danielplan/software-factory-core/issues/940>. The agreed plan is on the card.

## Plan and checks

- The line: take, sync, check-main, Build (`implement`), All tests (`checks`), Try it (`check-feature`), pull request, proven, Merge. `flow-steps.ts`.
- What is kept with a card's run: `builder/kept.ts` (tested code, what Build said, where Try it looked).
- Unreliable tests: `builder/unreliable.ts`, `commands.testFile`.
- Team lines: retired names load and are taken out by the 0.16.6 upgrade.
- Decision 0114; the build line's page is `docs/reference/features/build-line.md`.

Choices made while building:

- Open the pull request also asks whether this code was tested, so a fix made while trying is never pushed or left in Review untested.
- The root `verify:all` runs the tests last: a check after a failed test never ran.

## Reach

The "How it builds" map and its History (older runs keep the names of Refactor and Record learnings), the stage line on a card, the team's lines, the upgrade, every skill that names the order.

## Time compared with the 8 cards of 24 December

Not measured: no real card has gone through the new line yet. Those cards spent about 12% of the time building, 45% on tests, their waiting and the check of main, and 34% trying out. To compare, take the step times of the first cards after the upgrade from How it builds, History. Part of any gain in the test share comes from cards #883 (no check of main after the merge) and #939 (tests side by side).

## Screenshots

The map with everything in view: `issue-940-map-en.png`, `issue-940-map-de.png`, `issue-940-map-it.png`, and at phone width `issue-940-map-phone.png` (it pans).
