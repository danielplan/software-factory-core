# Card #921: Signals becomes a simple backlog, Sieve writes goals, clear bugs fix themselves

Card: https://github.com/danielplan/software-factory-core/issues/921
The agreed plan is on the card (product, UI, architecture, testing, Sieve's files).
The agreed sketch is in the owner's first comment on the card (save it in `factory/scratch/` and open it with the browser).

## Order (from the plan), and where it stands

All seven pieces are built and committed. 1 Bolt fixes from a goal. 2 Versions, tickets on the board, takeover. 3 Sieve's folder, tools, one run. 4 The page. 5 Bolt's goal question to Explore and back (real AI, seen on screen: `issue-921-goal-question*.png`). 6 Clear bugs go by themselves, Take back, recurring, labels (tests; the row seen with made-up answers to the page: `issue-921-by-itself*.png`; reduced motion checked). 7 Docs and removal (`check:docs-follow` passes).

## Session 3

Built the three missing things: another computer's tickets (`others.ts`), the group icon in the label's description, the version on persona test signals. Card finished `done`.

## Reach

- Hand off no longer plans: Signals page (signal detail's Fix button now hands off at once, Sieve's rows), try-out result (no cause, no file), Sprocket's `send_signal`.
- Feature check finish: `cause` for bug cards; a cause not corrected rides in the not-proven lines, so Review and Merge show it.
- A team's line can no longer leave the check out for a bug (`server/src/lines.ts`).

## Decisions taken while building

- A card is a bug when it carries `type: bug`; a hand-off from Signals sets it.
- "Covered up" / "can't tell" ride in the card's not-proven lines, so Review and Merge already treat them as open.
- "Back to Bolt once": the finish refuses `done` with `covered-up` on the check's first round (`factory/builder/bug-check.ts`).
- The Fix popup is gone: with no plan to show there is nothing to confirm, as for Explore and Dismiss.

`npx software-factory card show` reads the real board, not the copy's local one.

## Feature check, round 1 (sent back)

### Journeys

1. Signals, 7 demo signals: Sieve panel, **Go through them** (real AI): slim row, then 6 tickets in groups and What went where.
2. A ticket: open, Do this next, Edit (title, text, group), Alt+Up, reload, Dismiss, Put back.
3. Add → Message (made-up call with a name and a private wish): 2 exact quotes, nothing private on the board. The start-page bug was marked clear; after **Try it out** it went to To do by itself; **Take back** moved the card back but the ticket stayed "handed off" (fault).
4. Phone width and German: no sideways scrolling, words translated. Console: no errors.

In the demo project: tickets #913 to #918, one interview, card #917 (now in Backlog). The builder switch stayed off.

### Fixed while checking

- An opened ticket showed its first line twice (`thing-row.tsx`).
- The hidden ticket mark showed as text in the card panel (`cards.ts`, `aboutOf`).

### Later

- The sidebar count still counts sorted signals (8 with nothing waiting); the sketch counts tickets.
- `our-way.md` shows its HTML comment as text in the panel.

## The check's four findings, fixed

Take back with an older board reading (`takenUp` asks the card first); `auto-fix` / `recurring` chips on Factory cards (`fix-marks.tsx`; the Board gallery holds whiteboard cards only, so the cases went into the demo's made-up board); every clear untried bug is tried out; a person's edit reaches the issue (`issue-words.ts`). Found on the way and fixed: Sieve's own Next suggestion held a clear bug back, and `waits: null` made Signals unreadable. Seen with the real AI: clear, tried by itself, went, taken back and stayed; an edit reached #52.

## Feature check, round 2 (sent back)

### Journeys

1. Factory board: `auto-fix` / `recurring` chips in Review and Done.
2. Signals: Go through them, Add → Message, **Stop** during the round, Go through them again: nothing doubled.
3. The interview's clear bug was tried by itself, went to To do, **Take back** held ("Taken back: it waits for you").
4. An edit of somebody else's issue (#52) reached the board.
5. Put these on the board (a ticket set back to its old shape); another computer's ticket with Try it out; Italian at phone width.
6. A made-up bug meant that way (#913): Bolt built it and put it in Review, with no question. The card asked for the change outright, so this is not counted as a fault.
7. Dismiss then **Put back** on #920: the ticket vanished (fault).

Builder switch is off again.

## Fix after check round 2

Put back after Dismiss: `leave` in `signals/backlog.ts` marked a reopened signal dismissed again from the board's older reading. It now asks the card before dismissing (`closedNow`); a card that cannot be asked waits for the next run. Test in `backlog-buttons.test.ts` (red first). Seen on screen with #51: put back, still there after more than a minute of syncs (issue-921-put-back.png).

## Main brought in (2026-12-25)

Only `docs/decisions/index.md` clashed. Main now gives a decision its card's number, so the card's 0116 to 0118 became one record, `docs/decisions/0921-sieve-is-an-open-agent.md`: the installed 0.16.6 check (commit hook, `npm run check:docs`) refuses `0921b`, so three records were not possible yet. The list is written from the records.

Later: once the repository installs a release with the new numbering, a second decision of one card can be `NNNNb`.

## Feature check, round 3

The Put back fix holds, and the feature works on the merged main.

### Journeys

1. Signals: Go through them (6 new tickets), Add → Message about an empty start page, **Yes, do it** (#917, a goal and no plan).
2. Dismiss #52's ticket, refresh the board, **Put back**: still there after more than a minute.
3. Do this next, reorder with Alt+ArrowUp (kept after reload), edit #51 (reached the board).
4. Sieve's panel with the project's own `our-way.md`; German at phone width; chips on the Factory board.
5. Add with made-up names (none reached a card); **Stop** and go again.
6. A local ticket put on the board; another computer's ticket arrived.
7. A clear bug was tried by itself, went to To do (#922), **Take back** held.

Builder switch is off.

## Main brought in again (2026-12-25, #962 merge on the spot)

Clashed: the decisions index (both rows kept), `board-card.tsx` (both imports kept) and the dashboard's `factory.json` in three languages (`marks` and `merging` both kept). Type check, lint, format, docs check and 246 tests near both sides pass; the factory runs the full check next.

## Feature check, round 4 (after main was brought in)

The card's own changes came through both merges of main (#962, #1006) line for line. Type check and the tests near both sides pass (by itself, goal question, tickets, Signals buttons, Sieve, merge button, job and queue). On screen: the Factory board still shows `auto-fix` / `recurring` chips; Signals opens with the stack of new signals under main's new usage notice, no console errors. Earlier verdicts stand.
