# #1025: a bug Sieve has seen waits for Hand off

Card: https://github.com/danielplan/software-factory-core/issues/1025

## Plan and checks

The agreed plan is on the card. Built as planned:

- `signals/ready.ts` (was `by-itself.ts`): what is ready; take back for old ones.
- The end of a try-out hands nothing off (`wiring.ts`, `try-out.ts`).
- `hand-off.ts`: one that fails says why (`working.ts`), the others go; the
  `recurring` label is set at hand-off.
- Page: `ready-row.tsx`, Take back in `finished.tsx`, `use-asked-open.ts`.
- Tests: `ready.test.ts`, `sort-working.test.ts`.

## Reach

- "Hand off N clear ones" in Next: same server run, so it now also goes on past
  a failure.
- A ticket's row: shows why it is not ready, and why a hand-off failed.
- Handed off and finished: Take back for old ones.
- Factory cards: `auto-fix` and `recurring` marks, unchanged.

## Done and seen

On the copy's demo project with the real AI: a clear bug added as a message was
tried out, became ready, stayed in Backlog, and one Hand off moved it to To do
with steps and pictures. Several ready ones and one failing (ticket number made
to point nowhere) were made by editing the demo's `.sorting.json`, as was the
old entry for Take back. The demo's `shop/BLUEPRINT.md` got a promise line.

## Choices

- Take back moved into "Handed off and finished", since the ready row replaces
  the old row.
- Server reasons for a failed hand-off are English, as the toast already is.

## Feature check

Made in the copy's demo project: a promise in `shop/BLUEPRINT.md`, one added
message, a real Sieve run and try-out. Several ready ones, the failing one,
the recurring one and the old by-itself entry were made by editing the demo's
`.sorting.json`. Nothing to fix.

### Journeys

1. **A clear bug is sorted and tried out.** Added a message; Sieve sorted and
   tried it by itself. "1 bug seen, ready to fix"; To do unchanged.
   ![ready](issue-1025-check-ready.png)
2. **Keyboard and a tap on the bug.** Enter opened the row and then the ticket,
   which also unfolded a folded Next.
   ![ticket](issue-1025-check-ticket.png)
3. **Three ready, three languages, computer and 390 px.** No overflow, no
   console errors. ![Italian](issue-1025-check-it-phone-open.png)
4. **Hand off** (double presses): from Next, for all with one failing and one
   that became ready after the page was drawn, then one by one until the row
   was gone. One card each in To do, `recurring` on #915. The only console
   error seen at that point was the refused request.
   ![failed](issue-1025-check-one-failed.png)
   ![To do](issue-1025-check-todo.png)
5. **Take back** of an old one: the ticket is back with its own Hand off and
   the try-out's pictures, not in the row.
   ![take back](issue-1025-check-take-back.png)

### Later

- The card's window on the demo's local board shows the try-out's steps under
  Activity but draws no pictures (the comment links them; unchanged here).
