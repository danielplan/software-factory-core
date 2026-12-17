# A proven card is not stuck by an old or a coverage note

Card [#707](https://github.com/danielplan/software-factory-core/issues/707).

## Plan and checks

(The card's agreed plan.)

1. With a readable Proof, the builder's own "Not proven" notes (written before
   the check) neither stop the card nor show as not proven. What the check
   writes as not proven still stops it.
2. All points proven and only a "Not checked" list: the card goes to Review
   with the list shown, and is never merged by itself. A promise of the card
   with verdict "Not proven" still stops (#571).
3. A card with no readable Proof behaves as before.
4. Tests from the two real run files (#692 and another project's card), plus
   #571.

Checks:

- Unit tests of the stop gate and the lines (`server/test/proven-not-stuck.test.ts`).
- The whole line: all proven with a "Not checked" list, merge on green on
  (`server/test/proof-hand-over.test.ts`).
- The list on the card's panel, in the browser.

## Reach

- `provenOrStop` (the stop gate, `check-ends.ts`), `notProvenFor` (the lines
  of the review-ready note, `hand-over.ts`).
- The review-ready note gets a second hidden list (`not-checked`), read back
  in `not-seen.ts` and sent to the card's panel (`factory-card.ts`,
  dashboard `not-seen.tsx`).
- Merge on green (`hand-over.ts`) holds a card with such a list. Merge and
  Merge all are the owner's press and do not ask for it.
- The check-feature skill's guide says what the factory reads.
- No file a company writes changes: no migration.

## Decisions

- **Whose "Not proven" note**: by where it stands in the run file. Above the
  last `### Proof` heading it was written before the check; below it, by the
  check. No state to keep, and it reads the same from the run file alone.
- **"Not checked"** is its own list, not more "not seen" items: the board's
  "1 of 11 not seen" counts promises, and these are none.
