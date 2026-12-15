# Card #606: The feature check could not open a browser because Chrome was not installed

Card: https://github.com/danielplan/software-factory-core/issues/606

## Plan and checks

1. `kobble/browser.ts`: `usableBrowser` runs before the MCP server starts.
   Google Chrome on the computer (`chromeInstalled`): nothing changes.
   Otherwise Playwright's Chromium is installed once per process
   (`npx @playwright/mcp@0.0.85 install-browser chromium`, no admin rights) and
   the server starts with `--browser chromium`. A failed install is a
   `TestProblem` in plain words with the command to run by hand.
2. `builder/copy-products.ts`: `browserMissing(turn, needed)` answers
   `blocked` with why. `ownStepTurn` says the turn `needs` a browser when the
   factory started a copy product with a screen; `jobs.ts` (`agent`) does not
   run the turn then. Implement and the other turns still go on without a
   browser, told so (`noScreenshotsSection`).
3. `check-feature` skill (source and the two copies): a failing browser tool
   is "Could not test": `STATUS: blocked`, never `done`.
4. Docs: `docs/reference/features/feature-check.md`.

Tests: `browser-install.test.ts`, `copy-products.test.ts` (`browserMissing`).

## Decisions

- Chromium, not `install-browser chrome`: Chrome's installer needs administrator
  rights (sudo on Linux, a pkg on macOS); Playwright's Chromium is a plain
  download into its cache.
- A computer with Chrome keeps using it (no download, same behaviour).
- "Has a page" = the factory started at least one copy product with a screen
  (`started.length > 0`), so a card in a product without a screen is still
  checked without a browser.
- `jobs.ts` was over the 300-line limit: its options type moved, unchanged, to
  `jobs-options.ts`.
- No migration: the skills are replaced by `upgrade`, nothing a company writes
  changes.

## Result

Not looked at in a browser: there is no screen in this change. The install
itself was checked with `install-browser chromium --dry-run` (it names the
build it would fetch); a real download on a computer without Chrome was not
tried here, which has Chrome.

## Refactor

Reviewed the diff against its callers (`playwrightBrowser`'s other users, the
build line's agent tool, the skills). Structure is fine: the install, the
check and the block each sit in one place and the rest is wiring. One small
fix: an install stopped by its 10-minute limit said "it stopped with code
null"; it now says it took too long. Nothing else worth changing.

Later: a test through `Jobs` that a copy with a screen and no browser ends
blocked needs a copy whose screen really starts.
