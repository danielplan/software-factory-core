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
