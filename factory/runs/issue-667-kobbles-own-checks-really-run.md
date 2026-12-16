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
