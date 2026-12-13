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

## Result (feature check)

**Could not test: the feature's main flow was not clicked through, so this is not "holds up".**

What I could not do and why:

- The factory started no screen I can reach. My prompt lists Kobble's server
  without an address, and Kobble's page was not started (address 5173 is used
  by a program from another folder). Any address I might guess is not this
  copy's, so I did not open one. The only screen this card changes, the step
  panel in "How it builds" (it now lists "couldn't test" as a way the check ends),
  was therefore not seen.
- The card's own live test (re-run the check on #469's branch and click Hand
  off / Dismiss against stand-ins) cannot run: Kobble's own `product.json`
  declares no `standIns` yet (the builder says so under "Not done"). Without a
  stand-in the flow behind it cannot be clicked through.
- No journeys were walked, so there is no Journeys list and no screenshot.

What I did instead (this is reading and tests, not use):

- Read the card, this run file and the branch's changes (skills, core
  `standIns` and `asksWhen`, server `copyParts`/`standInsOf`/prompt, dashboard
  step panel, docs).
- Ran the tests near the change: `builder-check-blocked`, `copy-products`,
  `flow-view`, `flow-layout` and the core `factory` test: 26 of 26 pass. They
  cover a "couldn't test" check stopping the card for the owner, stand-ins on in
  the check's products and off elsewhere, and the prompt naming the running
  stand-ins.

What would make it testable:

- A free address 5173 (or a page start on another port) and the server's
  address in the prompt, to look at the step panel; and
- Kobble's `product.json` declaring `standIns` (a switch for pretend AI answers
  and a fake board in the demo server), to click Hand off / Dismiss on #469.

Not tried live (needs the owner): nothing here needs a payment or an outside
account; all of the above is a matter of the copy's setup.

## Owner's decision on the check

The owner read the "could not test" result and said to go ahead: declaring
stand-ins for Kobble's own server and re-running the check on #469's branch is a
later card. The step panel in "How it builds" has not been looked at in a
browser; the tests cover its content.

## Refactor review, second look

Read the whole diff again after the owner's go-ahead: `standIns` and `asksWhen`
in the core schemas, `copyParts`/`standInsOf`/`withStandIns`, the check's prompt
section, the flow view and the dashboard's `outcomesOf`. Callers match: stand-ins
reach a part only through `withCopyProducts`; `asksWhen` is read in one place per
layer. Nothing worth changing; the earlier note under Later stands.

## Feature check, after the go-ahead

Checked again with the owner's go-ahead. The situation is the same: the factory
gave no address for Kobble's server, and Kobble's page was not started (5173 is
used by a program from another folder), so no screen of this copy was reachable
and none was opened. No journeys were walked; no screenshots. The branch goes on
as the owner decided: the step panel was not seen in a browser (the tests cover
its content), and the live re-run on #469's branch waits for a card that
declares `standIns` for Kobble's server.

## Record learnings

Written in `docs/reference/features/feature-check.md` ("When no screen can be
reached"): a check with no address says "couldn't test"; why it happened here
(port held by another folder's program, no server address in the prompt). The
feature page, `factory.md`, `factory-folder.md` and the kits' lessons were
written with the build.

Later:

- Kobble's own `product.json` declares no `standIns` (a switch for pretend AI
  answers and a fake board in the demo server); then re-run the check on #469's
  branch and click Hand off / Dismiss. The owner decided this is a later card.
- Suggestion for the factory core (it is the core's own card, so nothing more
  to carry): none beyond the above.
