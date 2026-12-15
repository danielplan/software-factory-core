# Card #607: A change run started without the owner's request in the agent's prompt

Card: https://github.com/danielplan/software-factory-core/issues/607

## Plan and checks

1. `builder/prompts.ts`: `buildPrompt` shows the conversation with
   `reviewTimeline(card)` (card and pull request comments, in time order), as
   the fix-checks and merge-clash prompts do.
2. `builder/snapshot.ts`: a card in To do was never given its pull request, so
   the timeline had nothing to merge. A card in To do that was built before
   (it carries a `review-ready` note) now reads its pull request, when open.
3. Test: `builder.test.ts` (first test) checks the change run's prompt holds
   the owner's pull request comment and card comment, in order. It fails
   without steps 1-2.

## Decisions

- The plan named only the prompt; the real gap was also in the snapshot (the
  pull request is read only for cards in Doing or Review).
- A not-open pull request is left out for a card in To do, so a merged one does
  not move the card to Done (what it did before).

## Refactor

Reviewed the diff (`prompts.ts`, `snapshot.ts`, the new test) against its
callers: `buildPrompt` reuses `reviewTimeline` as the other prompts do, and the
pull request lookup is one small local helper (`pullRequestOf`) that keeps
`boardCard` under the complexity limit. A card in To do that was built before
now also shows its open pull request in the board view and the seen-pull-
requests record, which is accurate. No change worth making.
