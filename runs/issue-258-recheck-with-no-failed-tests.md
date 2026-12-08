# Re-checking after a fix when no failed tests are on record (card #258)

## Request

[Card #258](https://github.com/danielplan/software-factory-core/issues/258)
(two signals): after a red round the factory runs a product's `recheck`
command (Playwright's `--last-failed`). When the saved list of failures is
empty, the tool answers "No tests found" and exits with an error, so the round
stays red although nothing is wrong. Product: Kobble's server. No prototype.

## Plan and checks

- `checksAgain` (`server/src/extensions/factory/builder/checks.ts`) marks a
  check that runs its recheck with `full`, the product's verify command.
- `runChecks`: when such a check fails and its output says "No tests found",
  it runs `full` and uses that result (its command and output in the report).
  Any other failure stays red; a check without a recheck is run once.
- Tests (`server/test/recheck.test.ts`): empty recheck then passing full run
  passes; the full run can still fail; a real failing test stays red and does
  not start the full run; no recheck, no second run.
- Docs: the factory feature page ("Checks after a fix") and the `recheck` line
  in the React, SvelteKit and Expo conventions.

Decisions (cheap to change, decided here):

- **Matching on the output**, `/no tests found/i`, because the tool gives no
  other sign (it exits non-zero like a failure). A product's own recheck script
  can still say it differently; it then stays red as before.
- **No migration:** a company has nothing to change by hand; the kits'
  conventions are rules agents read, not files the core writes.

## Refactor review

Reviewed the diff (`checks.ts`, `recheck.test.ts`, the docs and kit rules)
against the plan and the callers of `checksAgain` and `runChecks`. Both keep
their signatures; `full` is optional, so other callers of `Check` are
untouched. The fallback is a small local branch in `runChecks`, kept there
(one caller, no reuse yet). The test helper `shellAnswering` is local to its
test file. No library covers this (it is a match on a test tool's words).
Nothing worth changing; no new behaviour, no new checks needed.

Later: a recheck whose output says "No tests found" next to a real failure
also runs the full check; harmless (more thorough), left as is.

## Result

Checked by a checker that did not build it. This change has no screen, so
there are no screenshots; it was tried by running the real check code.

**What was built:** after a red round, a product's `recheck` that finds no
tests ("No tests found") is no longer a failure: the factory runs that
product's full `verify` at once and uses its result. A recheck that reports a
real failing test stays red; a product without a recheck is run once.

**How to try it:** `node --experimental-strip-types --test-isolation=none
--test packages/server/test/recheck.test.ts` (8 tests pass). Or, from a
folder whose `package.json` has a `recheck` script that prints "Error: No
tests found" and exits 1, call `checksAgain` then `runChecks` (the real
shell): the result is passed and `verify` ran. With a `recheck` that prints
"1 failed: checkout" and exits 1, the result stays red and `verify` is not run.

**Checked:** the unit tests; the replay above through the real shell (empty
recheck gives a pass, a real failure stays red); the server's type check; the
formatting of the docs and kit rules; the three kits' conventions and the
factory feature page say the same thing as the code.

**Not checked:** Playwright's own wording was not run (it is not installed in
this copy); the match is on the phrase the card quotes, "No tests found".

**Later:** none beyond the builder's note above.

## Knowledge base

Added a lesson to `docs/reference/lessons/working-on-the-core.md`. The
feature page and the kit conventions were brought in line during the build.
