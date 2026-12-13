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
