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

## Later

(Nothing yet.)
