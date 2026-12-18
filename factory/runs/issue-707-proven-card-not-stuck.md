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

## Later

- Suggestion for the factory core (any company): a gate that stops a card and
  the note that tells the owner why must read the check's result by one
  rule; two readers of the same run file drift apart, and the card sticks.

## Result

## Feature check

### What was built

The stop gate (`provenOrStop`) and the lines of the review-ready note follow the
check's Proof alone: the builder's own "Not proven" notes above the last
`### Proof` neither stop the card nor show as not proven. A "Not checked" list
no longer stops a proven card: it is shown on the card's panel as a box of its
own, and merge on green leaves the card for the owner.

### Proof

It works as intended: all 5 promises proven.

1. **Promise:** A card whose check proved every point, with the builder's earlier "Not proven" notes still in the run file, is not stopped by them (the real run file of #692).
   - **Did:** Took #692's real run file from its branch (the commit where the builder's `## Not proven` section and the check's 9-point Proof both stand), put it in a scratch copy and ran the stop gate of main and of this branch on it.
   - **Saw:** Main: stops, with the builder's two notes ("a copy has no AI key" …). This branch: 9 of 9 promises, nothing not proven, no stop.
   - **Verdict:** Proven: same file, the old code stops the card, the new one lets it go on.
2. **Promise:** All points proven and only a "Not checked" list: the card goes to Review with the list shown, and is not merged by itself.
   - **Did:** Added a "Not checked" list (Safari and Firefox, a screen in three languages) after #692's all-proven Proof and ran the gate; then opened the demo's Review card #907 (all 2 points proven, with a "Not checked" list) in the running page.
   - **Mocked:** The panel is the demo board's made-up card #907, kept on this computer; nothing reaches GitHub, so a real merge on green was not pressed (the line's test, `proof-hand-over.test.ts`, covers it).
   - **Saw:** The gate does not stop; the list is read apart from what was not proven. On the panel: "Ready to merge – All 2 points were seen working", a box "Not checked – The feature check did not look at these, so the card is not merged by itself." with the two lines, and "What was proven – all 2 promises proven" below. At 390 px the same, nothing cut. No console errors.
     ![The list on the panel](factory/runs/issue-707-check-card-907.png)
     ![The same on a phone](factory/runs/issue-707-check-card-907-phone.png)
   - **Verdict:** Proven: the card is not stuck and the list is on the card.
3. **Promise:** A promise of the card whose verdict is "Not proven" still stops the card (#571 stays covered).
   - **Did:** Turned one verdict in #692's Proof into "Not proven" and ran the gate.
   - **Saw:** It stops, naming that promise ("Before Doodle draws anything, the Expert asks …").
   - **Verdict:** Proven: the stop names the promise.
4. **Promise:** A card with no readable Proof behaves as before.
   - **Did:** Cut the Proof out of #692's run file and ran the gate on main and on this branch.
   - **Saw:** Both stop with the same "Its Result has no Proof" text; the builder's two notes are still read as not proven.
   - **Verdict:** Proven: same answer on both.
5. **Promise:** Cards that never had a "Not checked" list or that have promises not seen show as before in Review.
   - **Did:** Opened the demo's #903 (two promises not seen) in the running page.
   - **Saw:** "2 not seen" chip, "Try it" steps and the orange "Not seen working" box, no "Not checked" box.
     ![#903](factory/runs/issue-707-check-card-903.png)
   - **Verdict:** Proven: unchanged.

### Journeys

1. **The team wants a proven card to go on to Review.** Steps: the stop gate on #692's real run file, on main and on the branch. Happened: main stops with the builder's old notes, the branch does not. No UI here: this is the factory's own gate, so what a person sees is journey 2.
2. **The owner opens a card whose check left a "Not checked" list.** Steps: Factory, Review column, #907. Happened: the list shows in its own box under the answer, no Merge-asks wording; desktop and 390 px, console clean, no failed requests.
3. **The owner opens a card with promises not seen (#903), in reach, not in the card.** Happened: unchanged, no extra box. Checked against the same card's design in the builder's notes, not against main's picture (none made).
4. **A card whose check says Not proven or has no Proof.** Steps: edited #692's run file as in promises 3 and 4. Happened: it stops, as before.

Languages: English, Italian and German texts for the new box exist; I looked at English only. Type checks of the server and the page pass; the 29 tests of the three test files pass.

### Later

- The builder's note stands: a run file with two `### Proof` sections is read from the first (`proofFor`).
- The Coval #699 run file is not in this repository; the test is written from the card's description of it, so that exact file was not run.

### Try it

- **Open:** /build

### Next step

- **Answer:** Ready to merge
- **Say:** A card whose check proved every point is no longer stopped by an old note or by a "Not checked" list. It was seen on #692's real run file and on the demo's Review card. Only the second project's run file was not available to run.
