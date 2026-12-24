# #883 The drawn workflow is the whole logic

Card: https://github.com/danielplan/software-factory-core/issues/883

## The agreed plan

The card's text is the plan (it takes the place of #882). In short: merge only when
everything is proven, the merge is the last step, the map draws every end, no queue
for the checks, one list of what must be proven, Done newest first.

## Plan and checks

- Every ending of every step walked with stand-ins; each card move is an arrow, every
  arrow walked (`flow-drawing.test.ts`).
- Everything proven, each way it is not, main moved, two cards at once, another
  computer merging in between, the owner's Merge (`merge-step.test.ts`).
- By eye: the map with the switch on and off, a card at the last steps, Done order,
  computer and phone width, three languages.

## Decisions taken while building

- The owner's Merge merges at once only when the branch holds the newest main: the
  steps have nothing left to do then. Else the card goes through the line again.
- A step that cannot go on stops the card in Backlog; that is said on the map, not
  drawn as an arrow.
- Main moved three times: Review.
- Done's "newest" is the highest card number: a card keeps no date of when it was done.
- `reverted` in the API and the card events stays, deprecated and never set.
- Old `merge-again` notes are still read.

## Reach

- The line: walk, jobs, take guards, catch-up line, only-pull-request after a pause.
- The result of the feature check: review note marks, board chip, Merge and Merge all,
  Sprocket's Merge.
- The map: chart, step panel, run history, team lines.
- Words: finish tool, check-feature and factory skills, builder setting's help.
- Published: flow step `ends`, `fail.then`, `decision` icon; `reverted` deprecated.

## Main brought in (2026-12-24)

- The card's decision is 0112 (main took 0110 and 0111).
- Main's "no checks ran" words (#677) are said by `proven-step.ts` and `merge-step.ts`;
  its GitHub retries (#849) are in `checks-step.ts`, its `question` stop (#879) in `stopping.ts`.
- A card with no `verify` command to run still merges when the feature check proved
  everything, and says no checks ran: #883 reads "proven" from the check's result only.

## Refactor (2026-12-24)

- One "does the branch hold the newest main?" for the line and the owner's Merge
  (`merge-step.ts`), one "which step asks to merge?" for the map and its panel
  (`asksToMerge`), and two comments put right.
- Checked: type check, lint, unused code, copy-paste, import borders; the layout,
  Merge button, merge step, drawing and flow view tests.

## Later

- `hand-over.ts` also reads what the feature check found, for three steps; a file of
  its own if another step needs it.
