# Card #458: An unfinished hand-off whose cards reach To do another way still offers Hand off again

Card: https://github.com/danielplan/software-factory-core/issues/458

## Plan (from the card)

When the cards of an unfinished hand-off all reach To do or further (or are
closed) some other way, the exploration counts as handed off. Hand off again
never rewrites or closes a card In progress, in Review or Done; it names it.

## Done

- `explorations/hand-off-seen.ts`: `settleExplorations` (looks at the board
  when the exploration page or list is read, for explorations with remembered
  `partCards`, skipping one whose hand-off runs, and any board problem),
  `settleOnBoard` (status handed-off, `work` the first card, `handoff.md`, the
  "not finished" mark off each card; its prototypes removed by the caller),
  `alreadyHandedOff` (the same, asked first by `handOff`: writes nothing,
  returns `already` and `leftAlone`).
- `hand-off-cards.ts`: a remembered card the builder has (`doing`, `review`,
  `done`, or closed) is not written again nor given the unfinished mark;
  `replacedLeftovers` does not close such a card: it is forgotten as a part,
  its unfinished mark taken off, and returned. A closed card that lost its
  hand-off marks is still taken as "replaced halfway", not as built.
- `HandedOff.leftAlone` / `already`, worded for Doodle in `hand-off-result.ts`.
- Routes: `GET /api/kobble/exploration(s)` look at the board first (async).
- Docs: `docs/reference/features/explorations.md`.
- Test: `packages/server/test/hand-off-on-board.test.ts`.

## Decisions

- A single remembered card in To do whose hand-off failed before its owner
  check also reads as handed off (the plan says To do counts).
- The dashboard needs no change: its "Hand off again" follows the status.
- The button's answer for the all-past-Backlog retry is a success naming the
  cards (the page then shows handed off); only Doodle reads that text.

## Checked

New test file (7 tests), the explorations and hand-off server tests (98
pass), tsc, eslint, prettier, knip, jscpd, check-size. Full verify is the
factory's.

## Later

`npm run check:borders:server` reports five `server-core-not-to-extensions`
violations in `environment/` (not touched here).

## Refactor review

Reviewed the diff against the card and its callers (page and list routes,
`handOff`, split, `replacedLeftovers`). Two small changes: `LeftAlone` moved
into `hand-off-result.ts` (it was an import cycle with `hand-off-seen.ts`),
and two helpers only used in `hand-off-seen.ts` are no longer exported.
No new behaviour; tests (55), tsc, eslint and knip pass. Nothing else worth
splitting: each new function has one caller and one job.

## Feature check (round 1)

Tried in the running product (Kobble's demo server and page). The factory's demo
project has no exploration with a failed hand-off, so I made the state by
writing the cards and `partCards` into the demo project's files (the only way:
no screen makes a half-done hand-off); every step after that was clicked in the
page. The AI service was not needed on these paths (the hand-off wrote one card
with the plain summary).

### Journeys

1. **A person moved all of an unfinished hand-off's cards to To do by hand.**
   Steps: three cards of X-3 put in To do in the board's files, open
   Explorations. Happened: X-3 moved to "handed off" by itself, `handoff.md`
   written, the "not finished" mark off each card, work = first card. Same
   again for X-2 (one card in Backlog, one in To do: still "Hand off again";
   then the Backlog card moved to To do and the page reloaded: header "Handed
   off as #94", no Hand off button, the board shown as after a hand-off).
   ![X-2 after its cards reached To do](factory/runs/issue-458-x2-settled.png)
2. **A hand-off that really stopped part-way still offers Hand off again.**
   X-1 (card #96 In progress, #97 Backlog): page says "The last hand-off did
   not finish…", "Hand off again" is on.
   ![X-1 unfinished](factory/runs/issue-458-x1-before.png)
3. **Hand off again with a card In progress.** Pressed it on X-1. Happened:
   #96 (In progress) kept its text and lost the unfinished mark; #97 (Backlog,
   not wanted any more as the plan is one card) was closed as replaced; X-1
   became handed off with #96 as its card. No failed requests. **Problem**: the
   toast read "Card #96 is in To do" although #96 is In progress (see change 1).
   ![the toast](factory/runs/issue-458-x1-result.png)
4. **The page is open while the cards move on, then Hand off again is
   pressed.** X-1 made unfinished again, page open, #96 → In progress and #97 →
   To do in the files, pressed the button. Happened: the page had already seen
   the exploration settled, the button answered 409 ("handed-off already", the
   existing refusal, nothing written), the page went back to the list with the
   same wrong toast.
   ![after the stale press](factory/runs/issue-458-x1-stale.png)

The console has only the nested-button hydration error in Sprocket's dock
(`SprocketAsk`, not touched by this branch). The server tests of the branch
(`hand-off-on-board.test.ts`, 7) pass. Not clicked: the `already` answer of the
button (a press that arrives before the page has seen the settled state): only
by test; Doodle's wording of `leftAlone` (Doodle's chat needs the AI service).

