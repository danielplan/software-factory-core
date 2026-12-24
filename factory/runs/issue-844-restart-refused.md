# A check can restart what it started, also after a crash

Card: https://github.com/danielplan/software-factory-core/issues/844

## The agreed plan

- A part the check started can be restarted even after it has stopped or failed.
- Products started outside the check are still never touched, and are no longer
  offered for restart.
- A refused or failed restart says why in plain words.

## Reach

- `Launcher.restartOwnedPart`: only the builder's check restart calls it
  (`copy-servers.ts`, then `check-control.ts`).
- `Started` (which products a step finds running): the prompts of the feature
  check, Implement and Sieve read it; only the restart control reads `outside`.
- `check-control.ts` is used by the feature check and by Implement.

## Plan and checks

1. `packages/launcher/test/restart-owned.test.ts`: after a crash, after a
   failed restart, running already, another program at the address.
2. `packages/server/test/factory-check-restart.test.ts`: a crash through the
   restart address; a product started outside is not offered and is refused.

## Built

- The launcher remembers that it started a part (`launched`), so a stopped or
  failed one can be restarted. A failure answers with the problem's title and
  the last lines the program printed.
- `Started.outside` keeps such products out of the offered ids.
- `docs/reference/features/step-products.md` says the rules.

## Refactor review

Reviewed the diff against the card and the callers of `restartOwnedPart`,
`Started` and `runningOf`. Two small changes: `copy-servers.ts` finds the parts
running outside in one place (`outsideOf`), and the launcher's tests share
`freePort` and `until` (`test/fixtures/waiting.ts`). No behaviour changed.

The restart address in this step is served by the factory that is running, not
by this branch's code, so the change is checked by the tests with real
programs, not on this step's own products.
