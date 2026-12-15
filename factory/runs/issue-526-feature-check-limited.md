# The feature check, when a card needs a sign-in or a live AI

Card: [#526](https://github.com/danielplan/software-factory-core/issues/526)

## The agreed plan

A card whose main flow needs a signed-in account or a live AI model, with no
stand-in declared, no longer stops the run at the feature check. The plan step
says so early ("Feature check limited"); the check does what it can, never
makes an account, and lists what it could not try; the card then waits for
the owner in Review (not merged on green); a broken untried part is told on
the card and goes back to the builder.

## What was built

- `packages/skills/skills/plan/SKILL.md` (Testing): decide and write "Feature check limited: needs sign-in / needs live AI".
- `packages/skills/skills/check-feature/SKILL.md` and `journeys.md`: "A limited check" replaces "couldn't test" for a missing account or stand-in; the Result section `### Feature check limited`.
- `builder/limited-check.ts` reads that section; `builder/hand-over.ts` leaves such a card in Review with the text instead of merging on green.
- `flow-steps.ts` describes it; docs: `feature-check.md`, `factory.md`.
- Tests: `limited-check.test.ts`, `merge-on-green.test.ts` (new case).

## Not built, and why

The plan's _Proposed_ card marks (a stored "limited" field, and a "Confirmed"
button for each untried part on the card) are not built: a stored field and a
new card action need a design the plan leaves to Doodle, and the card's comment
and pull request already carry the list. Review this with the owner.

Reach: the hand-over (every card on merge on green), the check's and plan's
guides. Nothing on the dashboard.

## Refactor review

Reviewed: `limited-check.ts`, its one caller `hand-over.ts`, the skills' guides and the docs pages.
Found: the hand-over asked `askedToMerge` twice (now once); the limited-check guide did not say to remove the section when a later check is no longer limited, which would keep a card from merging on green by a stale heading (said now).
No split or new abstraction: `limitedCheckOf` is the only reader and stays small.
Checks: `merge-on-green` and `limited-check` tests (10 pass), type check, lint on the changed file.
Later: a stored "limited" field and per-part "Confirmed" buttons (see above); `builder/jobs.ts` is 301 lines against the 300 limit before this card.

## Learnings recorded

New lessons page `docs/reference/lessons/what-the-check-cannot-try.md` (plan early, no account made, a stale heading holds a card back) and a bullet in `size-limits.md`.
Suggestion for the factory core: none beyond this card, which is core already.
