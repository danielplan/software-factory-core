# The not-proven mark is right, and says what was not proven

Card [#648](https://github.com/danielplan/software-factory-core/issues/648).

## Plan

(The card's agreed plan.)

1. Only the feature check decides the mark; the builder's doubts go to the check to settle; a doubt that touches no promise goes under "Later".
2. The board card says "1 of 10 not seen" and one short line saying what (and "and N more").
3. The opened card lists them all (what, why, how to try it) above the pull request; what was proven is folded under it.
4. Merge asks with the same words.
5. Whole sentences, no line cut in the middle.

## Reach

- Server: `builder/not-proven.ts` (`notProvenFor`, `promiseOf`, new `notSeenIn`, `unprovenCards`), `builder/run-sections.ts` (`sectionAfter`), `builder/protocol.ts` (`ProofPromise` gets `short` and `tryIt`), `builder/copy-products.ts` and `prompts.ts` (the builder's doubts go to the check), `factory-card.ts` (the panel), `factory-view.ts` and `builder/board-work.ts` (the board card), `api.ts` (`CardView`), `merge-routes.ts` (Merge's ask).
- Dashboard: `card-chip.ts`, `board-card.tsx`, `proof-list.tsx`, `proof-view.ts`, `pull-request.tsx` (Merge's ask), `panel-card.tsx`, the schema and the three languages.
- Skills: `check-feature` (`proof.md`, `SKILL.md`), in `packages/skills` and the two installed copies.
- Docs: `feature-check-proof.md`, `merging.md`, the lesson `prove-every-promise.md`.
- The Board gallery is the explorations board's cards (a lesson in `building-the-page.md`), not the Factory board: it does not hold these cards, so it needs no new card.

## Decisions

- The check writes two lines for each promise it did not prove: `- **Look at:**` (a few words, the product's words) and `- **Try it:**` (one or two steps). Read in `promiseOf`; without `Look at`, the promise itself is shown.
- The most important one on the board card is the first not-proven promise in the Proof's order.
- A note already in Review is read through its proof: every not-proven promise is "not seen", the builder's lines on the note are dropped; the owner's "no proof needed" line stays (it has no promise).
- With no Proof, the builder's own list is the mark, as before.
- No migration: skills are replaced whole at every upgrade and nothing a company writes changes.

## Checks

- `test/not-seen.test.ts` (new): a promise read whole (wrapped promise and verdict, Look at, Try it), a heading directly followed by the same heading, a builder's doubt with a Proof is no mark, no Proof keeps the builder's list, the board summary (count, of, first line), a note from the older rule follows the new one, only cards in Review.
- Updated: `not-proven.test.ts`, `proof-hand-over.test.ts`, `builder-switch.test.ts` (`notSeen`), dashboard `card-chip.test.ts` ("1 of 10 not seen", "3 of 6", "2 not seen", Italian and German plurals) and `proof-view.test.ts`.
- 273 server tests near the change, the dashboard chip, proof and i18n tests, `tsc` for both packages, eslint on every changed file, `knip` and `jscpd`: all pass.
- By eye, in the demo's Factory page (the demo board has four cards in Review for it): board and panel at 1280 px, board and panel at 390 px: ![board](factory/runs/issue-648-board.png) ![panel](factory/runs/issue-648-panel.png) ![phone board](factory/runs/issue-648-board-phone.png) ![phone panel](factory/runs/issue-648-phone.png)

## Not seen

- Merge's ask with the new words: the demo's cards have no pull request, so no Merge button; the ask's words come from the same items (server-refusal text and the page's list are covered by the shared lines, not clicked).
- A real feature check writing `Look at:` and `Try it:` lines: that is the checker's judgement, seen only in the next real check.
- #643, #640, #638 and #636 as they are now, run through the real reader: #636's Result (in its run file) reads as three promises not proven, each whole; the other three were not run.

## Refactor

Reviewed the diff against its callers: the server's reading (`not-proven.ts` reads the check's Result, new `not-seen.ts` reads the note back for the board, the panel and Merge), the check's prompt (`doubtsSection`, read lazily through the build line's tools so `build-line.ts` stays under its line limit), and the dashboard (`card-chip.ts`, `board-card.tsx`, `not-seen.tsx`, `proof-list.tsx`). One change: `whatOf` in `not-proven.ts` names what a promise is about (short words, else the promise, no closing mark) and both the mark's lines and `not-seen.ts` use it, instead of calling the line builder with `why` blanked. Nothing else needed changing: each rule has one place, no file is near a limit, and no new library was needed. Tests, `tsc`, eslint and `knip` pass again.

## Later

- The check lists the card's promises in the card's order, and the board shows the first not-proven one as "the most important": if the order is not the importance, the check could say which. Not built.
- A card that went to Review before this and whose proof has no `Look at` line shows the promise itself on the board, which can be a long sentence.

## Result

### What was built

The not-proven mark now comes from the feature check's Proof alone; the builder's doubts go to the check to settle. The board card says how much ("1 of 10 not seen") and, in one whole line, what ("and 2 more"). The opened card lists every promise not seen (what, why, how to try it) above the pull request, with what was proven folded under it. Merge's ask uses the same words. A card with no feature check keeps the builder's list.

### How to try it

Open the demo's Factory page: Review holds #900 (1 of 10 not seen), #901 (3 of 6, long words), #902 (all proven, no mark) and #903 (no feature check). Open each card; at 390 px wide the same.

### Proof

It works as intended: all 10 promises proven.

1. **Promise:** The feature check alone decides the mark: a builder's doubt the check proved gives no mark (#643's shape), and one it could not prove is listed once, not twice (#638's shape).
   - **Did:** Made two made-up run files with a Result and a Proof, and a made-up pull request description with a builder's "Not proven" list for each: #910 (6 of 6 proven; the builder wrote "I did not open the page in a browser") and #912 (9 of 10 proven; the Live tab promise not proven, and the builder listed that same doubt twice). Ran the product's own reader (`proofFor`, `notProvenFor`) over them, put its answer on a made-up review-ready note of a card in the demo board, pressed "Read it again" on the Factory page and opened each card.
   - **Mocked:** The build line's hand-over (the step that posts the note) was my script; the reading that decides the mark is the product's own. The check's own judgement of a doubt (proving it or not) is stood in for by the made-up Proof.
   - **Saw:** #910 has no chip and no line on the board, and its opened card holds only "What was proven: It works as intended: all 6 promises proven." #912 says "1 of 10 not seen" with "The Live tab with a real builder at work", and its card lists that item once, with why and "Try it: Start a card, then open its Live tab."
     ![the board](factory/runs/issue-648-round2-mocks-board.png)
     ![#910](factory/runs/issue-648-round2-panel-910.png)
     ![#912](factory/runs/issue-648-round2-panel-912.png)
   - **Verdict:** Proven: a doubt the check proved leaves no mark, and the one it could not prove shows once.
2. **Promise:** The board card says how much and what: a chip "N of M not seen", under the title one short line in the product's words, and "and N more" with several.
   - **Did:** Opened the Factory page at 1280 px and at 390 px.
   - **Saw:** #900 "1 of 10 not seen" with "The basket with a real shipping option picked"; #901 "3 of 6 not seen" with a long line wrapped over three lines and "and 2 more"; #902 nothing.
     ![board](factory/runs/issue-648-check-board.png)
     ![phone board](factory/runs/issue-648-check-phone-board.png)
   - **Verdict:** Proven: chip, line and "and N more" read as the card asks, on both widths.
3. **Promise:** The opened card lists every promise not seen (what, why in a few words, how to try it) above the pull request, with what was proven folded under it with its pictures.
   - **Did:** Opened #900, #901 and #902; unfolded "What was proven" on #900.
   - **Saw:** "Not seen working" lists each item with why and "Try it:"; "What was proven" is folded and opens to the list.
     ![#900](factory/runs/issue-648-check-panel-900-open.png)
     ![#901](factory/runs/issue-648-check-panel-901.png)
   - **Verdict:** Proven: the list is complete, above the pull request (in the Merge picture below), the proven part folded.
4. **Promise:** Merge asks first with the same words, naming what was not seen.
   - **Did:** Opened #901 and pressed Merge.
   - **Mocked:** The demo has no code host, so the browser added an open pull request to the card's answer (`canMerge`); the card's own list and Merge's ask are the product's. The server's refusal was not exercised.
   - **Saw:** "Not everything on this card was seen working. Merge it anyway?" with the first not-seen item and why, as the list says.
     ![Merge ask](factory/runs/issue-648-check-merge-ask.png)
   - **Verdict:** Proven: the page's ask names what was not seen (with the mock named).
5. **Promise:** Whole sentences: no line is cut in the middle, on the board, the opened card and a phone.
   - **Did:** Looked at #901's 100-word line and the long promise on the board and the card at 1280 and 390 px.
   - **Saw:** Every line wraps whole; the phone page has no sideways scroll (scroll width 390).
     ![phone card](factory/runs/issue-648-check-phone-panel.png)
   - **Verdict:** Proven: nothing cut with an ellipsis or mid-sentence.
6. **Promise:** A heading followed at once by the same heading ("## Not proven" then "### Not proven") is read as one.
   - **Did:** Made a pull request description with "## Not proven" directly followed by "### Not proven" and two bullet lines (#640's shape), for a card with no feature check (#913), and ran the product's own reader over it, as in promise 1. Opened the card on the Factory page.
   - **Mocked:** The same as promise 1: my script posts the note; the product's reader reads the description.
   - **Saw:** #913 says "2 not seen" with "The wiring is right, but the release was never made for real, so the upgrade is untried." and "and 1 more"; its card lists both lines, whole, and not "It does not say what was not proven."
     ![#913](factory/runs/issue-648-round2-panel-913.png)
   - **Verdict:** Proven: the doubled heading is read as one, and both lines reach the card.
7. **Promise:** A card with no feature check still shows the builder's list.
   - **Did:** Opened #903.
   - **Saw:** "2 not seen" with the two lines, whole; no "of".
     ![#903](factory/runs/issue-648-check-panel-903.png)
   - **Verdict:** Proven: the builder's list is the mark.
8. **Promise:** The words are in English, Italian and German, with no "·" as a separator.
   - **Did:** Opened #901 with the browser set to German, then Italian.
   - **Saw:** "3 von 6 nicht gesehen", "Nicht funktionierend gesehen", "Ausprobieren"; "3 su 6 non visti", "Non visto funzionare", "Provalo"; no "·" in any new word.
     ![German](factory/runs/issue-648-check-de.png)
     ![Italian](factory/runs/issue-648-check-it.png)
   - **Verdict:** Proven: all three languages read right.
9. **Promise:** A card already in Review follows the new rule from the proof kept on its note (without the short line, the promise itself is shown).
   - **Did:** Made a note as the earlier rule wrote it (#914): the builder's own mark with three lines (one that the check proved, one cut mid-sentence, "A file near its size limit"), and a proof list of two promises (one proven, one not) with no "Look at" or "Try it". Put it on a made-up card of the demo board, pressed "Read it again" and opened the card.
   - **Mocked:** The old note was written by my script in the old shape; the board, the card and the reading are the product's.
   - **Saw:** #914 says "1 of 2 not seen" with the promise itself, "The upgrade moves an old board without losing a card" (no short line to show); its card lists that promise with why ("no release could be made here.") and no "Try it"; none of the builder's three lines shows, the cut one included.
     ![#914](factory/runs/issue-648-round2-panel-914.png)
   - **Verdict:** Proven: an older note follows the new rule from its kept proof.
10. **Promise:** The check's format (`check-feature/proof.md`) asks for a short "Look at" line and a "Try it" line for each promise not proven, and for the builder's doubts to be settled in the Proof.
   - **Did:** Read the check-feature skill installed in this copy, which this check followed (proof.md, "A proof block for each promise" and "The builder's doubts").
   - **Saw:** Both lines are in the format, each for a promise Not proven only, whole sentences; "The builder's doubts" says to prove each or write the promise as Not proven, and that a doubt touching no promise goes under `### Later`.
   - **Verdict:** Proven: the skill the checker reads says it, in the words the reader looks for (`Look at:`, `Try it:`).

### Journeys

1. **A person wants to see what Review says is not seen.** Steps: Factory page, read the Review column, open #900, unfold "What was proven". Happened: see promises 2 and 3. All requests 200; console only shows a nested-button warning from Sprocket's dock (not in this branch).
2. **A person wants to read a card with many long lines on a phone.** Steps: 390 px, Review, open #901. Happened: see promise 5, no sideways scroll.
3. **A person wants to merge a card with things not seen.** Steps: open #901, press Merge (mocked pull request). Happened: the ask lists what was not seen (promise 4).
4. **A person wants to read a card without a feature check and one that is fully proven.** Steps: open #903 and #902. Happened: #903 lists the builder's two lines, #902 has no mark and the proof folded.
5. **A person wants to read it in German and Italian.** Steps: browser set to each, open #901. Happened: promise 8.
6. **A person wants to see which cards still carry a mark after the check proved their doubts.** Steps: five made-up cards (#910 to #914) put on the demo board (the product's reader over made-up run files, an older note written by hand), "Read it again", open each, then #901 again at 390 px. Happened: promises 1, 6 and 9; the phone page has no sideways scroll (scroll width 390) and each line wraps whole. The only console errors are Sprocket's nested button (not this card's code). The made-up cards were removed again.
   ![#901 on a phone](factory/runs/issue-648-round2-phone-901.png)
   ![the Review column at 1280 px](factory/runs/issue-648-round2-board.png)

In reach, not in the card: the board's other columns (Building, To do, Done) look as before in the same screenshots, and a card with no mark (#902, #44, #45) has no extra line.

### Later

- A real feature check writing the `Look at:` and `Try it:` lines is its own judgement and was not seen here (the Proof's format asks for them; promise 10): the next real check shows it.
- The Sprocket dock puts a button inside a button (React's "cannot be a descendant" console error); not this card's code.

## Knowledge base

Updated in this card: `feature-check-proof.md` and `merging.md` (the mark from the Proof alone, "N of M not seen", the opened card's list), the lesson `prove-every-promise.md` (one voice decides the mark), and nothing more in the record-learnings step: the design page is over its size limit and may not grow, and the rule for the chip lives in `merging.md`. `check-docs` holds.
