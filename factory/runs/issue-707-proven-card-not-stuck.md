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
- **Also fixed, needed for the checks to pass:** since #686 a promise with no
  "Should see" line was read with `see: ""` from the run file and without it
  from the card's note; two tests in `not-proven.test.ts` failed on main.

## Built

Plan points 1 to 4, in `builder/not-proven.ts`, `hand-over.ts`, `not-seen.ts`,
`protocol.ts`, the card panel and the check guide `doubts.md`. The demo board
has a card with a "Not checked" list (#907).

## Checked

- `proven-not-stuck.test.ts` and `proof-hand-over.test.ts`; `not-proven.test.ts`
  had a test for the old rule (a "Not checked" list stops), now turned round.
- The real run file of `factory/issue-692`: the old code stops it with the
  builder's two notes, the new one lets it pass with 9 of 9 proven.
- The other project's run file is not in this repository: its test is written
  from the card's description of it.
- The panel in the demo, desktop and 390 px, no console errors:

![The list under Ready to merge](issue-707-not-checked.png)
![The same on a phone](issue-707-not-checked-phone.png)

## Refactor review

- Read the branch's diff through its callers: the stop gate (`check-ends.ts`),
  the hand-over's note and merge on green, `notSeenIn` (panel, board chip,
  Merge, Try it) and the demo board.
- `protocol.ts` was six lines from its limit: the review note's marks moved to
  `builder/review-marks.ts`; `protocol.ts` offers them as before, so no
  importer changed.
- `not-proven.ts`: the owner's-waiver rule was written twice and one function
  branched on the Proof throughout; now `proofLines` and `listedLines`.
- The panel's "Not checked" box stays its own small piece: it shares only a
  heading and a list with "Not seen working".
- Same behaviour: 97 tests in thirteen files, type check, lint and knip pass.

## Noticed

- `depcruise` reports six core-to-extension imports (`environment/open.ts`,
  `environment/check.ts`, `api.ts`), none in a file this card changed.
- A run file with two `### Proof` sections (a second round that appends one) is
  read from the first, so an earlier round's "Not proven" can still stop a card
  proven later (`proofFor`; the run file of #641 has this shape).
