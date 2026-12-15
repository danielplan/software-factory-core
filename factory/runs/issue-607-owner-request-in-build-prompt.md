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

## Result

### What was built

The build run's prompt now shows the conversation as card comments and pull
request comments together, in time order (`reviewTimeline`), as the fix-checks
and merge-clash prompts do. A card in To do that was built before (it has a
`review-ready` note) now reads its open pull request, so the owner's words
there reach the prompt. Server-only; no screen changed.

### How to try it

Build a card, ask for a change in a comment on its pull request, move the card
to To do and read the next build run's prompt: the owner's message is there
after the factory's "built" note. In the tests:
`node --experimental-strip-types --test-isolation=none --test packages/server/test/builder-change-prompt.test.ts`.

### Journeys

1. **The builder is started again after a change asked for on the pull
   request.** Run with the card in To do, a `review-ready` note and an open
   pull request holding the owner's comment: the prompt holds "The factory
   (you, earlier)" and then "The owner on the pull request" with the message.
   Run through the test file, not by clicking: the demo has no code host, so a
   real pull request could not be made. 3 of 3 tests and the 12 builder tests
   in `builder.test.ts` pass.
2. **The same ask on the card.** Still in the prompt, in order. Passes.
3. **A pull request that is not open (closed).** Adds nothing to a card in To
   do and does not move it to Done. Passes.
4. **In reach, not in the card: the Factory board.** Opened the page from the
   start, board loads with To do, Building, Review and Done as before; no
   failed requests. ![the Factory board](factory/runs/issue-607-factory-board.png)
   Not compared with main: the change touches no screen, and the board shows
   a pull request link on any card that has one (`board-card.tsx`), so a To do
   card with an open pull request shows its link, which is accurate.

### What was not checked

- A real change request against a real pull request on the code host: the demo
  has no code host, so the replay in the card's "How we'll know" is covered by
  the tests only.

### Later

- Noticed: opening the dashboard logs two console errors, "`<button>` cannot be
  a descendant of `<button>`" (a hydration warning): Sprocket's closed dock
  (`SprocketAsk`) holds a button with the face's button inside. Not from this
  branch.

## Knowledge base

Lesson added to `docs/reference/lessons/reading-the-board.md`: a card in To do
is given its pull request only if it was built before and the pull request is
open; prompts take the owner's words from `reviewTimeline`.
