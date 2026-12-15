# Card #609: Doodle walks the feature through

Card: https://github.com/danielplan/software-factory-core/issues/609

## Plan and checks

Only Doodle's system prompt changes (`packages/skills/guides/exploration-coach.md`).
No code, no new service.

1. Tests (`packages/server/test/exploration-guide.test.ts`): the guide has
   Doodle walk the feature as journeys (every step as a real person on today's
   install, each step on the board with what it needs, a red card per problem),
   dig at each step from the step itself, plan an Install offer with manual
   steps when a needed tool is missing on an existing install, and run a
   readiness check at hand-off (every step covered in UI/UX and Tech, every
   Tech line a real tool, no Expert point open) before the summary. The new guide
   stays under 400 words.
2. The guide: a new `exploration-journeys.md`, listed in `doodleGuides()`
   (`turn-prompt.ts`), so it is read at every turn.
3. Decision 0092, the decisions index, and the `what-you-will-get` page.

## Decisions

- Nothing is built for the Install offer: it is a rule in the prompt (the
  factory's existing setup installable, manual steps as the fallback).
- The "Testing" line of the card is _Proposed_ and "left to Doodle": trying the
  prompt on a past feature needs a live Doodle, so it is not run here; the
  tests check the guide's words.
- The first try put the new text in `exploration-coach.md` (squeezed under its
  1,500-word test), but the size check in the git hook refuses a page over its
  limit that grows (it was 1,376 words, past 1,200). So the coach guide is
  untouched and the new part has a page of its own, as the size-limits lesson
  says; a test holds it under 400 words and checks `doodleGuides()` includes it.
- The hand-off summary rule in the coach guide ("say in two to four lines...")
  stays; the journeys guide says the readiness check comes before it.
- Docs: `explorations.md` is over its limit too, so only one phrase changed there
  (same word count); the detail is in `what-you-will-get.md`.

## Result

Checked: `exploration-guide.test.ts`, `exploration-ask-rules.test.ts`,
`doodle-builds.test.ts` pass; type check, lint, docs check pass.
`explorations.test.ts` "people agree, choose..." fails on an exploration number
(X-7 not X-6), which this change does not touch. Not tried: Doodle on a past
feature (speech interviews), which needs a live Doodle (the card's Testing line
is left to Doodle).

## Refactor

Reviewed the diff (new guide, its line in `doodleGuides()`, the tests, decision
0092, two doc pages) against its one caller (the turn prompt reads every guide
in that list) and the size limits. The change made: the test imports
`doodleGuides` at the top like the file's other import from `turn-prompt.ts`,
not inside the test. Nothing else worth changing: the new guide is small and
has one job; the coach guide and `explorations.md` stay over their limits and
could be split (later, not part of this card).
