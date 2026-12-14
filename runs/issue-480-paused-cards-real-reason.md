# Paused cards show the real reason on the build page (card #480)

## Request

[Card #480](https://github.com/danielplan/software-factory-core/issues/480):
a paused card says why it paused (Claude's usage limit, GitHub too slow,
GitHub's hourly limit) and when it carries on by itself, and has a
**Carry on now** button that tries again at once, also ending the wait every
card shares.

## First look

The problem is there: the sign and the card's line said "usage limit" for
every pause, and a paused card had no control of its own.

## Plan and checks (order built in)

1. Server: the pause note keeps its reason as a hidden mark beside the time
   (`protocol.ts` `reasonOf`, `usage-limit.ts` `Paused.reason`); the build sign
   and the card panel carry `reason` / `pause`; an old note has none.
   Tests: `usage-limit.test.ts`, `build-sign.test.ts`.
2. Server: `CardControls.carryOn` (`POST /api/work/carry-on`) refuses a card
   that is not paused, writes the owner's word, ends the shared wait
   (`BoardWork.wait`). Tests: `card-controls.test.ts`, `builder-lanes.test.ts`.
3. Page: the reason's words in English, Italian and German (`factory.pause.*`),
   the sign's label and hover, the panel's status line, Carry on now where
   Resume sits. Tests: `sign-look.test.ts`, `card-view.test.ts`.
4. Docs: `stuck-and-paused-cards.md`, `building-status.md`.

## Decisions

- The reason is one mark (`reason usage-limit | github-slow | github-limit`),
  the words stay in the page's translations.
- No migration: an old note has no reason and reads as the neutral line.
- Carry on now replaces Pause on a card that waits for a pause to end (Pause
  has nothing to stop there).
- `BoardWork`'s shared wait moved into `SharedWait` (usage-limit.ts) so the
  control can end it; `CardControls` takes the board's work (`refresh`, `wait`)
  instead of a callback. The card list's view moved to `card-views.ts` to keep
  `board-work.ts` under the size limit (it was over before this card).
- The server's STATUS line for a paused card and the page's note line no
  longer name the usage limit.

## Not done

- No screenshot: a paused card needs a connected board with a real pause note;
  the words and the controls are checked by unit tests only, not in a browser.

## Handoff

Everything in the plan is built; the factory's full verify runs after this.

## Refactor

Reviewed the diff against its callers (sign, panel, controls, route, page).
Two small changes, no new behaviour: the pause reason's list is one schema in
the page (`pauseReasonSchema`) instead of two copies, and a comment in
`card-controls.ts` that had run past the line is wrapped. Left as it is: the
server's `BuildSign.reason` union repeats `PauseReason` (`build-sign-view.ts`
cannot import from an extension without crossing a border). Tests, types, lint
and `knip` pass.

## Result (feature check)

**Could not test the real flow: this is not "holds up".** The demo server has no
board and no stand-in for one (`packages/server/product.json` declares no
`standIns`), so no card could pause for real. The page was checked against
made-up answers instead; the server was checked through its tests only.

### What I did

- Read the card, this run file and the branch's changes.
- Ran the tests near the change: `usage-limit`, `build-sign`, `card-controls`,
  `builder-lanes`, `sign-look` and `card-view`: 46 of 46 pass. `npm run
typecheck`, ESLint and Prettier on what I touched: clean.
- Opened the real page (the copy's own, `/build`) in the browser with the
  board's `/api` answers replaced by made-up ones in the browser (three cards
  in Building, paused for Claude's usage limit, for GitHub too slow, and an old
  pause with no reason; a `carry-on` answer that turns the card to Building).
  This shows the page's words, tooltips and button for real, but not the
  server: the pause note's hidden reason, `POST /api/work/carry-on` and the
  shared wait's end were not run against a running server.

### Journeys

1. **A person wants to see why cards are paused.** Opened Factory with the three
   made-up paused cards. Happened: "Paused: Claude's usage limit is reached ·
   carries on by itself at about 09:00 PM", "Paused: GitHub didn't answer in
   time · …" and, for the card with no reason, "Paused, carries on by itself at
   about 09:00 PM"; the hover sentence says the same reason and time. No new
   console errors (the two there are Sprocket's nested button, not this card's).
   ![the paused cards, wrapped](factory/runs/issue-480-tiles-wrapped.png)
2. **A person wants a paused card to carry on now.** Opened the card, which
   shows the reason line and a dark "Carry on now" where Resume sits, no Pause.
   Clicked it: one `POST /api/work/carry-on` (200), the panel re-read the card
   and showed "Building, session 1 of 3" with Pause again; the board tile of
   that card showed Building after a reload. The button's busy look was not
   caught on screen (the answer came back before the screenshot).
   ![the paused card's panel](factory/runs/issue-480-panel-usage-limit.png)
   ![after Carry on now](factory/runs/issue-480-carry-on-busy.png)
3. **A person wants the old pause to still make sense, on a phone.** Opened the
   card with no reason at 390 px wide: neutral line, Carry on now, nothing
   cut off.
   ![a pause with no reason, phone width](factory/runs/issue-480-phone-old-pause.png)

### Fixed while checking

- The tile's line was cut off at the usual column width ("Paused: Claude's usage
  li…"), so the reason and the time, the point of the card, could not be read
  without hovering. It wraps now (`status-sign.tsx`), the dot stays on the first
  line.
- A comment at the top of `card-controls.ts` still ran past the line (the
  refactor wrapped another one); wrapped.

### Not checked, and why

- Everything on the server against a running one: a pause note written with its
  reason mark, the route, the owner's comment, the shared wait cleared, and the
  limit pausing again with a new time. Covered by the tests above only.
- The same words in Italian and German were read in the locale files, not seen
  on screen (the translations' own test passes).
- The busy look of the button while it is sent.

### What would make it testable

A stand-in board for the demo server (a made-up board with a few cards, one
with a pause note), declared as `standIns` in `packages/server/product.json`.

### Later

- Sprocket's collapsed bar nests a button in a button (two console errors on
  every page); unrelated to this card.

## Stand-in board (the owner's change: "Add a stand-in board to the demo server first")

The demo server now has a stand-in board, so a paused card can be tried for real.

- `packages/server/product.json` declares `standIns` with
  `KOBBLE_STAND_IN_BOARD=1` (switched on only for the feature check).
- `scripts/kobble-demo-server.mjs`, with that setting, runs
  `scripts/kobble-demo-board.ts` on the demo project's copy: it connects the
  real "This computer" board (the home repository, `board.json`, tracker
  `local`) and seeds four cards in In progress, each with a start taken by
  another computer's builder (so no Claude session starts on them) and a pause
  note: Claude's usage limit (3 h), GitHub too slow (1 h), GitHub's hourly
  limit (2 h), and an older pause with no reason (3 h). The notes are written
  with the real `pausedComment`, `markComment` and `withBuilder`.
- No server code changed: the board is the add-on's own, so nothing a company
  uses is different. Test: `packages/server/test/stand-in-board.test.ts`.
- Docs: `docs/reference/features/feature-check.md` no longer says Kobble
  declares no stand-ins.

### Run against the real server (curl, demo server with the stand-in on)

- The four cards' panels carry `pause: { until, reason }` with `usage-limit`,
  `github-slow`, `github-limit` and none; the board's signs (`/api/state`,
  `work.cards[].sign`) carry the same reasons and times.
- `POST /api/work/carry-on` on card 1: 200; the card then has the owner's
  comment "Carry on now: try again at once." and `pause: null`. A second
  press: 409 "#1 is not paused." (the same refusal a card that never paused
  gets).
- Not done: a screenshot of the page against this server. A server cannot be
  kept running between commands in this session, so the page was not opened
  on it; the page was seen in the earlier check on the same answer shapes.
- Not covered by the stand-in: the shared wait (Claude's or GitHub's limit),
  which only a running builder job sets; Carry on now clearing it is in
  `card-controls.test.ts` and `builder-lanes.test.ts`.

## Refactor (after the stand-in board)

Reviewed the stand-in board's seeder (`scripts/kobble-demo-board.ts`) against
the add-on it fills in. One small change, no new behaviour: the seeder reads
the demo company's `factory.json` and only sets the tracker, and takes the
stage names from `STAGE_COLUMNS`, instead of copying both (they would have
drifted from the example company and the add-on). The seeded cards and the
real server's answers are the same as before (test, type check and the curl
run repeated). Nothing else worth changing: the rest of the card's code was
reviewed in the first Refactor.

