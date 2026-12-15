# Card #577: Sprocket's actions show up only as plain text

Card: https://github.com/danielplan/software-factory-core/issues/577

## Plan (from the card)

Two of Sprocket's actions show as a small card under its words: a signal made
and a card paused. Each says what happened, with an Open button to the signal
or the card; no Undo. Styled like the persona card: icon, title (Signal #212
made, Card 87 paused), a short second line with no dot or separator, Open.
No new service, no extra cost. Prototype A of X-29 (`proto/X-29-a`, one new
file `action-cards.tsx` with made-up data); the build keeps its markup and
classes and replaces the made-up data.

## Plan and checks

- Server: a tool says what it did (`Done.shown` of a hand-off, `Button.shown`),
  Sprocket's talk writes each as a `did` block at the end of its answer.
  Check: `support-tools.test.ts` (parked idea → card under the answer),
  `support-buttons.test.ts` (pause names its card after the press worked,
  none on a refused press, the block's form).
- Dashboard: the `did` block is read like the persona block and drawn as a
  card; Open goes to `/signals/<id>` or `/build?open=<n>`. Check:
  `persona-proposal.test.ts`; words in en/it/de (`support.did.*`).
- Voice does not read the block aloud (`voice.test.ts`).
- Other actions show no card (only the two tools have a `shown`).

## Reach

- Everything that shows Sprocket's answer: `Messages` (support window and the
  setup coach's chat share it); the coach never writes `did` blocks.
- `Talk` is shared by the setup coach and Doodle: only Sprocket sets
  `Talk.finish`, others keep their answer as it is.
- `signalPath` moved to `lib/routes.ts` (with the new `cardPath`) so the core
  chat does not import from the Signals extension; Signals imports it from there.
- `plugInto` takes the reach as one object (lint: at most 5 parameters).

## Decisions

- "A signal made" is `add_exploration` (Sprocket already parks an idea as a
  signal in Signals and says its number); no new tool was added. The second
  line is the idea's title ("a few words").
- The server writes the card, not Sprocket: Sprocket's own block would depend
  on what it chooses to write, the tool knows what happened. The block is part
  of the kept answer text, so it survives a reload of the window.
- The card's words are in the dashboard's catalogue, the block holds only data
  (`kind`, `id` or `number`, `detail`).
- `boardButtons(board)` replaces `BOARD_BUTTONS`: the pause card names the
  card, which needs the board.
- Docs: `docs/reference/features/sprocket-cards.md` (new page: `sprocket.md`
  is at its word limit), linked from `sprocket.md` and the features index.
  The Sprocket guide says the cards come on their own.
- No migration: nothing a company writes changes.

## Done

All of the above is built and committed. Near tests, type check, lint on the
changed files, deadcode (knip), the dashboard borders and the docs check pass.

## Not looked at

Not seen in a browser: no product was running in this session and a session
cannot keep a server running. The markup and classes are the prototype's.
The feature check should ask Sprocket to park an idea and to pause a card
(or fake `GET /api/kobble/support` with a `did` block) and see both cards,
Open reaching `/signals/S-xxxx` and `/build?open=<n>`, in light and dark and
with a long title (the second line is cut to one line).

The server's border check reports five violations in `environment/open.ts`
and `environment/check.ts` (core reaching into extensions); none is in a
file this card touched.

## Refactor review

Followed a card from the tool (`add_exploration`, `pause_card`) through
`Done.shown` / `Button.shown`, `SupportTools.shown`, `SupportTalk.finish` and
the `did` block to `partsOf` and `ActionCard`. One change: `partsOf` built a
throw-away object to tell the two block kinds apart; it now makes the card
or nothing (`orNull`), same behaviour, tests unchanged. Checked and left
alone: the `Talk.finish` field (a field, not a constructor option, since
the constructor was at its complexity limit; only Sprocket sets it), the
split of `boardButtons` into `pauseCard` and the rest (the only button
that needs the board), and the new docs page (the old one is at its word
limit). Nothing else worth changing. Later: `hand-off-toast.tsx` has its own
`/build?open=` address that could use `cardPath` from `lib/routes.ts`.

## Result (feature check)

Checked in the running copy with a real Sprocket (it answered live; no stand-ins
were needed). Both cards show, Open reaches the right page, other actions show
no card. Nothing needed changing.

**How to try it:** open Sprocket (⌘J), ask it to "park the idea … as a signal"
and to "pause card 1". Click Open on each card.

### Journeys

1. **A person wants to park an idea as a signal.** Steps: open Sprocket, ask it
   to park "Export button hidden" as a signal. Happened: its answer, then a
   card "Signal #12 made" / "Export button hidden" with a flag icon and Open.
   No console errors from it, no failed requests.
   ![the signal card](factory/runs/issue-577-signal-card.png)
2. **A person wants to go to the signal.** Steps: click Open on that card.
   Happened: `/signals/S-0012` opened with the new signal selected.
   ![the signal opened](factory/runs/issue-577-signal-open.png)
3. **A person wants to pause a card.** Steps: ask "Please pause card 1" on
   Factory. Happened: the answer, then "Card 1 paused" / "Show the delivery date
   in the basket" with a pause icon and Open. Open went to `/build?open=1`
   with card #1's panel open (Sprocket's window stays open and covers part of
   the panel; it does so on every page).
   ![the pause card](factory/runs/issue-577-pause-card.png)
   ![the card opened](factory/runs/issue-577-pause-open.png)
4. **A person wants nothing odd when Sprocket does not make or pause.** Steps:
   "Pause card 999" (refused: no card), a plain question about personas (no
   card), "Resume card 1" (done, plain words, no card). Happened: no card in
   any of the three.
5. **A person wants the cards to still be there after a reload.** Steps: reload,
   reopen Sprocket. Happened: both cards (#12 and Card 1) still under their
   answers.
6. **A person wants it on a phone, with a long title.** Steps: 390 px wide, ask
   for a signal with a 150-character title. Happened: "Signal #13 made", the
   second line cut to one line with "…" (server keeps at most 60 characters),
   Open stays on the right, nothing runs out of the card.
   ![long title, phone width](factory/runs/issue-577-long-narrow.png)

### Not checked

- Dark look: the page does not follow the system's colour setting here, so I did
  not see it; the card uses the page's colour tokens like the persona card.
- Side by side with prototype A (`proto/X-29-a`) was not done: its markup and
  classes are taken over as the builder wrote; the screens match the card's text
  (icon, title, short second line with no separator, Open, no Undo).
- The Italian and German words were not clicked through (the files carry them).

### Noticed (not this card's)

- Console error on every page: a button inside a button in the closed "Ask
  anything" bar (`SprocketAsk` holding the kobold's face button). Not in this
  branch's diff.

### Fixed while checking

Nothing.
