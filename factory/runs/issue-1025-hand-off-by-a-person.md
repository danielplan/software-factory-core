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
