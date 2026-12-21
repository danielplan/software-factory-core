# #722: Implement gets the product already started

Card: [#722](https://github.com/danielplan/software-factory-core/issues/722)

## Agreed plan

- Implement, sent-back rounds too, gets the copy's product started by the
  factory, with its address and a restart for what does not reload.
- A product that does not start does not stop building; the builder says what
  it could not see.
- A refused page opening keeps its full reason. Permissions are not loosened.

## Reach

- The feature check's start, prompt and restart control are shared with
  Implement; the check's words stay the same except the restart guide.
- The restart guide, `productsSection` and `ScreensDidNotStart` have the check
  and "Try it" as other users.
- The retrospective digest (`traces.ts`) is the record that cut the reason off.
- The skill guide `factory/building-screens.md`.

## Plan and checks

- [x] Implement step through the build line: product running at its address,
      restart answers, no browser required (`implement-products.test.ts`).
- [x] A product that does not start: the step runs and is told why (same).
- [x] A refused page opening is whole in the digest (`retrospectives.test.ts`).
- [x] Kobble's own server and page started from this copy, page restarted,
      everything stopped (a scratch script, not kept).

## Result

Built as planned in `builder/implement-products.ts`. Fix checks does not get
the products (the plan names Implement).

Not proven: a real build session with an agent that opens the address and
saves a screenshot of a visible change (this card changes no screen).

## Refactor

Reviewed the diff and its callers. Removed the re-export of
`ScreensDidNotStart` and `shortened` from `copy-servers.ts` (their users
import `screens-failed.ts`), and corrected comments, `session.md` and the
stand-ins page, which still said only the feature check gets stand-ins. No
behaviour change.
