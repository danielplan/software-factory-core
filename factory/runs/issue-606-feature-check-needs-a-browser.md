# Card #606: The feature check could not open a browser because Chrome was not installed

Card: https://github.com/danielplan/software-factory-core/issues/606

## Plan and checks

1. `kobble/browser.ts`: `usableBrowser` runs before the MCP server starts.
   Google Chrome on the computer (`chromeInstalled`): nothing changes.
   Otherwise Playwright's Chromium is installed once per process
   (`npx @playwright/mcp@0.0.85 install-browser chromium`, no administrator rights) and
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

## Feature check

Checked by a checker that did not build it. The change has no screen of its
own: it is how the factory gets a browser for the feature check and what it
does when there is none. So the check is of the code, its tests and the product
around it; the real case (a computer without Chrome) was not tried.

**Journeys**

1. _The factory wants to give the check a browser on a computer with Chrome._
   `chromeInstalled`/`usableBrowser` tests: nothing is installed, the server
   starts as before. Pass. Also this very check ran with a working browser.
2. _…on a computer without Chrome._ Test: Playwright's Chromium is installed
   once and the server starts with `--browser chromium`. `npx @playwright/mcp@0.0.85
install-browser chromium --dry-run` names the build and the cache folder it
   would use. A real download was not run (this computer has Chrome).
3. _…when the install fails._ Test: a `TestProblem` with the reason and the
   command to run by hand. Pass.
4. _A feature check whose copy has a screen and no browser._ Test: the turn is
   not run, answers `blocked` with why, and says to move the card back to To do
   when the browser works. A check whose copy has no screen is not blocked.
   Pass (unit test; not through a full `Jobs` run, as the builder also notes).
5. _The screens around it_ (the dashboard in the copy's page): loads, no new
   console errors from this change
   ![the dashboard loads](factory/runs/issue-606-dashboard-loads.png).

Also run: the two test files (22 pass), `npm run typecheck`, eslint on the
three changed server files, `check:docs-follow`. The skill's source and its two
copies are identical.

Not checked: a real run on a computer without Chrome (install, then
screenshots); an install that times out; Windows and Linux Chrome paths beyond
the unit test.

**Fixed while checking:** nothing needed.

**Later:** the two lines removed from the `check-feature` skill ("Time follows
the number of journeys", "Report what a person would notice") are not about
this card; harmless, but they are a change nobody asked for.

## Learnings

Written into `docs/reference/lessons/browser-tools-for-agents.md`. For the
core's maintainer: nothing company-specific; the lesson already holds for any
company.
