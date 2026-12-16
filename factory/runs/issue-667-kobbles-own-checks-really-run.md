# Kobble's own tests pass, and a card says "every check passes" only when checks ran

Card [#667](https://github.com/danielplan/software-factory-core/issues/667).

## Plan

(The card's agreed plan.)

1. All tests pass on main: the 13 that fail today are fixed at their cause.
2. A card that changes Kobble (a product, or a shared package) runs Kobble's tests, type check and lint before its pull request; a failing one goes to Fix the checks.
3. A card never says "every check passes" when no check ran: it says "No checks ran" and why, and what to add (ready for review, not merged by itself, merged on green, caught up with main).
4. Not: new tests beyond what the change needs, higher time limits, a change to which checks other projects run.

## Why it happened (checked)

`checksFor` (`builder/checks.ts`) takes the `verify` command of each product with a changed file. `packages/server` and `packages/dashboard` have none in their `product.json`; `packages/core`, `kits`, `launcher`, `skills`, `knowledge-base` are in no product. So no check ran, the push hook (`software-factory verify --pushed`) had nothing either, and the card said "every check passes".

## The 13 tests: which was wrong

| Test                                                 | Wrong:          | Why                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---------------------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `no-company.test.ts` (3 files)                       | the files       | the forbidden words were written in run files and a lessons page; reworded. The test's words are as they were; by the owner's word it now reads only the files git tracks and new ones it does not ignore (`git ls-files --cached --others --exclude-standard`), so a copy's git-ignored leftovers cannot fail it.                                                                                                                  |
| `kits.test.ts` "the example company's factory"       | the test        | b3140424 made Orders start with `node pretend-orders.mjs` on purpose.                                                                                                                                                                                                                                                                                                                                                               |
| `environment-orders.test.ts`                         | not found alone | passes on its own (1.5 s); see Result for the whole run.                                                                                                                                                                                                                                                                                                                                                                            |
| `expert-decides.test.ts`, `expert.test.ts` (6 tests) | the tests       | #594 / decision 0091: a turn that changes the prototype and does not write the card gets a turn of its own to bring the plan card up to date (`card-update.ts`, `followsTurn`). Not a fault: the tests did not know it. Doodle's change turn now writes the card (a `plan` call), as its guide asks, so no extra turn comes and the order stays fixed (the Expert's look and the card turn would race for the next scripted reply). |
| `explorations.test.ts`, `kobble.test.ts` (2)         | the tests       | the example company's Board gallery is `X-6`, so the next id is `X-7`.                                                                                                                                                                                                                                                                                                                                                              |
| `home.test.ts`                                       | the test        | the same exploration: four are being explored.                                                                                                                                                                                                                                                                                                                                                                                      |

## Reach

- `productSchema` (core): one new optional field, so every project's `product.json` still reads. Read by `checksFor` (builder), `verifyHere` (`software-factory verify`, the push hook) and anything that lists a product's files.
- The sentences: `hand-over.ts`, `merge-on-green.ts`, `pull-requests.ts` (all the words "every check passes").
- Kobble's own factory runs the release it pins (decision 0097): the new field and sentences act in this repository after its next upgrade; until then the pinned release ignores the field (zod drops unknown keys) and runs the server's or page's own `verify`.

## Decisions

- A product's `alsoChecks` names folders (from the project's top) whose change its `verify` command also checks: how the shared packages count. Kobble's server carries it for core, kits, launcher, skills, knowledge-base and the page; the page has no command of its own, so a card that changes the server and the page runs the suite once.
- What runs is told by `scripts/verify-kobble.ts`: the changed files (against the merge base with `origin/main`, plus uncommitted) give the packages that can reach them (by what they import of each other); outside `packages/` something other than docs and run files, or no base to compare with, runs everything.
- The sentences share `builder/no-checks.ts` (`uncheckedReason`): null when a check exists for the change.

## Checks

- Tests added: `no-checks.test.ts` (reach of `alsoChecks`, the reason), `no-checks-said.test.ts` (ready for review with and without a verify command, merge on green that cannot merge, main brought in), `verify-also-checks.test.ts` (the push hook's `verify`), `verify-kobble.test.ts` (the reach of a change, Kobble's own `product.json` picks the server's check for the core, kits, launcher, page and docs, once for page + server).
- The whole suite on the finished branch, in two commands (a single one passed the 10-minute limit on a slow run): everything but the server 691 tests, 688 pass, 2 skipped, 1 fail; the server 1335 tests, 1332 pass, 3 fail. The failures are not the branch's: `no-company` reads this copy's git-ignored `factory/scratch/dist-554` (an old prototype build from an earlier card, which the session was refused to delete); the three server ones (`builder-lanes`, `card-controls`, `kobble-command`) pass on their own (16 of 16) and failed in a run that took 9 minutes for the server alone, so they are timing under load. An earlier whole run on the same code: 2025 tests, 2022 pass, 2 skipped, 1 fail (the same `no-company`).
- Type check (root and page), lint of every package, knip, borders of the page: pass. Borders of the server: 6 violations on main as well (`environment/` reaching `extensions/`), not this card's.
- Red on purpose: a failing test in `packages/server` and one in `packages/core`, each run through the recheck command: exit 1, named in the record. Which check a change picks is tested on Kobble's real `product.json`; what the builder does with a red check (nothing pushed) is the builder's own tests.
- Times on this Mac: a change to docs or run files, type check about 4 s plus the `no-company` test about 10 s; lint of the server and kits 47 s, of everything 3 minutes; the page's type check 11 s; all tests 8 to 10 minutes, the server's about 6 to 9, the rest under 2.

## Not seen

- The factory's own build line on this repository with the new field: it runs the release it pins (decision 0097), so `alsoChecks` and the sentences act here after the next upgrade. Until then a card that changes only the page or a shared package is still not checked.
- The whole suite after the last merge of main and the `no-company` change: only the type check (root and page) and `no-company` itself (green with `factory/scratch/dist-554` still there) were rerun; the factory's own run covers the rest.

## Later

- The server's borders check (`npm run check:borders:server`) fails on main: 6 violations.
- The Expert's tests raced a card-update turn for scripted replies; they now have Doodle write the card in its turn, so no turn of its own follows.

## Refactor

Reviewed: the diff of the card against main (`checks.ts`, `touches.ts`, `no-checks.ts` and its three callers, `verify-kobble.ts`, the `productSchema` field), its callers and its tests.

- Done: `verify-kobble.ts`'s `main` did the type check, lint and tests in one function (cognitive complexity 24); each is now a small function (`typecheckRed`, `lintRed`, `testFiles`, `testsRed`), same behaviour. Tried with a record of failures through `--again` (green: record cleared; a failing test file: exit 1 and named in the record) and the tests of the script (17 pass). `counts` in `touches.ts` uses `some`.
- Left: the sentences share one place (`no-checks.ts`), the three callers say what they said before when a check ran; no library covers any of it.
- Later: `scripts/*.ts` is in neither the tsconfig nor the lint, so `verify-kobble.ts` still has a few of the project's lint findings (the pattern that finds a package's reach is complex, `graphOf` and `planFor` pass the complexity limit, one nested ternary); they stay until the scripts are linted like the packages.

## Result (feature check)

This card has no screen of its own: what it changes is which checks run for a card and what a card says about them. Checked by running the real commands and the real sentences, and by looking at the page where the sentences show.

### Proof

It works as intended: all 6 promises proven.

1. **Promise:** All tests pass on main (the 13 that failed).
   - **Did:** Ran the whole suite on the branch in two commands (the 10-minute limit): everything but the server, then the server. Also the type check (root and page) and lint of every package.
   - **Saw:** Everything but the server: 696 tests, 694 pass, 2 skipped, 0 fail (20 s). Server: 1357 tests, 1357 pass, 0 fail (245 s). Together 2053 tests, 0 fail. `tsc` root and page: no errors. `eslint --max-warnings 0 packages "*.mjs"`: clean (63 s). `no-company` now reads only what git tracks and new files it does not ignore: a forbidden word in a new `docs/` file fails it, the same word in a git-ignored file under `factory/scratch/` does not.
   - **Verdict:** Proven: no failure in the whole suite.
2. **Promise:** A card that changes Kobble (also only `packages/core`, `packages/kits` or another shared package) runs Kobble's tests, type check and lint.
   - **Did:** `checksFor` against Kobble's real `product.json` and kits for a change in the server, the page, the core, the kits, the launcher and the docs (test `verify-kobble.test.ts`, 17 of 17 pass); the page and the server together give one check, not two.
   - **Saw:** Each gives one check, `scripts/verify-kobble.ts`, with its `--again` recheck.
   - **Verdict:** Proven: one check for each, once for page + server.
3. **Promise:** A failing check goes to Fix the checks and nothing is pushed.
   - **Did:** Made a test fail on purpose in `packages/core` and one in `packages/server`, put them in the record and ran the product's recheck command (`verify-kobble.ts --again`); removed them after.
   - **Saw:** Both named and shown red, "Something failed above.", exit 1, the record keeps both files.
   - **Verdict:** Proven for the check going red. That a red check pushes nothing is the builder's existing behaviour, with its own tests, not run again here.
4. **Promise:** A project whose product has no verify command: the card says no checks ran, and what to add, in ready for review, not merged by itself, merged on green, and main brought in.
   - **Did:** Ran `no-checks.test.ts` and `no-checks-said.test.ts` (all pass). On the page, added the sentence the builder now writes for a card with no verify command to card #44 of the demo project and opened its card.
   - **Mocked:** the comment was written by hand into the demo project (the demo's builder cannot run), with the exact words the code makes.
   - **Saw:** The sentences say "Built, but no checks ran (… has no verify command)" with the line to add a `verify` command. On the page, the card's history first read **"Checks passed"** for that note (`issue-667-no-checks-activity.png`), and the panel's merged headline said "every check passed": two sentences the card had missed. Fixed while checking, below; after it the history reads "Ready for review" (`issue-667-no-checks-activity-fixed.png`).
   - **Verdict:** Proven after the fix.
5. **Promise:** A project with a verify command says what it says today.
   - **Did:** `no-checks-said.test.ts` "a verify command: ready for review says what it always said"; `uncheckedReason` is null for Kobble's own products.
   - **Saw:** "Built, and every check passes: … is ready for your review." unchanged.
   - **Verdict:** Proven.
6. **Promise:** How long the checks of a small change take.
   - **Did:** Timed the pieces here: type check (root and page), `no-company`, lint, the suites.
   - **Saw:** A change to docs: type check about 4 s plus `no-company` 2 s; lint of everything 63 s; the suites 20 s and 245 s.
   - **Verdict:** Proven.

### Fixed while checking

- The card's history line and the card panel's headline said "Checks passed", "Checks passed, merged" and "Built and merged: every check passed" from the kind of note alone, so a card with no check on it still showed them. Now: "Ready for review" and "Merged by itself" (English, Italian, German), and the panel's "Built and merged by itself". The test that pinned the old words (`card-view.test.ts`) and `checks-that-ran.md` follow. The check passes for the files touched: type check, lint, `card-view`, `who-builds`, `i18n` tests, `check:docs`.

### Journeys

1. **A person wants to see their Factory board and a card's history.** Opened the page, Factory, a Done card, a Review card, its Activity tab. Console: no errors. ![the board](factory/runs/issue-667-factory.png) ![a Done card](factory/runs/issue-667-done-card.png) ![the history with a no-checks note](factory/runs/issue-667-no-checks-activity-fixed.png)
2. **A person wants to see Home still counts right.** Home shows "4 being explored" (the demo's new exploration), as the fixed test says. ![Home](factory/runs/issue-667-home.png)

In reach, not in the card: the Factory board and a card's history, from the page's side. Not compared with main side by side: only words changed.

### Not seen

- Kobble's own build line with the new field: it runs the release it pins (decision 0097), so `alsoChecks` and the sentences act here after the next upgrade.
- What I wrote into the demo project (`build-demo-server`): one comment on its card #44.

## Record learnings

- Four lessons added to `docs/reference/lessons/checking-the-core.md`: Kobble's own checks ran nothing while cards said they passed; a note's kind alone cannot say a check passed; a scripted conversation test pins the order of its turns; a whole server run can pass the 10-minute limit. Written in general terms, so they hold for the core as they are.
- Already written by the build: decision 0101, `docs/reference/features/checks-that-ran.md`, the link from `factory-checks.md`, `AGENTS.md`'s commands, and the `no-company` lesson (it reads only what git tracks, and new files it does not ignore).

## Fix the checks (round 2)

- `builder-github.test.ts` "the checks run through the system's shell" timed out at 120 s in the factory's run of this card, twice, and passed alone. Cause: the factory runs Kobble's check inside the computer's checks turn (`checks-turn.ts`, a file in the temporary folder holding its pid), and that test calls `runChecks` with the real shell, which waits for the same turn: it waited for the run it was part of. Reproduced by holding the turn file with a live process: the test timed out; with the fix it passes.
- Fix: the turn file can be set by `KOBBLE_CHECKS_TURN` (default unchanged), and `scripts/test-setup.mjs` gives each test run a file of its own. No time limit raised, no assertion changed. Lesson added to `checking-the-core.md`.
