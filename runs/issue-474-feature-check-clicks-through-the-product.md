# The feature check clicks through the product and hunts for errors (card #474)

## Request

[Card #474](https://github.com/danielplan/software-factory-core/issues/474):
the feature check uses the product the way a person would (3 to 6 journeys
written from the card, each walked to its end, the console and failed
requests read after every action), counts a feature as checked only when its
main flow was clicked through, ends "blocked: couldn't test" otherwise, and
leaves a Journeys list with screenshots in the Result. The products can declare
stand-ins that the factory switches on for the check only.

## First look

The problem is there: `check-feature` told the checker to "try" the feature,
looked at screens "once", set "a few minutes" as the target and said a flow
behind a key was "checked around". Nothing in the step let it stop for the owner
when it could not test.

## Plan and checks (order built in)

1. Skill: journeys first, walk each to its end, look after every action,
   different data, stand-ins, "Could not test" outcome, the Result's Journeys.
2. Core: `standIns` (`about`, `env`) in `product.json`; `asksWhen` on a
   flow step (a second way a step stops the card for the owner).
3. Server: `copyParts(…, { standIns: true })` adds the stand-in settings;
   `withCopyProducts` (the check's own start) is the only caller that does;
   the check's prompt lists the stand-ins that run; the check step has
   `asksWhen: "couldn't test"`; the dashboard's step panel shows it.
4. Docs: `factory.md`, `factory-folder.md`, the skills' guides, lessons for the
   kits and for the builder.

## Decisions

- `STATUS: blocked` already stops a card for the owner (`outcomeOf`), so
  "couldn't test" needs no new status; `asksWhen` names it on the step so How it
  builds shows it, and the skill says when to use it.
- A stand-in is a set of settings (like `copyEnv`) plus a sentence, not a
  command: the product decides what its switch does.
- No migration: the skills are overwritten by the upgrade, `standIns` is optional
  and a product with none behaves as before.

## Not done

- Kobble's own server has no switch for pretend AI answers or a fake board yet
  (its tests use `pretendClaude`); so Kobble's own `product.json` declares no
  `standIns`, and the live re-run on #469's branch (Hand off / Dismiss against
  stand-ins) is for the owner to try once a product declares them.

## Handoff

All built; see the pull request description.

## Refactor review

Reviewed the diff against its callers: `copyParts` (stand-ins only through
`withCopyProducts`, the check's own start), `standInsOf`, the check's prompt, the
`asksWhen` path in the flow view and the dashboard. Two small, behaviour-free
fixes: the `standIns` comment in `product.ts` named a `{data}` filler that is not
there (only `{copy}` is), and the check step's `about` (shown in How it builds)
still said the check "tries" the feature; it now says what it does.

Later: `standInsOf` and `copyParts` each read the factory; fine for one prompt and
one start, worth sharing if a third caller appears.
