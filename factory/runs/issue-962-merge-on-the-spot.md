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
7. Decision 0962, merging.md, build-line.md.

## Reach

- Board card in Review and In progress: the line saying where the merge is (new).
- Card panel: the same line; Merge buttons answer at once.
- Board gallery: not touched. It holds the cards of an exploration's board, not of the Factory board.
- "Waits for the new Kobble": merges count as jobs under way.

## Result

Built as planned; decision 0962.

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

## Feature check, round 2 (25 December): sent back

The three fixes of round 1 hold (their tests read and run). In the running
demo, with the real AI, two small cards (#913, #914) built by the demo's
builder, both changing the README heading:

1. **Merge #913 from its panel, Bolt off:** merged at once, card in Done.
2. **Merge on #914's clash box:** the line said "Bringing in main" for the
   whole 22 seconds while the agent settled; then one question in Review.
   The agent's own question (which heading?) is not on the card.
3. **Merge again, then Stop:** the server said "settling, 1 file" after
   0.9 s, the screen still "Bringing in main" 7 s later. Stop ended it within
   about a second: Review, nothing merged, said on the card.
   ![behind](factory/runs/issue-962-r2-settling.png)
   ![the question](factory/runs/issue-962-r2-stopped.png)

A script of the check to seed merge requests in the demo was blocked by auto
mode, so the demo's builder made them instead.

Later: with Bolt off the board does not mark a new clash (as on main), so
the clash box with Resolve does not appear.

## Fixes after the feature check, round 2

Each test failed before its fix.

1. **The screen follows the merge**: the page's board address now holds each
   card's merge step and which cards ask (`board-address.ts`). The board tells
   the page once more when its questions change, and reads the Review cards'
   questions with Bolt off too. Test: `packages/dashboard/test/board-address.test.ts`.
2. **The agent's question stays on the card**, with its answers, also in the
   build line; the fixed sentence is the fallback. `merge-job.test.ts`.

Seen in the running demo with the real AI (cards #913 to #916, made through
Sprocket): the screen showed "Bringing in main", "Settling 1 file", "Running
all tests" within a second of the server, then Done. A clash the agent settled
merged in 17 seconds. Two contradicting headings asked "Acme Garden or Acme
Tools?" on the board; answered there, **Merge** again merged in 17 seconds.
Pictures: `issue-962-r3-settling.png`, `issue-962-r3-question.png`.

`npm run verify:all` passes: 2589 tests, none failing.

## Feature check, round 3 (25 December)

Both changes of round 2 are in. Demo cards #913, #914, #915 (README heading),
built by the demo's builder; real AI.

### Journeys

1. **Sprocket:** "Merge card #903" (not seen): not pressed. "Merge card #913
   into main now": merged. `card merge 903`: refused with the lines.
2. **Resolve #914, then Merge #915 behind it:** "Settling 1 file", "Merges
   after #914", "Running all tests", then #915 "Bringing in main", "Settling 1
   file". #914 stayed in Review with "I settled the README heading …"; #915
   asked "Acme Tools or Acme garden shop?" with two answers.
   ![queue](factory/runs/issue-962-r4-queue.png)
   ![question](factory/runs/issue-962-r4-question.png)
3. **Answered on the board:** #915 stayed in Review. #914 **Merge** from its
   panel: merged in under a second.
4. **#915 Merge, Stop while settling:** gone after 1.4 s, "Stopped, as you
   asked". **Merge** again, server restarted while settling: it carried on
   and merged, about 23 s after the restart.
5. **German, Italian, English** at 1280 and 390, merge states put into the
   board's answer: the lines and Stop fit.
   ![german](factory/runs/issue-962-r4-de-1280.png)

Network and console: nothing that pointed at this card.

### Fixed while checking

- In a narrow column (German at 1280) the merge line wrapped into three lines
  and split a word: Stop now goes to its own line when there is no room
  (`merging-line.tsx`).

### Later (not this card)

- German at 390 pixels: the Factory page scrolls sideways (406 wide), with or
  without a merge line.
- After a merge by Sprocket or `card merge`, the board marks the next clash
  only at its next reading; with Bolt off it does not mark it (as on main).
- The question box does not say to press **Merge** again; the card's comment
  does.

## Feature check, round 4 (25 December): after main was brought in

Since round 3, main changed how it is brought in: the list of decisions is
written again from the records (#992). The merge tests, `main-merge.test.ts`
and `decisions.test.ts` pass. In the running demo, with the real AI, two new
cards (#913, #914) both changed the README heading and added a decision:

- **Merge #913:** merged at once, Done.
- **Merge #914:** "Bringing in main", "Settling 1 file", "Running all tests",
  Done after 39 s. The list of decisions was settled without the agent and
  holds 0913 and 0914; the agent settled only the README. No console errors.

![settling](factory/runs/issue-962-r5-settling.png)
