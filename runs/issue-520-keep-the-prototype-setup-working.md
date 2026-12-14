# Keep the prototype setup working (card #520)

## Request

[Card #520](https://github.com/danielplan/software-factory-core/issues/520),
filed by the factory itself (decision 0055): the prototype start command
stopped working with `Error: Cannot find module '…/X-12/a/scripts/make-environment.ts'`.
The setup must start a prototype, name its demo, start over from fresh demo
data, open signed in on every page and show in the board's frame.

## What I found

- `prototype.start`, `prototype.reset` and `prototype.demo` (`examples/acme`)
  are in `factory/factory.json` already; Kobble's page has no sign-in and
  sends no frame rule (card #246 checked that).
- The fault: `scripts/kobble-prototype.mjs` runs from the project's folder
  (`$FACTORY_PROJECT`), in the prototype's copy. Since card 516 it makes the
  demo's environment with the copy's `scripts/make-environment.ts`. A
  version's copy cut on an older main keeps that main's code (X-12/a is cut
  at 794f9b30, before that script existed), so the newer start asked for a
  file its copy never had.
- Reproduced in a stand-in copy of old main: the start stopped with the card's
  exact error.

## Done

- The start makes the environment with the copy's `make-environment.ts` when
  it has one, and the older way (copy the copy's `examples/acme`, no signals,
  `git init`) when it has not.
- Test first, seen failing with the card's error:
  `packages/server/test/prototype-start-copies.test.ts` (a copy made of
  stand-ins for the server and Vite, with and without the script).
- Tried for real: the start in a worktree of old main (794f9b30) made the
  demo and printed `FACTORY_URL=…`; the start in this copy still does.
- Docs: the lessons page `test-where-parts-meet.md`.

## Not done

Nothing in the plan is left. No screen changed, so no screenshots. Start over
(`prototype.reset`) runs the same command: every start makes a fresh
environment, so it already remakes the data from the demo.

## Learnings

- A command the project keeps runs in copies of any age: it may use only what
  every copy has, or must fall back when a file is missing. Written in the
  lessons page.

## Refactor review

Reviewed the diff against its purpose and its caller (the factory runs
`prototype.start` and `prototype.reset`, both this script, in a copy of any
age). The fallback repeats the older way of making the demo on purpose: that
copy's server expects that shape, and the lessons page names the exception.
One small change: `demo()` now only chooses between `madeBy` (the copy's
`make-environment.ts`) and `madeTheOlderWay`, so each way reads on its own.
No library covers this. Behaviour unchanged; the two start tests pass.
