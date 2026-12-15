# Card #609: Doodle walks the feature through

Card: https://github.com/danielplan/software-factory-core/issues/609

## Plan and checks

Only Doodle's system prompt changes (`packages/skills/guides/exploration-coach.md`).
No code, no new service.

1. Test first (`packages/server/test/exploration-guide.test.ts`): the guide has
   Doodle walk the feature as journeys (every step as a real person on today's
   install, each step on the board with what it needs, a red card per problem),
   dig at each step from the step itself, plan an Install offer with manual
   steps when a needed tool is missing on an existing install, and run a
   readiness check at hand-off (every step covered in UI/UX and Tech, every
   Tech line a real tool, no Expert point open) before the summary. The guide
   stays under 1,500 words.
2. The guide: a "Walk the journeys" part in the loop, a readiness check in the
   hand-off part. Made room by shortening other lines, not by dropping rules.
3. Decision 0092 and the decisions index.

## Decisions

- Nothing is built for the Install offer: it is a rule in the prompt (the
  factory's existing setup installable, manual steps as the fallback).
- The "Testing" line of the card is _Proposed_ and "left to Doodle": trying the
  prompt on a past feature needs a live Doodle, so it is not run here; the
  tests check the guide's words.
