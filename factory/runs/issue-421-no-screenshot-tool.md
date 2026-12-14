# Card #421: The feature check had no ready way to take screenshots, and the improvised one hung

Card: https://github.com/danielplan/software-factory-core/issues/421

## Plan (from the card)

When a turn's browser does not start: try it once more; if it still does not
start, tell the agent plainly (no screenshots this turn, describe in words,
build no screenshot tool), say in the Result that screenshots are missing and
why, and let the card's activity say why. With a working browser nothing changes.

## Result (check-feature)

**Built:** `turnBrowser` tries the turn's browser twice (2 s between), and
returns either a browser or "none, and why". `withScreenshots` always adds a
section before the answer: the screenshots section with a browser, a "No
screenshots this turn" section without one (also for a factory with no browser
at all). The activity line reads "No browser this turn, after a second try: …".
The check-feature guide (`journeys.md`, in the skills package and both agent
copies) and `docs/reference/features/feature-check.md` say what to do without a
browser.

**How to try it:** make the factory's browser fail to start (for example an
`options.browser` that rejects) and start a feature check: the prompt carries
"No screenshots this turn" and the card's activity the reason.

### Journeys

The feature is the factory's own prompt and has no screen; it was checked
through its tests and the code, plus one look at the product with a working
browser.

1. **A person wants a feature check with a browser that works.** Steps: this
   very check ran with a browser; its prompt had the "Your screenshots"
   section, and the browser took a screenshot to the run's folder. Happened:
   unchanged from before; `withScreenshots` with a browser gives the screenshots
   section and no "No screenshots" text (test passes). No failed requests.
   ![The page, with a working browser](factory/runs/issue-421-page-still-works.png)
2. **A browser that fails once.** Not clicked: covered by the test "a browser
   that does not start is tried once more…" (second try succeeds, no activity
   line, a browser is returned).
3. **A browser that fails twice.** Not clicked: covered by the tests "a browser
   that fails twice…" (two tries, no browser, one activity line with the reason)
   and "a turn without a browser is told…" (the section forbids scripts, tests
   and temporary files for screenshots, asks for words, asks to say so in the
   Result, and sits before "## Your answer"). A real agent turn without a
   browser was **not** run: that needs the factory's builder with a broken
   browser, which my copy does not have, so how a real agent behaves with this
   wording is not tried live.

`copy-products.test.ts`: 13 pass. `tsc --noEmit` in `packages/server`: clean.
The skills copies in `.claude`, `.agents` and `packages/skills` are identical.

### Fixed while checking

Nothing.

### Later

- The Home page logs a React console error on load: `<button>` nested in a
  `<button>` (hydration warning) in the Home blocks. Not from this branch.

## Record learnings

Knowledge base: the feature page (`docs/reference/features/feature-check.md`)
already says what a turn without a browser is told; the lesson went to
`docs/reference/lessons/browser-tools-for-agents.md` (a turn without its
browser improvised a screenshot tool). Not seen live with a real agent.
Suggestion for the factory core: none, this is the core's own lesson.
