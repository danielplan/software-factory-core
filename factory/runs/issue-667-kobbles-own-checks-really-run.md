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

| Test | Wrong: | Why |
| --- | --- | --- |
| `no-company.test.ts` (3 files) | the files | the forbidden words were written in run files and a lessons page; reworded. The test is as it was. |
| `kits.test.ts` "the example company's factory" | the test | b3140424 made Orders start with `node pretend-orders.mjs` on purpose. |
| `environment-orders.test.ts` | not found alone | passes on its own (1.5 s); see Result for the whole run. |
| `expert-decides.test.ts`, `expert.test.ts` (6 tests) | the tests | #594 / decision 0091: a turn that changes the prototype and does not write the card gets a turn of its own to bring the plan card up to date (`card-update.ts`, `followsTurn`). Not a fault: the tests did not know it. Doodle's change turn now writes the card (a `plan` call), as its guide asks, so no extra turn comes and the order stays fixed (the Expert's look and the card turn would race for the next scripted reply). |
| `explorations.test.ts`, `kobble.test.ts` (2) | the tests | the example company's Board gallery is `X-6`, so the next id is `X-7`. |
| `home.test.ts` | the test | the same exploration: four are being explored. |

## Reach

- `productSchema` (core): one new optional field, so every project's `product.json` still reads. Read by `checksFor` (builder), `verifyHere` (`software-factory verify`, the push hook) and anything that lists a product's files.
- The sentences: `hand-over.ts`, `merge-on-green.ts`, `pull-requests.ts` (all the words "every check passes").
- Kobble's own factory runs the release it pins (decision 0097): the new field and sentences act in this repository after its next upgrade; until then the pinned release ignores the field (zod drops unknown keys) and runs the server's or page's own `verify`.

## Decisions

- A product's `alsoChecks` names folders (from the project's top) whose change its `verify` command also checks: how the shared packages count. Kobble's server carries it for core, kits, launcher, skills, knowledge-base and the page; the page has no command of its own, so a card that changes the server and the page runs the suite once.
- What runs is told by `scripts/verify-kobble.ts`: the changed files (against the merge base with `origin/main`, plus uncommitted) give the packages that can reach them (by what they import of each other); outside `packages/` something other than docs and run files, or no base to compare with, runs everything.
- The sentences share `builder/no-checks.ts` (`uncheckedReason`): null when a check exists for the change.

## Checks

(Filled in as built.)
