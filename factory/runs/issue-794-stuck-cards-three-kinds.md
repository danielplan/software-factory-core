# Run: #794 Stuck cards, three clear kinds

Card: https://github.com/danielplan/software-factory-core/issues/794
Plan: the card (way B of X-42): one Stuck list, four kinds, a typed finish.

## Done

- The typed finish (`builder/finish*.ts`), sent back once, then "ended without saying why".
- Kind chip, stripe, lines and Your move panel (`stuck-kind.tsx`, `stuck-cards.tsx`).
- One list (the old "Factory issues" second list is gone); paused cards counted apart
  in the count line, so none is called "could not finish"; time as `2 h`, `13 d`.
- Demo cards #53 to #56, one of each kind (`examples/acme`).
- Docs, decision 0105, the factory skill's board.md.

## Seen

`issue-794-stuck.png`, `issue-794-stuck-phone.png`: the demo at 1440 and 390 px.
In the demo the Stuck list shows only while the builder is switched on (as before).
To see it, move the demo's To do cards away first, so no real session starts.

## Noticed

- On main: eslint fails in `explorations/expert-asks.ts:215`, knip names `vite` in
  `app/dev-page.ts`, and `check:borders:server` finds 6 violations.

## Refactor

Reviewed the diff and its callers. Fixed two defects, test first: sessions that added
nothing showed as Paused; factory problems the build line found itself claimed to be
reported and were not. Typecheck and 669 nearby tests pass. No structural change.

## Open for the owner

- "Already reported to Kobble": the signal stays in the project's own Signals, so in a
  company's factory it does not reach Kobble's makers (decision 0092 sends those to
  Kobble's repository). The words are the card's. Without Signals installed, nothing
  is reported.
- A card whose branch is open by hand is in the list with the red Could not finish
  chip, though it did not give up. The card names no kind for it.