## Check, second round (after the stand-in board)

### Result: could not test, again

The stand-in board is built (commit `450db764`, declared in
`packages/server/product.json`), but the factory did not switch it on for this
step, so the running demo server still has no board and no card could pause.

- The step's prompt listed no stand-ins under "Your copy's products" (that
  section is written only when a product's stand-ins are running).
- Kobble's server (`http://127.0.0.1:4300`) answers `/api/state` with
  `tracker: "none"`; its demo project has no `factory/board.json`.
- `/build` in the copy's page says "No board is connected yet."
  ![the build page without a board](factory/runs/issue-480-real-board.png)
- I ran the branch's own seeder (`scripts/kobble-demo-board.ts`) on the demo
  project's folder to see whether the running server would pick it up. It ran
  without errors, but the server reads the company only when it starts
  (`tracker` stays `none`), so nothing changed on the page. A server cannot be
  restarted from this session.

Not checked (still): the page against the real server, the hidden reason in the
pause comment as the page reads it, Carry on now through the real route, and
the busy look of the button. What the earlier round saw (mocked answers) and
what the builder ran with curl against the real server stay as written above.

What would make it testable: the factory starting the demo server for the
feature check with the stand-in's setting (`KOBBLE_STAND_IN_BOARD=1`). The
declaration is in place, so the reason it was not applied is on the factory's
side (the step's prompt did not list the stand-in either).

## Check, third round

Not run: this step's prompt again named no address for this copy's server (no "Your copy's products" section). The owner said never to use 4300 or 5173, and a server cannot be started and kept running between commands here, so the page was not opened against a running stand-in board. Nothing changed on the branch; the results above stand.

## The owner's decision

After the check could not reach a running stand-in board in three rounds, the owner
accepted the card as it is (the mocked-page check, the builder's curl run against
the real server, and the tests) and asked for the pull request; the review decides.
A fourth round then reached the copy's page on the stand-in board and saw the real
flow (see "Check, fourth round").

Knowledge base: the docs changed with the code (`stuck-and-paused-cards.md`,
`building-status.md`, `feature-check.md`); no new lesson, because the only trap
(a check that is not given its server's address; the fourth round, given it, worked)
is the factory's, not a kind of product's.

## Refactor (third look, before the pull request)

Looked at the whole card's diff once more against its callers (sign, panel, controls, route, page, stand-in board). Sizes are within the limits (largest touched file: `jobs.ts`, 389 lines; no code line over 300 characters; the one long line is the stand-in's text in `product.json`, which the size check accepts). No duplicated rule, no library to swap in, no code whose callers are gone. No change made. Checks: type check passes; the 48 tests near the change pass.

## Check, fourth round (the real page on the stand-in board)

This time the step's prompt gave the copy's page (`http://127.0.0.1:20199/`), and it
was running against the demo server with the made-up board (four paused cards).

Journeys:

1. **The owner reads why cards paused** (`/build`): the tiles read "Paused: Claude's
   usage limit is reached · carries on by itself at about 06:03 PM", "Paused: GitHub
   didn't answer in time · …", "Paused: GitHub's hourly limit is used up · …", and
   the old pause without a reason "Paused, carries on by itself at about 06:03 PM".
   ![the build page on the made-up board](factory/runs/issue-480-real-build.png)
2. **Open a paused card** (card #1, then #2): the panel carries the same words and
   a dark "Carry on now" button where Resume sits.
   ![a paused card opened](factory/runs/issue-480-real-card.png)
   ![the GitHub-slow card opened](factory/runs/issue-480-real-github-slow.png)
3. **Carry on now** (card #1): one `POST /api/work/carry-on` (200); the panel went to
   "Building, session 1 of 3" with Pause, and the card's history shows the owner's
   comment "Carry on now: try again at once." The other cards kept their own pause.
   ![after Carry on now](factory/runs/issue-480-real-after-carry-on.png)

Console: only the two errors every page has (Sprocket's nested button), nothing new.
Failed requests: none.

Not checked: Italian and German on screen (the browser could not switch the language,
the language route refused a post from the page); I read the keys in both locale files
(`line`, `lineNoReason`, `carryOn`, the tooltips). The busy look of the button (the
answer came back before I could look). A press that finds the limit still reached.

Later (not this card): the tile of card #1 shows "No sign" right after Carry on now,
because the made-up board has no builder sending signs; it is the page's existing
sign, not this card's.
