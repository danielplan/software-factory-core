# Card #627: Hand-off summary: just a few lines of what you'll get

Card: https://github.com/danielplan/software-factory-core/issues/627

## Plan and checks

1. The `ready` card (`ask` tool) holds 2 to 4 short lines and nothing else:
   `journeys`, `settled` and `checks` are not in the core's `askSchema`, the
   `ask` tool, `asks.ts` or the dashboard (`ready-journeys.tsx` and
   `ready-drawn.ts` removed). The card is the lines and the two buttons, so it
   fits one screen. An older card that drew journeys, settled points or checks
   reads as its lines only.
2. Words: `needs` and `settled` removed from en/it/de.
3. Doodle's guides (`exploration-journeys.md`, `exploration-coach.md`), the ask
   tool's description and the hand-off turn (`talk-routes.ts`): journeys, needs,
   settled points and checks stay in the plan; before showing the card each line
   is checked against the latest decisions, and a contradicting line is fixed.
4. Docs: `what-you-will-get.md`, decision 0093.
5. Not built: the optional quiet "Details" link (the card said "may").

Checks: `ready-card.test.ts` (lines, limits, an older card reads as its lines),
`exploration-guide.test.ts` (the guide's rules), `hand-off-press.test.ts`.
Not checked by a test: that Doodle fixes a contradicting line in a real turn.

## Reach

- A company changes nothing: the guides ship with the core and are overwritten
  by the upgrade; no migration. Older chat cards that drew journeys now show
  only their lines.
