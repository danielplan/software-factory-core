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
