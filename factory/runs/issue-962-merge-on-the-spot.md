# #962 Merge does it on the spot

Card: https://github.com/danielplan/software-factory-core/issues/962

## Request

Merge (button, `card merge`, Sprocket) brings main in, settles a clash, runs all tests and merges, without the card going back to To do. The agreed plan is on the card.

## Plan and checks

1. A merge line made of the existing steps: sync with main, resolve-conflicts, all tests (one round of fix-checks), merge. Resolve: the same without merge. Test: the line.
2. A merge queue, one at a time, kept on disk, outside "Cards at once", the builder switch and the hold; a restart waits for it. Stop until the merge. Tests: each case of the card's "Testing".
3. Routes: merge (at once when the branch holds main and its tests passed on it), resolve, stop. Older Kobble's asks are still read.
4. The auto-merge at the end of a build hands to the same queue when main moved.
5. `software-factory card merge`, Sprocket, the factory and resolve-conflicts skills.
6. The board: where the card is, Stop, Resolve; en, de, it; the Board gallery.
7. Decision 0116, merging.md, build-line.md.

## Reach

- Board card in Review and In progress: the line saying where the merge is (new).
- Card panel: the same line; Merge buttons answer at once.
- Board gallery: not touched. It holds the cards of an exploration's board, not of the Factory board.
- "Waits for the new Kobble": merges count as jobs under way.

## Result

Built as planned; decision 0116.

- A merge with a small clash (one line in one file, a real agent, a throwaway
  project whose tests take no time): 17 seconds, 16 of them the agent. In a
  real project the tests come on top.
- Tests: `merge-job.test.ts`, `merge-job-stop.test.ts` (stop and restart at
  each step, a second computer), `card-merge-command.test.ts`, and the changed
  merge tests.
- Seen on the demo board at 1440 and 390 pixels in English, Italian and
  German, with the merge state put into the board's answer in the browser:
  the demo's cards have no pull request to merge.
- Not tried: a real merge through GitHub.
- Kept from a stopped merge: what was committed; a half-settled clash is not.
- Another computer is refused the merge, but its board shows no merging line.

Pictures: `issue-962-board-en.png`, `-phone-it.png`, `-phone-de.png`,
`-panel-phone.png`.

## Feature check, round 1 (25 December): sent back

### Journeys

1. **Merge pressed while a Resolve runs** (throwaway server test, fake agent
   and code host): the card stayed in Review, nothing merged, nothing said.
2. **A card that merges by itself, main moved** (same kind of test): merged.
   Stop right as it was handed over: the card was built on again and merged.
   Stop during its tests, and a clash that cannot be settled: Review.
3. **The board at phone width**, merge states put into the board's answer in
   the browser: the lines, Stop, Resolve and Merge fit.
   ![phone](factory/runs/issue-962-check-phone-en.png)

## Fixes after the feature check, round 1

Each test failed before its fix.

1. **Stop on a card that merges by itself** now holds, running or waiting in
   line: a stopped job is kept, marked stopped, until it took the card to
   Review (also after a restart). A merge that stops on an error moves it to
   Review too. A card another computer took over stays as it is: it is theirs.
   Tests: `merge-job-handoff.test.ts` (also the hand-off itself),
   `merge-queue.test.ts`.
2. **Merge pressed while a Resolve runs**: once the Resolve got through, the
   job runs again as a merge, without testing the same code twice. A Resolve
   that stops on a question stays at that question. `merge-job.test.ts`.
3. **Not proven** is asked before anything else, also for a card already in
   line. `merge-button.test.ts`.

`npm run verify:all` passes: 2585 tests, none failing. Nothing on screen
changed.