### Change list

1. **The toast after a hand-off says "Card #N is in To do" for a card that is In
   progress, in Review or Done.** Where: `packages/dashboard/src/extensions/explorations/hand-off-toast.tsx`
   (`handedToast` in the three `explore.json`, shown by `toastAnswer` on the
   button's answer and by `toastHandedOff` when the page sees the exploration
   closed). Evidence: journeys 3 and 4: card #96 In progress, toast "Card #96 is
   in To do". The card asks that Hand off again "says which card is already
   being built"; on the button the person only gets this toast (the run file's
   "the dashboard needs no change" holds for the status, not for this words).
   Suggest: the button's answer already carries `leftAlone` (number and stage),
   so say "Card #N is already being built; it was left as it is" when the
   answer's first card is in it; for the page-seen path (no answer) use words
   that do not name a stage ("Handed off as card #N"), or give the toast the
   stage. Three languages, and `docs/reference/features/quiet-hand-off.md`
   (it says the toast reads "Card #N is in To do").

## Change list, round 1 made

1. The toast now says where the card is: **Card #N is in To do** after a
   hand-off just made; **Card #N is already being built; it was left as it
   is** when the answer's `leftAlone` names the first card at a stage past To
   do; **Handed off as card #N** when the page only saw the exploration closed
   (the card may have moved on). `hand-off-toast.tsx` (`toastHandedOff(number,
   t, where)`), `handedToastBuilding` and `handedToastSeen` in the three
   `explore.json`, `docs/reference/features/quiet-hand-off.md`. Checked: tsc,
   eslint, `i18n.test.ts`, knip, docs check. Not looked at in the browser again
   (a words change on a toast; the earlier journeys 3 and 4 show its places).

## Refactor review (round 2)

Looked again at what the change list added: `hand-off-toast.tsx` (one wording
helper, one caller of each branch, the answer type matches the server's
`LeftAlone`) and its words in three languages. Nothing worth changing; no
code touched.

## Feature check (round 2): Result

Checked again in the running product (Kobble's demo server and page) by a
checker that did not build it. The change list of round 1 is made. No screen
makes a half-done hand-off, so I wrote the cards and `partCards` into the demo
project's files; every step after that was clicked in the page. The AI service
was not needed on these paths.

### What was built

An exploration whose remembered cards are all past Backlog reads as handed off
when the page or list looks at it; "Hand off again" never rewrites or closes a
card that is In progress, in Review or Done, and the toast says so.

### How to try it

Make an exploration with `partCards` (two cards) in the demo project, put the
cards in To do, and open Explorations: it moves to "handed off". Or leave one
card In progress and one in Backlog, press "Hand off again" on its page.

### Journeys

1. **A person moved all of an unfinished hand-off's cards to To do by hand.**
   Steps: X-3 with cards #98 and #99 (both in To do, both marked "hand-off not
   finished"), open Explorations. Happened: X-3 left "Being explored" and
   counts under "handed off"; its page shows "Handed off as #98" and no Hand
   off button; the unfinished mark is off both cards; `handoff.md` written. No
   console errors on its page.
   ![X-3 settled](factory/runs/issue-458-check-x3.png)
2. **A hand-off that really stopped still offers Hand off again.** Steps: X-1
   with #96 In progress and #97 in Backlog, open it. Happened: "The last
   hand-off did not finish…" and "Hand off again" is there.
3. **Hand off again with a card In progress.** Steps: press "Hand off again" on
   X-1. Happened: #96 kept its text and lost the unfinished mark, #97 (not
   wanted any more) was closed as replaced, X-1 became handed off with #96 as
   its card, and the list showed the toast "Card #96 is already being built; it
   was left as it is" (the change of round 1: before, it said "in To do"). The
   request answered 200. Console: only the nested-button hydration error in
   Sprocket's dock, not touched by this branch.
   ![the toast](factory/runs/issue-458-check-toast2.png)

Not clicked: the toast's wording "Handed off as card #N" (the page saw the
exploration closed while open; by tests and round 1's screenshots of the
place), Doodle's wording of what was left alone (needs the AI service), the
"See the card" link (the toast closed before I could click it; not changed by
this branch). `hand-off-on-board.test.ts`: 7 pass.

### Fixed while checking

Nothing.

### Later

The `SprocketAsk` nested-button hydration error in the console is older than
this card.

## Knowledge base (record-learnings)

`docs/reference/features/unfinished-hand-off.md` (new, in the features index)
and `quiet-hand-off.md` follow the code. Two lessons added to
`docs/reference/lessons/reading-the-board.md`: a record kept only by its own
run drifts from the board; words naming a card's stage go stale. Both hold
for any company: suggested for the core's rules as written (no company's
names in them).
